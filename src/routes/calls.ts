import express from 'express';
import auth, { AuthRequest } from '../middleware/auth';
import { getWebSocketService } from '../lib/websocket';

const router = express.Router();

// Initiate a call
router.post('/initiate', auth, async (req: AuthRequest, res) => {
  try {
    const { recipientId, callType, offer } = req.body;
    
    if (!recipientId || !callType || !offer) {
      return res.status(400).json({ 
        message: 'recipientId, callType, and offer are required' 
      });
    }

    if (!['video', 'audio'].includes(callType)) {
      return res.status(400).json({ 
        message: 'callType must be either "video" or "audio"' 
      });
    }

    const wsService = getWebSocketService();
    
    // Check if recipient is online
    if (!wsService.isUserOnline(recipientId)) {
      return res.status(404).json({ 
        message: 'Recipient is not online' 
      });
    }

    // Initiate the call through WebSocket
    wsService.initiateCall(req.user!.userId, recipientId, callType, offer);

    res.json({ 
      message: 'Call initiated successfully',
      callerId: req.user!.userId,
      recipientId,
      callType,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error initiating call:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// End a call
router.post('/end', auth, async (req: AuthRequest, res) => {
  try {
    const { recipientId, reason } = req.body;
    
    if (!recipientId) {
      return res.status(400).json({ 
        message: 'recipientId is required' 
      });
    }

    const wsService = getWebSocketService();
    wsService.endCall(req.user!.userId, recipientId, reason);

    res.json({ 
      message: 'Call ended successfully',
      endedBy: req.user!.userId,
      recipientId,
      reason: reason || 'ended',
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error ending call:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Check if user is available for calls
router.get('/availability/:userId', auth, async (req: AuthRequest, res) => {
  try {
    const { userId } = req.params;
    
    const wsService = getWebSocketService();
    const isOnline = wsService.isUserOnline(userId);
    
    res.json({
      userId,
      isOnline,
      isAvailable: isOnline, // You can add more complex availability logic here
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get online users (for testing/debugging)
router.get('/online-users', auth, async (req: AuthRequest, res) => {
  try {
    const wsService = getWebSocketService();
    const onlineUsers = wsService.getOnlineUsers();
    
    res.json({
      onlineUsers,
      count: onlineUsers.length,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Error getting online users:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;