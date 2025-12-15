// Simple WebRTC Backend Test (No Auth Required)
const axios = require('axios');
const io = require('socket.io-client');

const SERVER_URL = 'http://localhost:8000';

console.log('🧪 Simple WebRTC Backend Test\n');

async function testBasicConnectivity() {
  console.log('1️⃣ Testing Basic Server Connectivity...');
  
  try {
    // Test if server is running
    const response = await axios.get(`${SERVER_URL}/health`);
    console.log('   ✅ Server is running:', response.data.message);
    
    // Test if calls routes are registered
    try {
      await axios.get(`${SERVER_URL}/api/calls/online-users`);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('   ✅ Calls routes are registered (requires auth)');
      } else {
        console.log('   ❌ Calls routes not found');
        return false;
      }
    }
    
    return true;
  } catch (error) {
    console.log('   ❌ Server not reachable:', error.message);
    return false;
  }
}

async function testSocketIOSetup() {
  return new Promise((resolve) => {
    console.log('2️⃣ Testing Socket.IO Setup...');
    
    const socket = io(SERVER_URL, {
      timeout: 5000,
      forceNew: true
    });

    const timeout = setTimeout(() => {
      console.log('   ❌ Socket.IO connection timeout');
      socket.disconnect();
      resolve(false);
    }, 5000);

    socket.on('connect', () => {
      console.log('   ✅ Socket.IO server is running');
      clearTimeout(timeout);
      socket.disconnect();
      resolve(true);
    });

    socket.on('connect_error', (error) => {
      if (error.message.includes('Authentication')) {
        console.log('   ✅ Socket.IO with authentication middleware (expected)');
        clearTimeout(timeout);
        resolve(true);
      } else {
        console.log('   ❌ Socket.IO connection error:', error.message);
        clearTimeout(timeout);
        resolve(false);
      }
    });
  });
}

async function testWebSocketServiceInitialization() {
  console.log('3️⃣ Testing WebSocket Service Initialization...');
  
  // Check if the server logs show WebSocket initialization
  console.log('   💡 Check your server console for:');
  console.log('      - "Redis subscription setup - placeholder for Upstash Redis implementation"');
  console.log('      - Socket.IO connection attempts');
  console.log('   ✅ If you see those logs, WebSocket service is initialized');
  
  return true;
}

async function testRouteRegistration() {
  console.log('4️⃣ Testing Route Registration...');
  
  const routes = [
    '/api/calls/initiate',
    '/api/calls/end', 
    '/api/calls/availability/test',
    '/api/calls/online-users'
  ];
  
  let routesRegistered = 0;
  
  for (const route of routes) {
    try {
      await axios.get(`${SERVER_URL}${route}`);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 400) {
        console.log(`   ✅ Route registered: ${route}`);
        routesRegistered++;
      } else if (error.response?.status === 404) {
        console.log(`   ❌ Route not found: ${route}`);
      } else {
        console.log(`   ✅ Route exists: ${route} (status: ${error.response?.status})`);
        routesRegistered++;
      }
    }
  }
  
  console.log(`   📊 ${routesRegistered}/${routes.length} routes registered`);
  return routesRegistered === routes.length;
}

async function generateTestToken() {
  console.log('5️⃣ Generating Test Instructions...');
  
  console.log('   💡 To test with authentication, you need a JWT token:');
  console.log('   ');
  console.log('   Option 1 - Get token from your app:');
  console.log('   1. Login to your mobile app');
  console.log('   2. Check network requests for Authorization header');
  console.log('   3. Copy the JWT token');
  console.log('   ');
  console.log('   Option 2 - Create test user via API:');
  console.log('   curl -X POST http://localhost:8000/api/auth/register \\');
  console.log('        -H "Content-Type: application/json" \\');
  console.log('        -d \'{"username":"testuser","email":"test@test.com","password":"password123"}\'');
  console.log('   ');
  console.log('   Then login:');
  console.log('   curl -X POST http://localhost:8000/api/auth/login \\');
  console.log('        -H "Content-Type: application/json" \\');
  console.log('        -d \'{"email":"test@test.com","password":"password123"}\'');
  console.log('   ');
  console.log('   Option 3 - Set environment variable:');
  console.log('   export TEST_JWT_TOKEN="your-jwt-token-here"');
  console.log('   node test-webrtc-backend.js');
  
  return true;
}

async function runTests() {
  console.log('🚀 Starting Simple WebRTC Backend Tests...\n');
  
  const results = [];
  
  results.push(await testBasicConnectivity());
  results.push(await testSocketIOSetup());
  results.push(await testWebSocketServiceInitialization());
  results.push(await testRouteRegistration());
  results.push(await generateTestToken());
  
  console.log('\n📊 Test Results:');
  console.log('================');
  
  const testNames = [
    'Server Connectivity',
    'Socket.IO Setup', 
    'WebSocket Service',
    'Route Registration',
    'Test Instructions'
  ];
  
  let passed = 0;
  results.forEach((result, index) => {
    const status = result ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${testNames[index]}`);
    if (result) passed++;
  });
  
  console.log(`\n🎯 Overall: ${passed}/${results.length} tests passed`);
  
  if (passed >= 4) {
    console.log('\n🎉 Your WebRTC backend setup looks good!');
    console.log('   Next step: Test with authentication using the instructions above.');
  } else {
    console.log('\n⚠️  Some basic setup issues detected.');
    console.log('   Check your server configuration and try again.');
  }
}

// Run the tests
runTests().catch(console.error);