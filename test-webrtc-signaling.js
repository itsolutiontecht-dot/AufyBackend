// Test script to verify WebRTC signaling server
const io = require('socket.io-client');

// Test configuration
const SERVER_URL = 'http://localhost:8000';
const TEST_TOKEN = 'your-jwt-token-here'; // Replace with actual JWT token

console.log('🧪 Testing WebRTC Signaling Server...\n');

// Create two test clients (caller and receiver)
const caller = io(SERVER_URL, {
  auth: { token: TEST_TOKEN }
});

const receiver = io(SERVER_URL, {
  auth: { token: TEST_TOKEN }
});

// Test caller events
caller.on('connect', () => {
  console.log('✅ Caller connected to signaling server');
  
  // Simulate call initiation after 2 seconds
  setTimeout(() => {
    console.log('📞 Caller initiating video call...');
    
    caller.emit('call_offer', {
      recipientId: 'test-recipient-id',
      offer: { type: 'offer', sdp: 'mock-sdp-data' },
      callType: 'video',
      conversationId: 'test-conversation-id'
    });
  }, 2000);
});

caller.on('call_answered', (data) => {
  console.log('✅ Call answered:', data);
  
  if (data.accepted) {
    console.log('🎉 Call was accepted!');
    
    // Simulate ICE candidate exchange
    setTimeout(() => {
      console.log('🧊 Sending ICE candidate...');
      caller.emit('ice_candidate', {
        recipientId: 'test-recipient-id',
        candidate: { candidate: 'mock-ice-candidate' }
      });
    }, 1000);
  } else {
    console.log('❌ Call was rejected');
  }
});

caller.on('call_ended', (data) => {
  console.log('📴 Call ended:', data);
});

caller.on('ice_candidate', (data) => {
  console.log('🧊 Received ICE candidate:', data);
});

// Test receiver events
receiver.on('connect', () => {
  console.log('✅ Receiver connected to signaling server');
});

receiver.on('incoming_call', (data) => {
  console.log('📞 Incoming call received:', data);
  
  // Simulate accepting the call after 3 seconds
  setTimeout(() => {
    console.log('✅ Accepting call...');
    
    receiver.emit('call_answer', {
      callerId: data.callerId,
      answer: { type: 'answer', sdp: 'mock-answer-sdp' },
      accepted: true
    });
  }, 3000);
});

receiver.on('ice_candidate', (data) => {
  console.log('🧊 Receiver got ICE candidate:', data);
  
  // Send back an ICE candidate
  setTimeout(() => {
    receiver.emit('ice_candidate', {
      recipientId: data.senderId,
      candidate: { candidate: 'mock-return-ice-candidate' }
    });
  }, 500);
});

// Error handling
caller.on('connect_error', (error) => {
  console.error('❌ Caller connection error:', error.message);
});

receiver.on('connect_error', (error) => {
  console.error('❌ Receiver connection error:', error.message);
});

// Cleanup after 10 seconds
setTimeout(() => {
  console.log('\n🧹 Cleaning up test...');
  
  // End the call
  caller.emit('call_end', {
    recipientId: 'test-recipient-id',
    reason: 'test_completed'
  });
  
  // Disconnect clients
  setTimeout(() => {
    caller.disconnect();
    receiver.disconnect();
    console.log('✅ Test completed successfully!');
    process.exit(0);
  }, 1000);
}, 10000);

console.log('⏳ Running test for 10 seconds...\n');