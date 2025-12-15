// Quick WebRTC Health Check
const axios = require('axios');

const SERVER_URL = 'http://localhost:8000';

async function quickHealthCheck() {
  console.log('🏥 WebRTC Backend Health Check');
  console.log('==============================\n');

  const checks = [];

  // 1. Server Running
  try {
    const response = await axios.get(`${SERVER_URL}/health`, { timeout: 5000 });
    checks.push({
      name: 'Server Running',
      status: true,
      message: `✅ ${response.data.message}`
    });
  } catch (error) {
    checks.push({
      name: 'Server Running', 
      status: false,
      message: `❌ Server not reachable: ${error.message}`
    });
  }

  // 2. WebRTC Routes Available
  try {
    await axios.get(`${SERVER_URL}/api/calls/online-users`);
    checks.push({
      name: 'WebRTC Routes',
      status: false,
      message: '❌ Routes accessible without auth (security issue)'
    });
  } catch (error) {
    if (error.response?.status === 401) {
      checks.push({
        name: 'WebRTC Routes',
        status: true,
        message: '✅ Routes protected by authentication'
      });
    } else if (error.response?.status === 404) {
      checks.push({
        name: 'WebRTC Routes',
        status: false,
        message: '❌ WebRTC routes not found'
      });
    } else {
      checks.push({
        name: 'WebRTC Routes',
        status: true,
        message: `✅ Routes exist (status: ${error.response?.status})`
      });
    }
  }

  // 3. Socket.IO Available
  const socketCheck = await new Promise((resolve) => {
    const io = require('socket.io-client');
    const socket = io(SERVER_URL, { timeout: 3000 });
    
    const timeout = setTimeout(() => {
      socket.disconnect();
      resolve({
        name: 'Socket.IO Server',
        status: false,
        message: '❌ Socket.IO connection timeout'
      });
    }, 3000);

    socket.on('connect', () => {
      clearTimeout(timeout);
      socket.disconnect();
      resolve({
        name: 'Socket.IO Server',
        status: true,
        message: '✅ Socket.IO server responding'
      });
    });

    socket.on('connect_error', (error) => {
      clearTimeout(timeout);
      if (error.message.includes('Authentication')) {
        resolve({
          name: 'Socket.IO Server',
          status: true,
          message: '✅ Socket.IO with auth middleware'
        });
      } else {
        resolve({
          name: 'Socket.IO Server',
          status: false,
          message: `❌ Socket.IO error: ${error.message}`
        });
      }
    });
  });
  
  checks.push(socketCheck);

  // 4. Dependencies Check
  try {
    require('socket.io');
    require('simple-peer');
    checks.push({
      name: 'Dependencies',
      status: true,
      message: '✅ Required packages installed'
    });
  } catch (error) {
    checks.push({
      name: 'Dependencies',
      status: false,
      message: `❌ Missing packages: ${error.message}`
    });
  }

  // Display Results
  console.log('Health Check Results:');
  console.log('====================');
  
  let passed = 0;
  checks.forEach(check => {
    console.log(check.message);
    if (check.status) passed++;
  });

  console.log(`\n🎯 Overall Health: ${passed}/${checks.length} checks passed`);

  if (passed === checks.length) {
    console.log('🎉 WebRTC backend is healthy and ready!');
    console.log('\n📋 Next Steps:');
    console.log('   1. Get a JWT token from your auth system');
    console.log('   2. Run: TEST_JWT_TOKEN="your-token" node test-webrtc-backend.js');
    console.log('   3. Or use: node monitor-webrtc-events.js');
  } else {
    console.log('⚠️  Some issues detected. Fix the failed checks above.');
    
    if (checks[0].status === false) {
      console.log('\n💡 Server not running? Try:');
      console.log('   npm run dev');
    }
  }

  return passed === checks.length;
}

// Run the health check
quickHealthCheck().catch(console.error);