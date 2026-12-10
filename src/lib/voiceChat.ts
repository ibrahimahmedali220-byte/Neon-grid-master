import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

// WebRTC voice + video chat using Supabase Realtime for signaling
class VoiceChat {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private channel: RealtimeChannel | null = null;
  private roomCode: string = '';
  private myId: string = '';
  private _isMicOn = false;
  private _isVideoOn = false;
  private onStatusChange: ((active: boolean) => void) | null = null;
  private onRemoteStream: ((stream: MediaStream | null) => void) | null = null;
  private onLocalStream: ((stream: MediaStream | null) => void) | null = null;

  get isMicOn() { return this._isMicOn; }
  get isVideoOn() { return this._isVideoOn; }

  async init(
    roomCode: string,
    myId: string,
    onStatus: (active: boolean) => void,
    onRemote?: (stream: MediaStream | null) => void,
    onLocal?: (stream: MediaStream | null) => void
  ) {
    this.roomCode = roomCode;
    this.myId = myId;
    this.onStatusChange = onStatus;
    this.onRemoteStream = onRemote || null;
    this.onLocalStream = onLocal || null;

    this.channel = supabase.channel(`voice-${roomCode}`);

    this.channel
      .on('broadcast', { event: 'signal' }, async ({ payload }) => {
        if (payload.from === this.myId) return;
        try {
          if (payload.type === 'offer') {
            await this.handleOffer(payload.data, payload.withVideo);
          } else if (payload.type === 'answer') {
            await this.handleAnswer(payload.data);
          } else if (payload.type === 'ice-candidate') {
            await this.handleIceCandidate(payload.data);
          }
        } catch (err) {
          console.error('Signal error:', err);
        }
      })
      .subscribe();
  }

  private createPeerConnection() {
    if (this.peerConnection) return;

    this.peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ]
    });

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal('ice-candidate', event.candidate.toJSON());
      }
    };

    this.peerConnection.ontrack = (event) => {
      const stream = event.streams[0];
      if (stream) {
        // Check if stream has video
        const hasVideo = stream.getVideoTracks().length > 0;
        if (hasVideo) {
          this.onRemoteStream?.(stream);
        } else {
          // Audio only - play via audio element
          const audio = new Audio();
          audio.srcObject = stream;
          audio.autoplay = true;
          audio.play().catch(() => {});
        }
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection?.connectionState;
      if (state === 'connected') {
        this.onStatusChange?.(true);
      } else if (state === 'disconnected' || state === 'failed' || state === 'closed') {
        this.onStatusChange?.(false);
        this.onRemoteStream?.(null);
      }
    };
  }

  async toggleMic(): Promise<boolean> {
    if (this._isMicOn) {
      this.stopMic();
      return false;
    } else {
      return this.startMic();
    }
  }

  async startVideoCall(): Promise<boolean> {
    try {
      // Close existing connection for fresh negotiation
      this.cleanupConnection();

      this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } } });
      this._isMicOn = true;
      this._isVideoOn = true;
      this.onLocalStream?.(this.localStream);

      this.createPeerConnection();

      this.localStream.getTracks().forEach(track => {
        this.peerConnection!.addTrack(track, this.localStream!);
      });

      const offer = await this.peerConnection!.createOffer();
      await this.peerConnection!.setLocalDescription(offer);
      this.sendSignal('offer', offer, true);

      return true;
    } catch (err) {
      console.error('Video call failed:', err);
      this._isVideoOn = false;
      return false;
    }
  }

  stopVideoCall() {
    this._isVideoOn = false;
    this._isMicOn = false;
    this.localStream?.getTracks().forEach(t => t.stop());
    this.localStream = null;
    this.onLocalStream?.(null);
    this.onRemoteStream?.(null);
    this.cleanupConnection();
  }

  private cleanupConnection() {
    this.peerConnection?.close();
    this.peerConnection = null;
  }

  private async startMic(): Promise<boolean> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      this._isMicOn = true;

      this.createPeerConnection();

      this.localStream.getTracks().forEach(track => {
        this.peerConnection!.addTrack(track, this.localStream!);
      });

      const offer = await this.peerConnection!.createOffer();
      await this.peerConnection!.setLocalDescription(offer);
      this.sendSignal('offer', offer, false);

      return true;
    } catch (err) {
      console.error('Mic access denied:', err);
      this._isMicOn = false;
      return false;
    }
  }

  private stopMic() {
    this._isMicOn = false;
    this.localStream?.getTracks().forEach(t => t.stop());
    this.localStream = null;
  }

  private async handleOffer(offer: RTCSessionDescriptionInit, withVideo?: boolean) {
    this.cleanupConnection();
    this.createPeerConnection();

    // Match the caller's media type
    if (!this.localStream) {
      try {
        const constraints = withVideo
          ? { audio: true, video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } } }
          : { audio: true, video: false };
        this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
        this._isMicOn = true;
        if (withVideo) {
          this._isVideoOn = true;
          this.onLocalStream?.(this.localStream);
        }
        this.localStream.getTracks().forEach(track => {
          this.peerConnection!.addTrack(track, this.localStream!);
        });
      } catch {
        // Continue without media
      }
    }

    await this.peerConnection!.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await this.peerConnection!.createAnswer();
    await this.peerConnection!.setLocalDescription(answer);
    this.sendSignal('answer', answer);
  }

  private async handleAnswer(answer: RTCSessionDescriptionInit) {
    if (this.peerConnection?.signalingState === 'have-local-offer') {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  private async handleIceCandidate(candidate: RTCIceCandidateInit) {
    if (this.peerConnection?.remoteDescription) {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  private sendSignal(type: string, data: RTCSessionDescriptionInit | RTCIceCandidateInit, withVideo?: boolean) {
    this.channel?.send({
      type: 'broadcast',
      event: 'signal',
      payload: { from: this.myId, type, data, withVideo }
    });
  }

  destroy() {
    this.stopVideoCall();
    this.cleanupConnection();
    if (this.channel) {
      supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this._isMicOn = false;
    this._isVideoOn = false;
    this.onStatusChange = null;
    this.onRemoteStream = null;
    this.onLocalStream = null;
  }
}

export const voiceChat = new VoiceChat();
