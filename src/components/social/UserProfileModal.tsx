import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, UserPlus, UserMinus, Ban, Copy, CheckCheck, Shield, Clock } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { soundSystem } from '@/lib/soundSystem';
import {
  getCurrentUserId,
  getProfileByUserId,
  sendFriendRequest,
  areFriends,
  removeFriend,
  blockUser,
  type Profile
} from '@/lib/socialStore';

interface UserProfileModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onStartChat?: (userId: string) => void;
}

const UserProfileModal: React.FC<UserProfileModalProps> = ({
  userId,
  isOpen,
  onClose,
  onStartChat
}) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFriend, setIsFriend] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!isOpen) return;
      setLoading(true);
      
      const [userProfile, currentId] = await Promise.all([
        getProfileByUserId(userId),
        getCurrentUserId()
      ]);
      
      setProfile(userProfile);
      setCurrentUserId(currentId);
      
      if (userProfile && currentId) {
        const friendStatus = await areFriends(userId);
        setIsFriend(friendStatus);
      }
      
      setLoading(false);
    };
    
    fetchData();
  }, [userId, isOpen]);

  const handleCopyId = () => {
    if (profile?.player_id) {
      navigator.clipboard.writeText(profile.player_id);
      setCopied(true);
      soundSystem.playClick();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAddFriend = async () => {
    const success = await sendFriendRequest(userId);
    if (success) {
      setRequestSent(true);
      soundSystem.playClick();
    }
  };

  const handleRemoveFriend = async () => {
    const success = await removeFriend(userId);
    if (success) {
      setIsFriend(false);
      soundSystem.playClick();
    }
  };

  const handleBlock = async () => {
    const success = await blockUser(userId);
    if (success) {
      setIsFriend(false);
      soundSystem.playClick();
      onClose();
    }
  };

  const handleStartChat = () => {
    if (isFriend && onStartChat) {
      onStartChat(userId);
      onClose();
    }
  };

  const isCurrentUser = currentUserId === userId;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-80 max-w-[calc(100vw-2rem)] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
            style={{ boxShadow: '0 0 40px hsl(var(--primary) / 0.2)' }}
          >
            {loading ? (
              <div className="p-8 flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
              </div>
            ) : !profile ? (
              <div className="p-8 text-center">
                <p className="text-muted-foreground">User not found</p>
                <Button onClick={onClose} className="mt-4">Close</Button>
              </div>
            ) : (
              <>
                {/* Header with close button */}
                <div className="relative">
                  <div className="h-20 bg-gradient-to-r from-primary/30 to-secondary/30" />
                  <button
                    onClick={onClose}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                </div>

                {/* Profile Info */}
                <div className="-mt-10 px-6 pb-6">
                  <div className="flex flex-col items-center">
                    <div className="relative">
                      <Avatar className="w-20 h-20 border-4 border-card shadow-lg">
                        <AvatarImage src={profile.avatar_url || ''} />
                        <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">
                          {profile.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-card ${
                        profile.is_online ? 'bg-green-400' : 'bg-muted-foreground'
                      }`} />
                    </div>

                    <h3 className="mt-3 text-xl font-bold text-foreground font-orbitron">
                      {profile.username}
                    </h3>

                    {/* Player ID */}
                    <button
                      onClick={handleCopyId}
                      className="mt-1 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <span className="text-sm font-mono text-muted-foreground">
                        ID: {profile.player_id}
                      </span>
                      {copied ? (
                        <CheckCheck className="w-4 h-4 text-green-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-muted-foreground" />
                      )}
                    </button>

                    {/* Status */}
                    <p className="mt-2 text-sm text-muted-foreground flex items-center gap-1">
                      {profile.is_online ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-green-400" />
                          Online
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" />
                          Last seen {new Date(profile.last_seen).toLocaleDateString()}
                        </>
                      )}
                    </p>

                    {profile.bio && (
                      <p className="mt-3 text-sm text-center text-muted-foreground">
                        {profile.bio}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  {!isCurrentUser && (
                    <div className="mt-6 space-y-2">
                      {isFriend ? (
                        <>
                          <Button
                            onClick={handleStartChat}
                            className="w-full bg-primary hover:bg-primary/90"
                          >
                            <MessageCircle className="w-4 h-4 mr-2" />
                            Send Message
                          </Button>
                          <Button
                            onClick={handleRemoveFriend}
                            variant="outline"
                            className="w-full border-destructive/50 text-destructive hover:bg-destructive/10"
                          >
                            <UserMinus className="w-4 h-4 mr-2" />
                            Remove Friend
                          </Button>
                        </>
                      ) : requestSent ? (
                        <Button disabled className="w-full">
                          <Clock className="w-4 h-4 mr-2" />
                          Request Sent
                        </Button>
                      ) : (
                        <Button
                          onClick={handleAddFriend}
                          className="w-full bg-secondary hover:bg-secondary/90"
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Add Friend
                        </Button>
                      )}

                      <Button
                        onClick={handleBlock}
                        variant="ghost"
                        className="w-full text-destructive hover:bg-destructive/10"
                      >
                        <Ban className="w-4 h-4 mr-2" />
                        Block User
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UserProfileModal;
