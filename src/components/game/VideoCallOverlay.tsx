import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Video, VideoOff, Mic, MicOff, PhoneOff, Minimize2, Maximize2 } from 'lucide-react';
import { voiceChat } from '@/lib/voiceChat';
import { toast } from 'sonner';

interface VideoCallOverlayProps {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isVideoOn: boolean;
  onEndCall: () => void;
  onToggleMic: () => void;
  isMicOn: boolean;
}

const VideoCallOverlay: React.FC<VideoCallOverlayProps> = ({
  localStream,
  remoteStream,
  isVideoOn,
  onEndCall,
  onToggleMic,
  isMicOn,
}) => {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  if (!isVideoOn) return null;

  if (minimized) {
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="fixed top-20 right-4 z-50 cursor-pointer"
        onClick={() => setMinimized(false)}
      >
        <div className="w-24 h-32 rounded-xl overflow-hidden border-2 border-primary shadow-lg shadow-primary/30 bg-card">
          {remoteStream ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Video className="w-6 h-6 text-primary animate-pulse" />
            </div>
          )}
          {/* Small local video pip */}
          {localStream && (
            <div className="absolute bottom-1 right-1 w-8 h-10 rounded overflow-hidden border border-border">
              <video
                autoPlay
                playsInline
                muted
                ref={(el) => { if (el) el.srcObject = localStream; }}
                className="w-full h-full object-cover mirror"
                style={{ transform: 'scaleX(-1)' }}
              />
            </div>
          )}
        </div>
        <div className="absolute -top-1 -left-1 w-3 h-3 bg-green-500 rounded-full animate-pulse" />
      </motion.div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed inset-x-0 top-0 z-50 p-4 pt-2"
      >
        <div className="relative w-full max-w-md mx-auto rounded-2xl overflow-hidden border border-primary/30 shadow-2xl shadow-primary/20 bg-card/95 backdrop-blur-lg">
          {/* Remote Video (big) */}
          <div className="relative w-full aspect-[4/3] bg-background">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Video className="w-10 h-10 text-primary" />
                </motion.div>
                <p className="text-sm text-muted-foreground">Connecting video...</p>
              </div>
            )}

            {/* Local Video (small PiP) */}
            {localStream && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute bottom-3 right-3 w-20 h-28 rounded-xl overflow-hidden border-2 border-primary shadow-lg"
              >
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ transform: 'scaleX(-1)' }}
                />
              </motion.div>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4 p-3 bg-card/80">
            <motion.button
              onClick={onToggleMic}
              className={`p-3 rounded-full transition-colors ${
                isMicOn
                  ? 'bg-primary/20 border border-primary text-primary'
                  : 'bg-destructive/20 border border-destructive text-destructive'
              }`}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </motion.button>

            <motion.button
              onClick={onEndCall}
              className="p-3 rounded-full bg-destructive text-destructive-foreground"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <PhoneOff className="w-5 h-5" />
            </motion.button>

            <motion.button
              onClick={() => setMinimized(true)}
              className="p-3 rounded-full bg-muted border border-border text-muted-foreground"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <Minimize2 className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default VideoCallOverlay;
