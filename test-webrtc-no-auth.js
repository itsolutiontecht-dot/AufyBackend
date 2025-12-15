// Test WebRTC without authentication (for development)
const axios = require('axios');

const SERVER_URL = 'http://localhost:8000';

async function testWebRTCEndpoints() {
  console.log('🧪 Testing WebRTC Endpoints (No Auth)\n');

  const tests = [
    {
      name: 'Health Check',
      test: async () => {
        const response = await axios.get(`${SERVER_URL}/health`);
        return response.data.status === 'ok';
      }
    },
    {
      name: 'Calls Routes Exist',
      test: async () => {
        try {
          await axios.get(`${SERVER_URL}/api/calls/online-users`);
          return false; // Should not succeed without auth
        } catch (error) {
          return error.response?.status === 401; // Should require auth
        }
      }
    },
    {
      name: 'Socket.IO Server',
      test: async () => {
        return new Promise((resolve) => {
          const io = require('socket.io-client');
          const socket = io(SERVER_URL, { timeout: 3000 });
          
          const timeout = setTimeout(() => {
            socket.disconnect();
            resolve(false);
          }, 3000);

          socket.on('connect', () => {
            clearTimeout(timeout);
            socket.disconnect();
            resolve(true);
          });

          socket.on('connect_error', (error) => {
            clearTimeout(timeout);
            // Auth error is expected and means the server is working
            resolve(error.message.includes('Authentication'));
          });
        });
      }
    }
  ];

  console.log('Running tests...\n');
  
  let passed = 0;
  for (const test of tests) {
    try {
      const result = await test.test();
      const status = result ? '✅ PASS' : '❌ FAIL';
      console.log(`${status} ${test.name}`);
      if (result) passed++;
    } catch (error) {
      console.log(`❌ FAIL ${test.name}: ${error.message}`);
    }
  }

  console.log(`\n🎯 Results: ${passed}/${tests.length} tests passed`);
  
  if (passed === tests.length) {
    console.log('\n🎉 WebRTC backend is working correctly!');
    console.log('\n📋 What this means:');
    console.log('   ✅ Server is running and responding');
    console.log('   ✅ WebRTC routes are registered');
    console.log('   ✅ Socket.IO server is active');
    console.log('   ✅ Authentication middleware is protecting endpoints');
    console.log('\n🔐 To test with real authentication:');
    console.log('   1. Create a test user or login to get a JWT token');
    console.log('   2. Set environment variable: TEST_JWT_TOKEN="your-token"');
    console.log('   3. Run: node test-webrtc-backend.js');
    console.log('\n📡 To monitor WebRTC events in real-time:');
    console.log('   1. Get a JWT token');
    console.log('   2. Run: TEST_JWT_TOKEN="your-token" node monitor-webrtc-events.js');
  } else {
    console.log('\n⚠️  Some tests failed. Check your server configuration.');
  }
}

testWebRTCEndpoints().catch(console.error);