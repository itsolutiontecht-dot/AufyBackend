# WebRTC Implementation Guide

## Overview

WebRTC (Web Real-Time Communication) has been successfully implemented in your Node.js API server. This implementation provides signaling server functionality for video and audio calls between users.

## What Was Added

### 1. WebSocket Service Enhancement (`src/lib/websocket.ts`)

Added WebRTC signaling events:
- `call_offer` - Initiate a call with SDP offer
- `call_answer` - Accept/reject call with SDP answer
- `ice_candidate` - Exchange ICE candidates for NAT traversal
- `call_end` - End an active call
- `call_busy` - Signal that user is busy

### 2. Calls API Routes (`src/routes/calls.ts`)

New REST endpoints:
- `POST /api/calls/initiate` - Start a call
- `POST /api/calls/end` - End a call
- `GET /api/calls/availability/:userId` - Check if user is online
- `GET /api/calls/online-users` - Get list of online users

### 3. Server Configuration (`src/index.ts`)

- Initialized WebSocket service with HTTP server
- Added calls routes to Express app
- Updated server to use HTTP server for Socket.IO

### 4. Dependencies

Added packages:
- `simple-peer` - WebRTC peer connection wrapper
- `@types/simple-peer` - TypeScript definitions

## How It Works

### Signaling Flow

1. **Call Initiation**
   ```javascript
   // Caller creates offer and sends through signaling server
   socket.emit('call_offer', {
     recipientId: 'user-id',
     offer: peerConnection.localDescription,
     callType: 'video' // or 'audio'
   });
   ```

2. **Call Reception**
   ```javascript
   // Recipient receives incoming call event
   socket.on('incoming_call', (data) => {
     // Show incoming call UI
     // User can accept or reject
   });
   ```

3. **Call Answer**
   ```javascript
   // Recipient sends answer back
   socket.emit('call_answer', {
     callerId: data.callerId,
     answer: peerConnection.localDescription,
     accepted: true
   });
   ```

4. **ICE Candidate Exchange**
   ```javascript
   // Both peers exchange ICE candidates
   socket.emit('ice_candidate', {
     recipientId: 'user-id',
     candidate: iceCandidate
   });
   ```

## Client-Side Integration

### React Native Example

```javascript
import io from 'socket.io-client';
import { RTCPeerConnection, RTCSessionDescription, RTCIceCandidate, mediaDevices } from 'react-native-webrtc';

class WebRTCManager {
  constructor(authToken) {
    this.socket = io('your-server-url', {
      auth: { token: authToken }
    });
    
    this.peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    
    this.setupSocketListeners();
    this.setupPeerConnection();
  }

  async initiateCall(recipientId, callType = 'video') {
    // Get user media
    const stream = await mediaDevices.getUserMedia({
      video: callType === 'video',
      audio: true
    });
    
    // Add stream to peer connection
    stream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, stream);
    });
    
    // Create offer
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    
    // Send offer through signaling server
    this.socket.emit('call_offer', {
      recipientId,
      offer,
      callType
    });
  }
}
```

### Web Example

```javascript
import io from 'socket.io-client';

class WebRTCClient {
  constructor(authToken) {
    this.socket = io('your-server-url', {
      auth: { token: authToken }
    });
    
    this.peerConnection = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' }
      ]
    });
    
    this.setupEventListeners();
  }

  async startCall(recipientId) {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });
    
    stream.getTracks().forEach(track => {
      this.peerConnection.addTrack(track, stream);
    });
    
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    
    this.socket.emit('call_offer', {
      recipientId,
      offer,
      callType: 'video'
    });
  }
}
```

## API Endpoints

### Initiate Call
```http
POST /api/calls/initiate
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "recipientId": "user-id",
  "callType": "video",
  "offer": {
    "type": "offer",
    "sdp": "..."
  }
}
```

### End Call
```http
POST /api/calls/end
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "recipientId": "user-id",
  "reason": "ended"
}
```

### Check Availability
```http
GET /api/calls/availability/user-id
Authorization: Bearer <jwt-token>
```

## Socket Events

### Client → Server

| Event | Data | Description |
|-------|------|-------------|
| `call_offer` | `{recipientId, offer, callType}` | Initiate call |
| `call_answer` | `{callerId, answer, accepted}` | Accept/reject call |
| `ice_candidate` | `{recipientId, candidate}` | Send ICE candidate |
| `call_end` | `{recipientId, reason}` | End call |
| `call_busy` | `{callerId}` | Signal busy |

### Server → Client

| Event | Data | Description |
|-------|------|-------------|
| `incoming_call` | `{callerId, offer, callType}` | Receive call |
| `call_answered` | `{recipientId, answer, accepted}` | Call response |
| `ice_candidate` | `{senderId, candidate}` | Receive ICE candidate |
| `call_ended` | `{endedBy, reason}` | Call terminated |
| `call_busy` | `{recipientId}` | User busy |

## Testing

### 1. Start the server
```bash
npm run dev
```

### 2. Test signaling (requires valid JWT token)
```bash
node test-webrtc-signaling.js
```

### 3. Check online users
```bash
curl -H "Authorization: Bearer <jwt-token>" \
     http://localhost:8000/api/calls/online-users
```

## STUN/TURN Servers

For production, consider using:

### Free STUN Servers
```javascript
{
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.stunprotocol.org:3478' }
  ]
}
```

### TURN Servers (for NAT traversal)
- **Twilio TURN**: Paid service with good reliability
- **Xirsys**: WebRTC infrastructure provider
- **CoTURN**: Self-hosted TURN server

## Security Considerations

1. **Authentication**: All WebRTC signaling requires valid JWT token
2. **Rate Limiting**: Existing rate limiting applies to call endpoints
3. **CORS**: Configure CORS properly for your client domains
4. **TURN Credentials**: Use time-limited TURN credentials in production

## Troubleshooting

### Common Issues

1. **ICE Connection Failed**
   - Check STUN/TURN server configuration
   - Verify network connectivity
   - Test with different ICE servers

2. **Media Access Denied**
   - Ensure HTTPS in production (required for getUserMedia)
   - Check browser permissions
   - Handle permission denied gracefully

3. **Signaling Issues**
   - Verify JWT token is valid
   - Check WebSocket connection
   - Monitor server logs for errors

### Debug Logs

Enable debug logging:
```javascript
// Client-side
localStorage.debug = 'socket.io-client:socket';

// Server-side
DEBUG=socket.io:* npm run dev
```

## Next Steps

1. **Call History**: Store call logs in database
2. **Group Calls**: Extend for multi-participant calls
3. **Screen Sharing**: Add screen capture support
4. **Call Quality**: Implement bandwidth adaptation
5. **Push Notifications**: Notify offline users of missed calls

## Production Deployment

1. **Environment Variables**
   ```env
   STUN_SERVER_URL=stun:stun.l.google.com:19302
   TURN_SERVER_URL=turn:your-turn-server.com:3478
   TURN_USERNAME=username
   TURN_CREDENTIAL=password
   ```

2. **SSL Certificate**: Required for WebRTC in production
3. **Load Balancing**: Use sticky sessions for Socket.IO
4. **Monitoring**: Monitor WebRTC connection success rates

Your WebRTC implementation is now ready for video and audio calling functionality!