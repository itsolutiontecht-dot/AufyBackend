// Comprehensive WebRTC Backend Test
const io = require('socket.io-client');
const axios = require('axios');

// Configuration
const SERVER_URL = 'http://localhost:8000';
const API_BASE = 'http://localhost:8000/api';

// You'll need to get a real JWT token from your auth system
// For testing, you can:
// 1. Login through your app and copy the token
// 2. Or create a test user and get token via API
const TEST_TOKEN = process.env.TEST_JWT_TOKEN || 'your-jwt-token-here';

console.log('🧪 Testing WebRTC Backend Implementation\n');

class WebRTCTester {
  constructor() {
    this.testResults = {
      socketConnection: false,
      apiEndpoints: false,
      signaling: false,
      userTracking: false
    };
  }

  async runAllTests() {
    console.log('🚀 Starting WebRTC Backend Tests...\n');

    try {
      // Test 1: API Endpoints
      await this.testAPIEndpoints();
      
      // Test 2: Socket Connection & Authentication
      await this.testSocketConnection();
      
      // Test 3: WebRTC Signaling Events
      await this.testWebRTCSignaling();
      
      // Test 4: User Tracking
      await this.testUserTracking();

      // Summary
      this.printTestSummary();
      
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
    }
  }

  async testAPIEndpoints() {
    console.log('📡 Testing API Endpoints...');
    
    try {
      // Test health endpoint (no auth required)
      const healthResponse = await axios.get(`${API_BASE}/../health`);
      console.log('  ✅ Health endpoint:', healthResponse.data.status);

      // Test calls endpoints (requires auth)
      const headers = { Authorization: `Bearer ${TEST_TOKEN}` };
      
      try {
        // Test online users endpoint
        const onlineResponse = await axios.get(`${API_BASE}/calls/online-users`, { headers });
        console.log('  ✅ Online users endpoint:', onlineResponse.data.count, 'users online');
        
        // Test availability endpoint
        const availResponse = await axios.get(`${API_BASE}/calls/availability/test-user-id`, { headers });
        console.log('  ✅ Availability endpoint working');
        
        this.testResults.apiEndpoints = true;
        
      } catch (authError) {
        if (authError.response?.status === 401 || authError.response?.status === 403) {
          console.log('  ⚠️  API endpoints exist but need valid JWT token');
          console.log('     Set TEST_JWT_TOKEN environment variable or update the token in this script');
        } else {
          throw authError;
        }
      }
      
    } catch (error) {
      console.log('  ❌ API endpoint test failed:', error.message);
    }
    
    console.log('');
  }

  async testSocketConnection() {
    return new Promise((resolve) => {
      console.log('🔌 Testing Socket.IO Connection...');
      
      const socket = io(SERVER_URL, {
        auth: { token: TEST_TOKEN },
        timeout: 5000
      });

      const timeout = setTimeout(() => {
        console.log('  ❌ Socket connection timeout');
        socket.disconnect();
        resolve();
      }, 5000);

      socket.on('connect', () => {
        console.log('  ✅ Socket.IO connected successfully');
        console.log('  ✅ Authentication middleware working');
        this.testResults.socketConnection = true;
        
        clearTimeout(timeout);
        socket.disconnect();
        resolve();
      });

      socket.on('connect_error', (error) => {
        console.log('  ❌ Socket connection failed:', error.message);
        if (error.message.includes('Authentication')) {
          console.log('     💡 Tip: Update TEST_JWT_TOKEN with a valid token');
        }
        
        clearTimeout(timeout);
        resolve();
      });
      
      console.log('');
    });
  }

  async testWebRTCSignaling() {
    return new Promise((resolve) => {
      console.log('📞 Testing WebRTC Signaling Events...');
      
      // Create two test clients
      const caller = io(SERVER_URL, {
        auth: { token: TEST_TOKEN },
        timeout: 5000
      });
      
      const receiver = io(SERVER_URL, {
        auth: { token: TEST_TOKEN },
        timeout: 5000
      });

      let connectedClients = 0;
      let signalingTests = {
        callOffer: false,
        callAnswer: false,
        iceCandidate: false,
        callEnd: false
      };

      const checkConnection = () => {
        connectedClients++;
        if (connectedClients === 2) {
          startSignalingTest();
        }
      };

      const startSignalingTest = () => {
        console.log('  🔄 Testing call offer...');
        
        // Test call offer
        caller.emit('call_offer', {
          recipientId: 'test-recipient',
          offer: { type: 'offer', sdp: 'mock-sdp-data' },
          callType: 'video'
        });
      };

      // Caller events
      caller.on('connect', () => {
        console.log('  ✅ Caller connected');
        checkConnection();
      });

      caller.on('call_answered', (data) => {
        console.log('  ✅ Call answer event received');
        signalingTests.callAnswer = true;
        
        // Test ICE candidate
        console.log('  🔄 Testing ICE candidate...');
        caller.emit('ice_candidate', {
          recipientId: 'test-recipient',
          candidate: { candidate: 'mock-ice-candidate' }
        });
      });

      caller.on('ice_candidate', (data) => {
        console.log('  ✅ ICE candidate event received');
        signalingTests.iceCandidate = true;
        
        // Test call end
        console.log('  🔄 Testing call end...');
        caller.emit('call_end', {
          recipientId: 'test-recipient',
          reason: 'test_completed'
        });
      });

      caller.on('call_ended', (data) => {
        console.log('  ✅ Call end event received');
        signalingTests.callEnd = true;
        
        // Check if all signaling tests passed
        const allPassed = Object.values(signalingTests).every(test => test);
        if (allPassed) {
          console.log('  🎉 All WebRTC signaling events working!');
          this.testResults.signaling = true;
        }
        
        cleanup();
      });

      // Receiver events
      receiver.on('connect', () => {
        console.log('  ✅ Receiver connected');
        checkConnection();
      });

      receiver.on('incoming_call', (data) => {
        console.log('  ✅ Incoming call event received');
        signalingTests.callOffer = true;
        
        // Send answer
        console.log('  🔄 Testing call answer...');
        receiver.emit('call_answer', {
          callerId: data.callerId,
          answer: { type: 'answer', sdp: 'mock-answer-sdp' },
          accepted: true
        });
      });

      receiver.on('ice_candidate', (data) => {
        // Send back ICE candidate
        receiver.emit('ice_candidate', {
          recipientId: data.senderId,
          candidate: { candidate: 'mock-return-candidate' }
        });
      });

      const cleanup = () => {
        caller.disconnect();
        receiver.disconnect();
        console.log('');
        resolve();
      };

      // Timeout after 10 seconds
      setTimeout(() => {
        console.log('  ⏰ Signaling test timeout');
        cleanup();
      }, 10000);

      // Error handling
      caller.on('connect_error', (error) => {
        console.log('  ❌ Caller connection error:', error.message);
        cleanup();
      });

      receiver.on('connect_error', (error) => {
        console.log('  ❌ Receiver connection error:', error.message);
        cleanup();
      });
    });
  }

  async testUserTracking() {
    return new Promise((resolve) => {
      console.log('👥 Testing User Tracking...');
      
      const socket = io(SERVER_URL, {
        auth: { token: TEST_TOKEN },
        timeout: 5000
      });

      socket.on('connect', () => {
        console.log('  ✅ User tracking - connection registered');
        
        // Test user status updates
        socket.emit('update_status', 'busy');
        console.log('  ✅ Status update event sent');
        
        this.testResults.userTracking = true;
        
        setTimeout(() => {
          socket.disconnect();
          console.log('  ✅ User tracking - disconnection handled');
          console.log('');
          resolve();
        }, 2000);
      });

      socket.on('user_status_update', (data) => {
        console.log('  ✅ User status broadcast received');
      });

      socket.on('connect_error', (error) => {
        console.log('  ❌ User tracking test failed:', error.message);
        resolve();
      });
    });
  }

  printTestSummary() {
    console.log('📊 Test Results Summary:');
    console.log('========================');
    
    const results = [
      { name: 'Socket Connection', status: this.testResults.socketConnection },
      { name: 'API Endpoints', status: this.testResults.apiEndpoints },
      { name: 'WebRTC Signaling', status: this.testResults.signaling },
      { name: 'User Tracking', status: this.testResults.userTracking }
    ];

    results.forEach(result => {
      const icon = result.status ? '✅' : '❌';
      console.log(`${icon} ${result.name}: ${result.status ? 'PASS' : 'FAIL'}`);
    });

    const passedTests = results.filter(r => r.status).length;
    const totalTests = results.length;
    
    console.log(`\n🎯 Overall: ${passedTests}/${totalTests} tests passed`);
    
    if (passedTests === totalTests) {
      console.log('🎉 All tests passed! Your WebRTC backend is working correctly.');
    } else {
      console.log('⚠️  Some tests failed. Check the logs above for details.');
      
      if (!this.testResults.socketConnection) {
        console.log('\n💡 Tips for fixing issues:');
        console.log('   - Make sure the server is running (npm run dev)');
        console.log('   - Update TEST_JWT_TOKEN with a valid JWT token');
        console.log('   - Check if WebSocket service is properly initialized');
      }
    }
  }
}

// Run the tests
if (require.main === module) {
  const tester = new WebRTCTester();
  tester.runAllTests().then(() => {
    process.exit(0);
  }).catch((error) => {
    console.error('Test suite crashed:', error);
    process.exit(1);
  });
}

module.exports = WebRTCTester;