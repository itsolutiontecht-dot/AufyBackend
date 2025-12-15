// WebRTC Client Example - How to use the signaling server
// This would typically be in your React Native or web client

import io from 'socket.io-client';
import SimplePeer from 'simple-peer';

class WebRTCClient {
  constructor(authToken) {
    this.socket = io('http://localhost:8000', {
      auth: { token: authToken }
    });
    
    this.peer = null;
    this.localStream = null;
    this.remoteStream = null;
    
    this.setupSocketListeners();
  }

  setupSocketListeners() {
    // Handle incoming call
    this.socket.on('incoming_call', (data) => {
      console.log('Incoming call from:', data.callerUsername);
      
      // Show incoming call UI
      this.showIncomingCallUI(data);
    });

    // Handle call answered
    this.socket.on('call_answered', (data) => {
      if (data.accepted) {
        console.log('Call accepted by:', data.recipientUsername);
        this.handleCallAccepted(data.answer);
      } else {
        console.log('Call rejected by:', data.recipientUsername);
        this.handleCallRejected();
      }
    });

    // Handle ICE candidates
    this.socket.on('ice_candidate', (data) => {
      if (this.peer) {
        this.peer.signal(data.candidate);
      }
    });

    // Handle call ended
    this.socket.on('call_ended', (data) => {
      console.log('Call ended by:', data.endedByUsername);
      this.endCall();
    });

    // Handle busy signal
    this.socket.on('call_busy', (data) => {
      console.log('User is busy:', data.recipientUsername);
      this.handleCallBusy();
    });
  }

  async initiateCall(recipientId, callType = 'video') {
    try {
      // Get user media
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video',
        audio: true
      });

      // Create peer connection as initiator
      this.peer = new SimplePeer({
        initiator: true,
        trickle: false,
        stream: this.localStream
      });

      // Handle peer events
      this.peer.on('signal', (offer) => {
        // Send offer through signaling server
        this.socket.emit('call_offer', {
          recipientId,
          offer,
          callType
        });
      });

      this.peer.on('stream', (remoteStream) => {
        // Handle remote stream
        this.remoteStream = remoteStream;
        this.displayRemoteVideo(remoteStream);
      });

      this.peer.on('error', (error) => {
        console.error('Peer error:', error);
        this.endCall();
      });

    } catch (error) {
      console.error('Error initiating call:', error);
    }
  }

  async acceptCall(callData) {
    try {
      // Get user media
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: callData.callType === 'video',
        audio: true
      });

      // Create peer connection as receiver
      this.peer = new SimplePeer({
        initiator: false,
        trickle: false,
        stream: this.localStream
      });

      // Handle peer events
      this.peer.on('signal', (answer) => {
        // Send answer through signaling server
        this.socket.emit('call_answer', {
          callerId: callData.callerId,
          answer,
          accepted: true
        });
      });

      this.peer.on('stream', (remoteStream) => {
        // Handle remote stream
        this.remoteStream = remoteStream;
        this.displayRemoteVideo(remoteStream);
      });

      this.peer.on('error', (error) => {
        console.error('Peer error:', error);
        this.endCall();
      });

      // Signal the offer
      this.peer.signal(callData.offer);

    } catch (error) {
      console.error('Error accepting call:', error);
      this.rejectCall(callData.callerId);
    }
  }

  rejectCall(callerId) {
    this.socket.emit('call_answer', {
      callerId,
      accepted: false
    });
  }

  endCall(recipientId) {
    // Clean up peer connection
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }

    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Notify other participant
    if (recipientId) {
      this.socket.emit('call_end', { recipientId });
    }

    // Clean up UI
    this.hideCallUI();
  }

  // UI Helper methods (implement based on your UI framework)
  showIncomingCallUI(callData) {
    // Show incoming call modal/screen
    console.log('Show incoming call UI for:', callData);
  }

  displayRemoteVideo(stream) {
    // Display remote video stream
    console.log('Display remote video:', stream);
  }

  handleCallAccepted(answer) {
    if (this.peer) {
      this.peer.signal(answer);
    }
  }

  handleCallRejected() {
    this.endCall();
  }

  handleCallBusy() {
    this.endCall();
  }

  hideCallUI() {
    // Hide call UI
    console.log('Hide call UI');
  }
}

// Usage example:
// const webrtc = new WebRTCClient('your-jwt-token');
// webrtc.initiateCall('recipient-user-id', 'video');

export default WebRTCClient;