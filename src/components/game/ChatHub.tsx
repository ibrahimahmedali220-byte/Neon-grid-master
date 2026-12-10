 import React, { useState, useEffect, useRef, useCallback } from 'react';
 import { motion, AnimatePresence } from 'framer-motion';
 import { MessageCircle, Send, X, Users, UserPlus, Mail, Globe, ChevronLeft, Check, XCircle } from 'lucide-react';
 import { supabase } from '@/integrations/supabase/client';
 import { getAuthUserId } from '@/lib/multiplayerStore';
 import { soundSystem } from '@/lib/soundSystem';
 import { ScrollArea } from '@/components/ui/scroll-area';
 import { Input } from '@/components/ui/input';
 
 interface ChatMessage {
   id: string;
   room_code: string;
   player_id: string;
   player_name: string;
   message: string;
   created_at: string;
   room_type?: string;
 }
 
 interface ChatRequest {
   id: string;
   from_player_id: string;
   from_player_name: string;
   to_player_id: string;
   to_player_name: string;
   status: string;
   created_at: string;
 }
 
 type ChatTab = 'general' | 'primary' | 'requests';
 
 const ChatHub: React.FC = () => {
   const [isOpen, setIsOpen] = useState(false);
   const [activeTab, setActiveTab] = useState<ChatTab>('general');
   const [messages, setMessages] = useState<ChatMessage[]>([]);
   const [newMessage, setNewMessage] = useState('');
   const [unreadCount, setUnreadCount] = useState(0);
   const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
   const [playerName, setPlayerName] = useState('Player');
   const [chatRequests, setChatRequests] = useState<ChatRequest[]>([]);
   const [primaryChats, setPrimaryChats] = useState<string[]>([]);
   const [selectedPrimaryChat, setSelectedPrimaryChat] = useState<string | null>(null);
   const [newRequestName, setNewRequestName] = useState('');
   const messagesEndRef = useRef<HTMLDivElement>(null);
   const inputRef = useRef<HTMLInputElement>(null);
 
   // Get current player ID on mount
   useEffect(() => {
     const init = async () => {
       const id = await getAuthUserId();
       setCurrentPlayerId(id);
       // Get player name from localStorage
       const storedName = localStorage.getItem('tic-tac-toe-game-state');
       if (storedName) {
         try {
           const parsed = JSON.parse(storedName);
           setPlayerName(parsed.userName || 'Player');
         } catch {
           setPlayerName('Player');
         }
       }
     };
     init();
   }, []);
 
   // Fetch messages based on active tab
   const fetchMessages = useCallback(async () => {
     if (!currentPlayerId) return;
 
     let query = supabase
       .from('chat_messages')
       .select('*')
       .order('created_at', { ascending: true })
       .limit(100);
 
     if (activeTab === 'general') {
       query = query.eq('room_code', 'global-general');
     } else if (activeTab === 'primary' && selectedPrimaryChat) {
       query = query.eq('room_code', selectedPrimaryChat);
     }
 
     const { data } = await query;
     if (data) {
       setMessages(data as ChatMessage[]);
     }
   }, [activeTab, selectedPrimaryChat, currentPlayerId]);
 
   // Fetch chat requests
   const fetchRequests = useCallback(async () => {
     if (!currentPlayerId) return;
 
     const { data } = await supabase
       .from('chat_requests')
       .select('*')
       .or(`to_player_id.eq.${currentPlayerId},from_player_id.eq.${currentPlayerId}`)
       .order('created_at', { ascending: false });
 
     if (data) {
       setChatRequests(data as ChatRequest[]);
       // Extract accepted chats for primary tab
       const accepted = data.filter(r => r.status === 'accepted');
       const chatIds = accepted.map(r => 
         r.from_player_id === currentPlayerId ? r.to_player_id : r.from_player_id
       );
       setPrimaryChats([...new Set(chatIds)]);
     }
   }, [currentPlayerId]);
 
   useEffect(() => {
     fetchMessages();
     fetchRequests();
   }, [fetchMessages, fetchRequests]);
 
   // Realtime subscriptions
   useEffect(() => {
     if (!currentPlayerId) return;
 
     const roomCode = activeTab === 'general' ? 'global-general' : selectedPrimaryChat;
     if (!roomCode && activeTab === 'primary') return;
 
     const channel = supabase
       .channel(`chat-hub-${roomCode || 'requests'}`)
       .on(
         'postgres_changes',
         {
           event: 'INSERT',
           schema: 'public',
           table: 'chat_messages',
           filter: roomCode ? `room_code=eq.${roomCode}` : undefined
         },
         (payload) => {
           const newMsg = payload.new as ChatMessage;
           if (roomCode && newMsg.room_code === roomCode) {
             setMessages((prev) => [...prev, newMsg]);
             if (!isOpen && newMsg.player_id !== currentPlayerId) {
               soundSystem.playClick();
               setUnreadCount((prev) => prev + 1);
             }
           }
         }
       )
       .on(
         'postgres_changes',
         {
           event: '*',
           schema: 'public',
           table: 'chat_requests'
         },
         () => {
           fetchRequests();
         }
       )
       .subscribe();
 
     return () => {
       supabase.removeChannel(channel);
     };
   }, [currentPlayerId, activeTab, selectedPrimaryChat, isOpen, fetchRequests]);
 
   // Scroll to bottom
   useEffect(() => {
     if (isOpen) {
       messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
     }
   }, [messages, isOpen]);
 
   // Reset unread when opened
   useEffect(() => {
     if (isOpen) {
       setUnreadCount(0);
       inputRef.current?.focus();
     }
   }, [isOpen]);
 
   const sendMessage = async () => {
     const trimmed = newMessage.trim();
     if (!trimmed || trimmed.length > 200 || !currentPlayerId) return;
 
     const roomCode = activeTab === 'general' ? 'global-general' : selectedPrimaryChat;
     if (!roomCode) return;
 
     setNewMessage('');
 
     await supabase.from('chat_messages').insert({
       room_code: roomCode,
       player_id: currentPlayerId,
       player_name: playerName,
       message: trimmed
     });
   };
 
   const handleKeyPress = (e: React.KeyboardEvent) => {
     if (e.key === 'Enter' && !e.shiftKey) {
       e.preventDefault();
       sendMessage();
     }
   };
 
   const sendChatRequest = async () => {
     if (!newRequestName.trim() || !currentPlayerId) return;
 
     // For demo, we'll create a request with a random ID as target
     await supabase.from('chat_requests').insert({
       from_player_id: currentPlayerId,
       from_player_name: playerName,
       to_player_id: newRequestName.trim(),
       to_player_name: newRequestName.trim(),
       status: 'pending'
     });
 
     setNewRequestName('');
     soundSystem.playClick();
   };
 
   const handleRequestAction = async (requestId: string, action: 'accepted' | 'rejected') => {
     await supabase
       .from('chat_requests')
       .update({ status: action })
       .eq('id', requestId);
 
     soundSystem.playClick();
     fetchRequests();
   };
 
   const tabs: { id: ChatTab; label: string; icon: React.ReactNode }[] = [
     { id: 'general', label: 'General', icon: <Globe className="w-4 h-4" /> },
     { id: 'primary', label: 'Primary', icon: <Users className="w-4 h-4" /> },
     { id: 'requests', label: 'Requests', icon: <Mail className="w-4 h-4" /> }
   ];
 
   const pendingRequests = chatRequests.filter(
     r => r.status === 'pending' && r.to_player_id === currentPlayerId
   );
 
   return (
     <>
       {/* Chat Toggle Button */}
       <motion.button
         onClick={() => setIsOpen(!isOpen)}
         className="fixed bottom-6 right-6 z-50 p-4 rounded-full bg-gradient-to-r from-primary to-secondary text-primary-foreground shadow-lg"
         style={{ boxShadow: '0 0 30px hsl(var(--primary) / 0.5)' }}
         whileHover={{ scale: 1.1 }}
         whileTap={{ scale: 0.9 }}
       >
         {isOpen ? (
           <X className="w-6 h-6" />
         ) : (
           <div className="relative">
             <MessageCircle className="w-6 h-6" />
             {(unreadCount > 0 || pendingRequests.length > 0) && (
               <motion.span
                 initial={{ scale: 0 }}
                 animate={{ scale: 1 }}
                 className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center"
               >
                 {(unreadCount + pendingRequests.length) > 9 ? '9+' : unreadCount + pendingRequests.length}
               </motion.span>
             )}
           </div>
         )}
       </motion.button>
 
       {/* Chat Panel */}
       <AnimatePresence>
         {isOpen && (
           <motion.div
             initial={{ opacity: 0, y: 100, scale: 0.9 }}
             animate={{ opacity: 1, y: 0, scale: 1 }}
             exit={{ opacity: 0, y: 100, scale: 0.9 }}
             className="fixed bottom-24 right-6 z-40 w-80 max-w-[calc(100vw-3rem)] bg-card/95 backdrop-blur-xl border border-border rounded-2xl shadow-2xl overflow-hidden"
             style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.2)' }}
           >
             {/* Header with Tabs */}
             <div className="bg-primary/10 border-b border-border">
               <div className="p-3 flex items-center justify-between">
                 <div className="flex items-center gap-2">
                   <MessageCircle className="w-5 h-5 text-primary" />
                   <span className="font-bold text-foreground">Chat Hub</span>
                 </div>
               </div>
               
               {/* Tab Navigation */}
               <div className="flex border-t border-border/50">
                 {tabs.map((tab) => (
                   <button
                     key={tab.id}
                     onClick={() => {
                       setActiveTab(tab.id);
                       if (tab.id !== 'primary') setSelectedPrimaryChat(null);
                     }}
                     className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors relative ${
                       activeTab === tab.id
                         ? 'text-primary bg-primary/10'
                         : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                     }`}
                   >
                     {tab.icon}
                     {tab.label}
                     {tab.id === 'requests' && pendingRequests.length > 0 && (
                       <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
                     )}
                   </button>
                 ))}
               </div>
             </div>
 
             {/* Content */}
             <div className="h-72">
               {activeTab === 'requests' ? (
                 /* Requests Tab */
                 <div className="p-3 space-y-3 h-full flex flex-col">
                   {/* Send Request */}
                   <div className="flex gap-2">
                     <Input
                       value={newRequestName}
                       onChange={(e) => setNewRequestName(e.target.value)}
                       placeholder="Enter player name..."
                       className="flex-1 h-9 text-sm bg-background/50"
                     />
                     <motion.button
                       onClick={sendChatRequest}
                       disabled={!newRequestName.trim()}
                       className="p-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
                       whileHover={{ scale: 1.05 }}
                       whileTap={{ scale: 0.95 }}
                     >
                       <UserPlus className="w-4 h-4" />
                     </motion.button>
                   </div>
 
                   {/* Request List */}
                   <ScrollArea className="flex-1">
                     <div className="space-y-2">
                       {chatRequests.length === 0 ? (
                         <p className="text-center text-muted-foreground text-sm py-8">
                           No chat requests yet
                         </p>
                       ) : (
                         chatRequests.map((req) => (
                           <div
                             key={req.id}
                             className="p-2 rounded-lg bg-background/50 border border-border"
                           >
                             <div className="flex items-center justify-between">
                               <div>
                                 <p className="text-sm font-medium text-foreground">
                                   {req.from_player_id === currentPlayerId
                                     ? `To: ${req.to_player_name}`
                                     : `From: ${req.from_player_name}`}
                                 </p>
                                 <p className="text-xs text-muted-foreground capitalize">
                                   {req.status}
                                 </p>
                               </div>
                               {req.status === 'pending' && req.to_player_id === currentPlayerId && (
                                 <div className="flex gap-1">
                                   <motion.button
                                     onClick={() => handleRequestAction(req.id, 'accepted')}
                                      className="p-1.5 rounded-lg bg-primary/20 text-primary"
                                     whileHover={{ scale: 1.1 }}
                                     whileTap={{ scale: 0.9 }}
                                   >
                                     <Check className="w-4 h-4" />
                                   </motion.button>
                                   <motion.button
                                     onClick={() => handleRequestAction(req.id, 'rejected')}
                                     className="p-1.5 rounded-lg bg-destructive/20 text-destructive"
                                     whileHover={{ scale: 1.1 }}
                                     whileTap={{ scale: 0.9 }}
                                   >
                                     <XCircle className="w-4 h-4" />
                                   </motion.button>
                                 </div>
                               )}
                             </div>
                           </div>
                         ))
                       )}
                     </div>
                   </ScrollArea>
                 </div>
               ) : activeTab === 'primary' && !selectedPrimaryChat ? (
                 /* Primary Chat List */
                 <ScrollArea className="h-full p-3">
                   <div className="space-y-2">
                     {primaryChats.length === 0 ? (
                       <p className="text-center text-muted-foreground text-sm py-8">
                         No primary chats yet.<br />
                         Send a chat request first!
                       </p>
                     ) : (
                       primaryChats.map((chatId) => {
                         const request = chatRequests.find(
                           r => r.status === 'accepted' && 
                           (r.from_player_id === chatId || r.to_player_id === chatId)
                         );
                         const name = request
                           ? request.from_player_id === currentPlayerId
                             ? request.to_player_name
                             : request.from_player_name
                           : chatId;
 
                         return (
                           <motion.button
                             key={chatId}
                             onClick={() => setSelectedPrimaryChat(`dm-${[currentPlayerId, chatId].sort().join('-')}`)}
                             className="w-full p-3 rounded-lg bg-background/50 border border-border text-left hover:bg-primary/10 transition-colors"
                             whileHover={{ scale: 1.02 }}
                             whileTap={{ scale: 0.98 }}
                           >
                             <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                                 <Users className="w-4 h-4 text-primary" />
                               </div>
                               <span className="font-medium text-foreground">{name}</span>
                             </div>
                           </motion.button>
                         );
                       })
                     )}
                   </div>
                 </ScrollArea>
               ) : (
                 /* Chat Messages (General or Selected Primary) */
                 <div className="flex flex-col h-full">
                   {activeTab === 'primary' && selectedPrimaryChat && (
                     <button
                       onClick={() => setSelectedPrimaryChat(null)}
                       className="flex items-center gap-1 p-2 text-sm text-muted-foreground hover:text-foreground border-b border-border"
                     >
                       <ChevronLeft className="w-4 h-4" />
                       Back to chats
                     </button>
                   )}
                   
                   <ScrollArea className="flex-1 p-3">
                     <div className="space-y-2">
                       {messages.length === 0 ? (
                         <p className="text-center text-muted-foreground text-sm py-8">
                           No messages yet. Say hi! 👋
                         </p>
                       ) : (
                         messages.map((msg) => {
                           const isMe = msg.player_id === currentPlayerId;
                           return (
                             <motion.div
                               key={msg.id}
                               initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                               animate={{ opacity: 1, x: 0 }}
                               className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                             >
                               <div
                                 className={`max-w-[80%] rounded-xl px-3 py-2 ${
                                   isMe
                                     ? 'bg-primary text-primary-foreground rounded-br-sm'
                                     : 'bg-secondary/30 text-foreground rounded-bl-sm'
                                 }`}
                               >
                                 {!isMe && (
                                   <p className="text-xs font-bold text-secondary mb-1">
                                     {msg.player_name}
                                   </p>
                                 )}
                                 <p className="text-sm break-words">{msg.message}</p>
                               </div>
                             </motion.div>
                           );
                         })
                       )}
                       <div ref={messagesEndRef} />
                     </div>
                   </ScrollArea>
 
                   {/* Input */}
                   <div className="border-t border-border p-3">
                     <div className="flex gap-2">
                       <Input
                         ref={inputRef}
                         value={newMessage}
                         onChange={(e) => setNewMessage(e.target.value.slice(0, 200))}
                         onKeyPress={handleKeyPress}
                         placeholder="Type a message..."
                         className="flex-1 h-9 text-sm bg-background/50"
                       />
                       <motion.button
                         onClick={sendMessage}
                         disabled={!newMessage.trim()}
                         className="p-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
                         whileHover={{ scale: 1.05 }}
                         whileTap={{ scale: 0.95 }}
                       >
                         <Send className="w-4 h-4" />
                       </motion.button>
                     </div>
                     <p className="text-[10px] text-muted-foreground mt-1 text-right">
                       {newMessage.length}/200
                     </p>
                   </div>
                 </div>
               )}
             </div>
           </motion.div>
         )}
       </AnimatePresence>
     </>
   );
 };
 
 export default ChatHub;