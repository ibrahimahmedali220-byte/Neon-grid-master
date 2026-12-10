import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageCircle, X, Search, UserPlus, Users, Mail, ArrowLeft, 
  Send, Check, XCircle, MoreVertical, UserX, Clock, Trash2, Share2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { soundSystem } from '@/lib/soundSystem';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import {
  getCurrentUserId,
  getOrCreateProfile,
  searchUsers,
  sendFriendRequest,
  getPendingRequests,
  respondToFriendRequest,
  getConversations,
  getMessages,
  sendDirectMessage,
  markMessagesAsRead,
  type Profile,
  type Friend,
  type DirectMessage,
  type Conversation
} from '@/lib/socialStore';

type Tab = 'inbox' | 'search' | 'requests';

interface SocialMessagingHubProps {
  open?: boolean;
  onClose?: () => void;
}

const SocialMessagingHub: React.FC<SocialMessagingHubProps> = ({ open, onClose }) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open !== undefined ? open : internalOpen;
  const handleClose = () => {
    if (onClose) onClose();
    else setInternalOpen(false);
  };
  const [activeTab, setActiveTab] = useState<Tab>('inbox');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Requests state
  const [pendingRequests, setPendingRequests] = useState<Friend[]>([]);
  const [sentRequests, setSentRequests] = useState<string[]>([]);
  
  // Conversations state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  
  const [totalUnread, setTotalUnread] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Long-press delete state
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initialize & stay synced with auth session
  useEffect(() => {
    const syncUser = async () => {
      const userId = await getCurrentUserId();
      setCurrentUserId(userId);
      if (userId) {
        const profile = await getOrCreateProfile();
        setMyProfile(profile);
      } else {
        setMyProfile(null);
      }
    };
    syncUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      syncUser();
    });

    return () => subscription.unsubscribe();
  }, []);

  // Listen for external open event
  useEffect(() => {
    const handler = () => setInternalOpen(true);
    window.addEventListener('open-social-messages', handler);
    return () => window.removeEventListener('open-social-messages', handler);
  }, []);

  // Fetch data based on active tab
  const fetchData = useCallback(async () => {
    if (!currentUserId) return;

    if (activeTab === 'requests') {
      const requests = await getPendingRequests();
      setPendingRequests(requests);
    } else if (activeTab === 'inbox') {
      const convos = await getConversations();
      setConversations(convos);
      setTotalUnread(convos.reduce((sum, c) => sum + c.unreadCount, 0));
    }
  }, [activeTab, currentUserId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Fetch messages for selected conversation
  useEffect(() => {
    if (selectedConversation) {
      const fetchMessages = async () => {
        const msgs = await getMessages(selectedConversation.friend_id);
        setMessages(msgs);
        await markMessagesAsRead(selectedConversation.friend_id);
      };
      fetchMessages();
    }
  }, [selectedConversation]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Realtime subscription for new messages
  useEffect(() => {
    if (!currentUserId) return;

    const channel = supabase
      .channel('social-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages'
        },
        (payload) => {
          const newMsg = payload.new as DirectMessage;
          if (selectedConversation && 
              (newMsg.sender_id === selectedConversation.friend_id || 
               newMsg.receiver_id === selectedConversation.friend_id)) {
            setMessages(prev => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]);
            if (newMsg.sender_id === selectedConversation.friend_id) {
              markMessagesAsRead(selectedConversation.friend_id);
            }
          }
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friends'
        },
        () => {
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, selectedConversation, fetchData]);

  // Debounced search
  useEffect(() => {
    let cancelled = false;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchUsers(trimmed);
      if (!cancelled) {
        setSearchResults(results);
        setIsSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Send friend request
  const handleSendRequest = async (userId: string) => {
    const success = await sendFriendRequest(userId);
    if (success) {
      setSentRequests(prev => [...prev, userId]);
      soundSystem.playClick();
    }
  };

  // Respond to friend request
  const handleRespondRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    const success = await respondToFriendRequest(requestId, status);
    if (success) {
      soundSystem.playClick();
      fetchData();
    }
  };

  // Send message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;
    
    const msg = await sendDirectMessage(selectedConversation.friend_id, newMessage);
    if (msg) {
      setMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
      setNewMessage('');
      soundSystem.playClick();
    }
  };

  // Long press handlers for message delete
  const handleTouchStart = (msgId: string, senderId: string) => {
    if (senderId !== currentUserId) return; // Only own messages
    longPressTimer.current = setTimeout(() => {
      setSelectedMessageId(msgId);
      soundSystem.playClick();
    }, 500);
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  // Delete message
  const handleDeleteMessage = async (msgId: string) => {
    const { error } = await supabase
      .from('direct_messages')
      .delete()
      .eq('id', msgId);

    if (!error) {
      setMessages(prev => prev.filter(m => m.id !== msgId));
      soundSystem.playClick();
    }
    setSelectedMessageId(null);
  };

  // Copy message
  const handleCopyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    soundSystem.playClick();
    setSelectedMessageId(null);
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'inbox', label: 'Inbox', icon: <MessageCircle className="w-4 h-4" /> },
    { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
    { id: 'requests', label: 'Requests', icon: <Mail className="w-4 h-4" /> }
  ];

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return date.toLocaleDateString();
  };

  return (
    <>
      {/* Full Screen Messaging */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: '-100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-50 bg-background flex flex-col"
          >
            {selectedConversation ? (
              /* Chat View */
              <div className="flex flex-col h-full">
                {/* Chat Header */}
                <div className="bg-secondary/10 border-b border-border p-4 flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-foreground" />
                  </button>
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={selectedConversation.profile.avatar_url || ''} />
                    <AvatarFallback className="bg-secondary/30 text-secondary">
                      {selectedConversation.profile.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-bold text-foreground">{selectedConversation.profile.username}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      ID: {selectedConversation.profile.player_id}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${selectedConversation.profile.is_online ? 'bg-green-400' : 'bg-muted-foreground'}`} />
                    <span className="text-xs text-muted-foreground">
                      {selectedConversation.profile.is_online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3 max-w-2xl mx-auto">
                    {messages.length === 0 ? (
                      <p className="text-center text-muted-foreground text-sm py-8">
                        No messages yet. Say hi! 👋
                      </p>
                    ) : (
                      messages.map((msg) => {
                        const isMe = msg.sender_id === currentUserId;
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, x: isMe ? 20 : -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className={`flex ${isMe ? 'justify-end' : 'justify-start'} items-end gap-2`}
                          >
                            {/* Friend avatar on left */}
                            {!isMe && (
                              <Avatar className="w-7 h-7 shrink-0">
                                <AvatarImage src={selectedConversation.profile.avatar_url || ''} />
                                <AvatarFallback className="bg-secondary/30 text-secondary text-xs">
                                  {selectedConversation.profile.username.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            <div
                              className={`max-w-[75%] rounded-2xl px-4 py-2 relative ${
                                isMe
                                  ? 'bg-primary text-primary-foreground rounded-br-sm'
                                  : 'bg-secondary/20 text-foreground rounded-bl-sm'
                              } ${selectedMessageId === msg.id ? 'ring-2 ring-destructive' : ''}`}
                              onTouchStart={() => handleTouchStart(msg.id, msg.sender_id)}
                              onTouchEnd={handleTouchEnd}
                              onMouseDown={() => handleTouchStart(msg.id, msg.sender_id)}
                              onMouseUp={handleTouchEnd}
                              onMouseLeave={handleTouchEnd}
                              onContextMenu={(e) => {
                                if (isMe) {
                                  e.preventDefault();
                                  setSelectedMessageId(msg.id);
                                }
                              }}
                            >
                              <p className="text-sm break-words">{msg.message}</p>
                              <div className={`flex items-center gap-1 mt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <span className="text-[10px] opacity-70">
                                  {formatTime(msg.created_at)}
                                </span>
                                {isMe && msg.is_read && (
                                  <Check className="w-3 h-3 opacity-70" />
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Message Action Popup (Instagram-style) */}
                <AnimatePresence>
                  {selectedMessageId && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 z-[60] bg-black/50 flex items-end justify-center"
                      onClick={() => setSelectedMessageId(null)}
                    >
                      <motion.div
                        initial={{ y: 100 }}
                        animate={{ y: 0 }}
                        exit={{ y: 100 }}
                        className="w-full max-w-md bg-card rounded-t-2xl border-t border-border p-4 space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="w-10 h-1 bg-muted-foreground/30 rounded-full mx-auto mb-4" />
                        
                        <button
                          onClick={() => {
                            const msg = messages.find(m => m.id === selectedMessageId);
                            if (msg) handleCopyMessage(msg.message);
                          }}
                          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors"
                        >
                          <Share2 className="w-5 h-5 text-primary" />
                          <span className="text-foreground font-medium">Copy Message</span>
                        </button>

                        <button
                          onClick={() => handleDeleteMessage(selectedMessageId)}
                          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-5 h-5 text-destructive" />
                          <span className="text-destructive font-medium">Delete Message</span>
                        </button>

                        <button
                          onClick={() => setSelectedMessageId(null)}
                          className="w-full p-3 rounded-xl bg-muted/30 text-muted-foreground font-medium mt-2"
                        >
                          Cancel
                        </button>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Message Input */}
                <div className="border-t border-border p-4 shrink-0">
                  <div className="flex gap-2 max-w-2xl mx-auto">
                    <Input
                      ref={inputRef}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value.slice(0, 500))}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="flex-1 bg-muted/30 rounded-xl py-3"
                    />
                    <motion.button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                      className="p-3 rounded-xl bg-primary text-primary-foreground disabled:opacity-50"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Send className="w-5 h-5" />
                    </motion.button>
                  </div>
                </div>
              </div>
            ) : (
              /* Main View */
              <>
                {/* Header with Tabs */}
                <div className="bg-secondary/10 border-b border-border shrink-0">
                  <div className="p-4 flex items-center gap-3">
                    <button
                      onClick={handleClose}
                      className="p-2 rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <ArrowLeft className="w-5 h-5 text-foreground" />
                    </button>
                    <Mail className="w-5 h-5 text-secondary" />
                    <span className="font-bold text-foreground font-orbitron flex-1">Messages</span>
                    {myProfile && (
                      <span className="text-xs text-muted-foreground font-mono">
                        ID: {myProfile.player_id}
                      </span>
                    )}
                  </div>
                  
                  {/* Tab Navigation */}
                  <div className="flex border-t border-border/50">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors relative ${
                          activeTab === tab.id
                            ? 'text-secondary bg-secondary/10'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        }`}
                      >
                        {tab.icon}
                        {tab.label}
                        {tab.id === 'requests' && pendingRequests.length > 0 && (
                          <span className="absolute top-1 right-2 w-2 h-2 bg-destructive rounded-full" />
                        )}
                        {tab.id === 'inbox' && totalUnread > 0 && (
                          <span className="ml-1 bg-secondary text-secondary-foreground text-[10px] px-1.5 rounded-full">
                            {totalUnread}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden">
                  {activeTab === 'search' && (
                    <div className="p-4 space-y-3 h-full flex flex-col">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by username or Player ID..."
                          className="pl-10 bg-muted/30"
                        />
                      </div>

                      <ScrollArea className="flex-1">
                        <div className="space-y-2 max-w-2xl mx-auto">
                          {isSearching ? (
                            <p className="text-center text-muted-foreground text-sm py-8">
                              Searching...
                            </p>
                          ) : searchResults.length === 0 ? (
                            <p className="text-center text-muted-foreground text-sm py-8">
                              {searchQuery ? 'No users found' : 'Search for users to add as friends'}
                            </p>
                          ) : (
                            searchResults.map((user) => (
                              <motion.div
                                key={user.id}
                                className="p-3 rounded-xl bg-card/50 border border-border flex items-center gap-3"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                              >
                                <Avatar className="w-10 h-10">
                                  <AvatarImage src={user.avatar_url || ''} />
                                  <AvatarFallback className="bg-primary/20 text-primary">
                                    {user.username.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <p className="font-medium text-foreground">{user.username}</p>
                                  <p className="text-xs text-muted-foreground font-mono">
                                    ID: {user.player_id}
                                  </p>
                                </div>
                                {sentRequests.includes(user.user_id) ? (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Sent
                                  </span>
                                ) : (
                                  <motion.button
                                    onClick={() => handleSendRequest(user.user_id)}
                                    className="p-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30"
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                  >
                                    <UserPlus className="w-4 h-4" />
                                  </motion.button>
                                )}
                              </motion.div>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  )}

                  {activeTab === 'requests' && (
                    <ScrollArea className="h-full p-4">
                      <div className="space-y-2 max-w-2xl mx-auto">
                        {pendingRequests.length === 0 ? (
                          <p className="text-center text-muted-foreground text-sm py-8">
                            No pending friend requests
                          </p>
                        ) : (
                          pendingRequests.map((req) => (
                            <motion.div
                              key={req.id}
                              className="p-3 rounded-xl bg-card/50 border border-border flex items-center gap-3"
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                            >
                              <Avatar className="w-10 h-10">
                                <AvatarImage src={req.profile?.avatar_url || ''} />
                                <AvatarFallback className="bg-secondary/20 text-secondary">
                                  {req.profile?.username.charAt(0).toUpperCase() || '?'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <p className="font-medium text-foreground">{req.profile?.username || 'Unknown'}</p>
                                <p className="text-xs text-muted-foreground font-mono">
                                  ID: {req.profile?.player_id || '---'}
                                </p>
                              </div>
                              <div className="flex gap-1">
                                <motion.button
                                  onClick={() => handleRespondRequest(req.id, 'accepted')}
                                  className="p-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30"
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                >
                                  <Check className="w-4 h-4" />
                                </motion.button>
                                <motion.button
                                  onClick={() => handleRespondRequest(req.id, 'rejected')}
                                  className="p-2 rounded-lg bg-destructive/20 text-destructive hover:bg-destructive/30"
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                >
                                  <XCircle className="w-4 h-4" />
                                </motion.button>
                              </div>
                            </motion.div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  )}

                  {activeTab === 'inbox' && (
                    <ScrollArea className="h-full">
                      <div className="divide-y divide-border max-w-2xl mx-auto">
                        {conversations.length === 0 ? (
                          <p className="text-center text-muted-foreground text-sm py-8 px-3">
                            No conversations yet.<br />
                            Add friends to start chatting!
                          </p>
                        ) : (
                          conversations.map((convo) => (
                            <motion.button
                              key={convo.friend_id}
                              onClick={() => setSelectedConversation(convo)}
                              className="w-full p-4 flex items-center gap-3 hover:bg-secondary/5 transition-colors text-left"
                              whileHover={{ x: 4 }}
                            >
                              <div className="relative">
                                <Avatar className="w-12 h-12">
                                  <AvatarImage src={convo.profile.avatar_url || ''} />
                                  <AvatarFallback className="bg-secondary/20 text-secondary">
                                    {convo.profile.username.charAt(0).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-background ${
                                  convo.profile.is_online ? 'bg-green-400' : 'bg-muted-foreground'
                                }`} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between">
                                  <p className="font-medium text-foreground truncate">
                                    {convo.profile.username}
                                  </p>
                                  {convo.lastMessage && (
                                    <span className="text-[10px] text-muted-foreground">
                                      {formatTime(convo.lastMessage.created_at)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between">
                                  <p className="text-sm text-muted-foreground truncate">
                                    {convo.lastMessage?.message || 'Start a conversation...'}
                                  </p>
                                  {convo.unreadCount > 0 && (
                                    <span className="ml-2 bg-secondary text-secondary-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                      {convo.unreadCount}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </motion.button>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  )}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SocialMessagingHub;
