// WebRTC Event Monitor - Real-time monitoring of WebRTC events
const io = require('socket.io-client');

const SERVER_URL = 'http://localhost:8000';
const TEST_TOKEN = process.env.TEST_JWT_TOKEN || 'your-jwt-token-here';

console.log('📡 WebRTC Event Monitor');
console.log('=======================');
console.log('This will monitor all WebRTC signaling events in real-time.\n');

class WebRTCMonitor {
  constructor() {
    this.eventCounts = {
      connections: 0,
      disconnections: 0,
      callOffers: 0,
      callAnswers: 0,
      iceCandidates: 0,
      callEnds: 0,
      incomingCalls: 0,
      callsAnswered: 0,
      callsEnded: 0,
      statusUpdates: 0
    };
    
    this.startTime = new Date();
  }

  start() {
    console.log('🔌 Connecting to WebRTC signaling server...');
    
    this.socket = io(SERVER_URL, {
      auth: { token: TEST_TOKEN }
    });

    this.setupEventListeners();
    this.startStatsDisplay();
  }

  setupEventListeners() {
    // Connection events
    this.socket.on('connect', () => {
      console.log('✅ Connected to signaling server');
      console.log(`📍 Socket ID: ${this.socket.id}`);
      console.log('👂 Listening for WebRTC events...\n');
      this.eventCounts.connections++;
    });

    this.socket.on('disconnect', (reason) => {
      console.log(`❌ Disconnected: ${reason}`);
      this.eventCounts.disconnections++;
    });

    this.socket.on('connect_error', (error) => {
      console.log('❌ Connection error:', error.message);
      if (error.message.includes('Authentication')) {
        console.log('💡 Update TEST_JWT_TOKEN environment variable with a valid JWT token');
      }
    });

    // WebRTC Signaling Events (Incoming)
    this.socket.on('incoming_call', (data) => {
      this.logEvent('📞 INCOMING CALL', data, 'incoming');
      this.eventCounts.incomingCalls++;
    });

    this.socket.on('call_answered', (data) => {
      this.logEvent('✅ CALL ANSWERED', data, 'success');
      this.eventCounts.callsAnswered++;
    });

    this.socket.on('call_ended', (data) => {
      this.logEvent('📴 CALL ENDED', data, 'info');
      this.eventCounts.callsEnded++;
    });

    this.socket.on('ice_candidate', (data) => {
      this.logEvent('🧊 ICE CANDIDATE', data, 'data');
      this.eventCounts.iceCandidates++;
    });

    this.socket.on('call_busy', (data) => {
      this.logEvent('📵 CALL BUSY', data, 'warning');
    });

    this.socket.on('user_status_update', (data) => {
      this.logEvent('👤 USER STATUS', data, 'info');
      this.eventCounts.statusUpdates++;
    });

    // Monitor outgoing events by wrapping emit
    const originalEmit = this.socket.emit.bind(this.socket);
    this.socket.emit = (event, data, ...args) => {
      if (this.isWebRTCEvent(event)) {
        this.logEvent(`📤 OUTGOING: ${event.toUpperCase()}`, data, 'outgoing');
        this.updateOutgoingEventCount(event);
      }
      return originalEmit(event, data, ...args);
    };
  }

  isWebRTCEvent(event) {
    const webrtcEvents = [
      'call_offer', 'call_answer', 'ice_candidate', 
      'call_end', 'call_busy', 'update_status'
    ];
    return webrtcEvents.includes(event);
  }

  updateOutgoingEventCount(event) {
    switch (event) {
      case 'call_offer': this.eventCounts.callOffers++; break;
      case 'call_answer': this.eventCounts.callAnswers++; break;
      case 'ice_candidate': this.eventCounts.iceCandidates++; break;
      case 'call_end': this.eventCounts.callEnds++; break;
    }
  }

  logEvent(title, data, type = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const colors = {
      incoming: '\x1b[36m',    // Cyan
      outgoing: '\x1b[35m',    // Magenta  
      success: '\x1b[32m',     // Green
      warning: '\x1b[33m',     // Yellow
      error: '\x1b[31m',       // Red
      info: '\x1b[37m',        // White
      data: '\x1b[90m'         // Gray
    };
    
    const color = colors[type] || colors.info;
    const reset = '\x1b[0m';
    
    console.log(`${color}[${timestamp}] ${title}${reset}`);
    
    if (data && typeof data === 'object') {
      // Pretty print important fields
      const important = {};
      if (data.callerId) important.callerId = data.callerId;
      if (data.recipientId) important.recipientId = data.recipientId;
      if (data.callType) important.callType = data.callType;
      if (data.accepted !== undefined) important.accepted = data.accepted;
      if (data.reason) important.reason = data.reason;
      if (data.status) important.status = data.status;
      if (data.userId) important.userId = data.userId;
      
      if (Object.keys(important).length > 0) {
        console.log(`   ${JSON.stringify(important)}`);
      }
    }
    console.log('');
  }

  startStatsDisplay() {
    // Display stats every 30 seconds
    setInterval(() => {
      this.displayStats();
    }, 30000);

    // Display stats on Ctrl+C
    process.on('SIGINT', () => {
      console.log('\n\n📊 Final Statistics:');
      this.displayStats();
      process.exit(0);
    });
  }

  displayStats() {
    const uptime = Math.floor((Date.now() - this.startTime) / 1000);
    const minutes = Math.floor(uptime / 60);
    const seconds = uptime % 60;
    
    console.log('\n📊 WebRTC Event Statistics');
    console.log('==========================');
    console.log(`⏱️  Uptime: ${minutes}m ${seconds}s`);
    console.log(`🔌 Connections: ${this.eventCounts.connections}`);
    console.log(`❌ Disconnections: ${this.eventCounts.disconnections}`);
    console.log('');
    console.log('📞 Call Events:');
    console.log(`   Offers Sent: ${this.eventCounts.callOffers}`);
    console.log(`   Incoming Calls: ${this.eventCounts.incomingCalls}`);
    console.log(`   Answers Sent: ${this.eventCounts.callAnswers}`);
    console.log(`   Calls Answered: ${this.eventCounts.callsAnswered}`);
    console.log(`   Calls Ended: ${this.eventCounts.callEnds + this.eventCounts.callsEnded}`);
    console.log('');
    console.log('🧊 ICE Candidates:', this.eventCounts.iceCandidates);
    console.log('👤 Status Updates:', this.eventCounts.statusUpdates);
    console.log('');
  }

  // Test methods to simulate events
  simulateCall(recipientId = 'test-recipient') {
    console.log('🧪 Simulating call offer...');
    this.socket.emit('call_offer', {
      recipientId,
      offer: { type: 'offer', sdp: 'mock-sdp-data' },
      callType: 'video'
    });
  }

  simulateAnswer(callerId = 'test-caller', accepted = true) {
    console.log(`🧪 Simulating call ${accepted ? 'accept' : 'reject'}...`);
    this.socket.emit('call_answer', {
      callerId,
      answer: accepted ? { type: 'answer', sdp: 'mock-answer' } : null,
      accepted
    });
  }

  simulateICE(recipientId = 'test-recipient') {
    console.log('🧪 Simulating ICE candidate...');
    this.socket.emit('ice_candidate', {
      recipientId,
      candidate: { candidate: 'mock-ice-candidate' }
    });
  }

  simulateEndCall(recipientId = 'test-recipient') {
    console.log('🧪 Simulating call end...');
    this.socket.emit('call_end', {
      recipientId,
      reason: 'test_simulation'
    });
  }
}

// Create and start monitor
const monitor = new WebRTCMonitor();
monitor.start();

// Add interactive commands
console.log('💡 Interactive Commands:');
console.log('   Type "call" to simulate a call offer');
console.log('   Type "answer" to simulate accepting a call');
console.log('   Type "reject" to simulate rejecting a call');
console.log('   Type "ice" to simulate ICE candidate');
console.log('   Type "end" to simulate ending a call');
console.log('   Type "stats" to show current statistics');
console.log('   Type "quit" to exit');
console.log('');

// Handle user input
process.stdin.setEncoding('utf8');
process.stdin.on('readable', () => {
  const chunk = process.stdin.read();
  if (chunk !== null) {
    const command = chunk.trim().toLowerCase();
    
    switch (command) {
      case 'call':
        monitor.simulateCall();
        break;
      case 'answer':
        monitor.simulateAnswer();
        break;
      case 'reject':
        monitor.simulateAnswer('test-caller', false);
        break;
      case 'ice':
        monitor.simulateICE();
        break;
      case 'end':
        monitor.simulateEndCall();
        break;
      case 'stats':
        monitor.displayStats();
        break;
      case 'quit':
      case 'exit':
        console.log('👋 Goodbye!');
        process.exit(0);
        break;
      default:
        if (command) {
          console.log('❓ Unknown command. Available: call, answer, reject, ice, end, stats, quit');
        }
    }
  }
});

console.log('🎯 Monitor is running. Press Ctrl+C to see final stats and exit.\n');