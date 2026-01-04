/**
 * =============================================
 * NetworkManager - Socket.IO Communication Layer
 * =============================================
 * 
 * Handles all network communication with the game server:
 * - Connection management
 * - Event handling
 * - State interpolation buffer
 * - Latency tracking
 * 
 * This is a singleton accessible throughout the game.
 */

class NetworkManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.playerId = null;
        this.currentRoom = null;
        this.isHost = false;
        
        // Latency tracking
        this.latency = 0;
        this.pingInterval = null;
        
        // Event listeners (callbacks)
        this.listeners = new Map();
        
        // State interpolation buffer
        this.stateBuffer = [];
        this.maxBufferSize = 3;
    }
    
    /**
     * Connect to the game server
     * @param {string} serverUrl - Server URL (default: current host)
     * @returns {Promise} Resolves when connected
     */
    connect(serverUrl = window.location.origin) {
        return new Promise((resolve, reject) => {
            if (this.socket && this.isConnected) {
                resolve();
                return;
            }
            
            console.log(`🔌 Connecting to ${serverUrl}...`);
            
            // Connect to Socket.IO server
            this.socket = io(serverUrl, {
                transports: ['websocket'],
                upgrade: false
            });
            
            this.socket.on('connect', () => {
                console.log('✅ Connected to server');
                this.isConnected = true;
                this.startPingInterval();
                resolve();
            });
            
            this.socket.on('disconnect', (reason) => {
                console.log(`❌ Disconnected: ${reason}`);
                this.isConnected = false;
                this.stopPingInterval();
                this.emit('disconnected', { reason });
            });
            
            this.socket.on('connect_error', (error) => {
                console.error('Connection error:', error);
                this.isConnected = false;
                reject(error);
            });
            
            // Setup event handlers
            this.setupEventHandlers();
        });
    }
    
    /**
     * Disconnect from server
     */
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.isConnected = false;
        this.stopPingInterval();
    }
    
    /**
     * Setup all Socket.IO event handlers
     */
    setupEventHandlers() {
        // Room events
        this.socket.on('roomJoined', (data) => {
            console.log('🏠 Joined room:', data.room.code);
            this.currentRoom = data.room;
            this.playerId = data.playerId;
            this.isHost = data.isHost;
            this.emit('roomJoined', data);
        });
        
        this.socket.on('playerJoined', (data) => {
            console.log('👤 Player joined:', data.player.name);
            this.emit('playerJoined', data);
        });
        
        this.socket.on('playerLeft', (data) => {
            console.log('👋 Player left:', data.playerName);
            this.emit('playerLeft', data);
        });
        
        this.socket.on('playerReadyChanged', (data) => {
            this.emit('playerReadyChanged', data);
        });
        
        // Game events
        this.socket.on('gameCountdown', (data) => {
            console.log('⏱️ Countdown:', data.countdown);
            this.emit('gameCountdown', data);
        });
        
        this.socket.on('gameStart', (data) => {
            console.log('🎮 Game started!');
            this.stateBuffer = []; // Clear buffer
            this.emit('gameStart', data);
        });
        
        this.socket.on('stateUpdate', (data) => {
            // Add to interpolation buffer
            this.stateBuffer.push({
                timestamp: Date.now(),
                state: data
            });
            
            // Keep buffer size limited
            while (this.stateBuffer.length > this.maxBufferSize) {
                this.stateBuffer.shift();
            }
            
            this.emit('stateUpdate', data);
        });
        
        this.socket.on('gameOver', (data) => {
            console.log('🏁 Game over!');
            this.emit('gameOver', data);
        });
        
        this.socket.on('roomReset', (data) => {
            console.log('🔄 Room reset');
            this.currentRoom = data;
            this.emit('roomReset', data);
        });
        
        // Error handling
        this.socket.on('error', (data) => {
            console.error('❌ Server error:', data.message);
            this.emit('error', data);
        });
    }
    
    // =============================================
    // Room Actions
    // =============================================
    
    /**
     * Join or create a room
     * @param {string} playerName - Display name
     * @param {string} roomCode - Room code (null to create new)
     */
    joinRoom(playerName, roomCode = null) {
        this.socket.emit('joinRoom', {
            playerName,
            roomCode: roomCode?.toUpperCase()
        });
    }
    
    /**
     * Leave current room
     */
    leaveRoom() {
        this.socket.emit('leaveRoom');
        this.currentRoom = null;
        this.isHost = false;
    }
    
    /**
     * Toggle ready state
     * @param {boolean} ready - Ready state (optional, toggles if not provided)
     */
    setReady(ready) {
        this.socket.emit('playerReady', { ready });
    }
    
    // =============================================
    // Game Actions
    // =============================================
    
    /**
     * Send flap input to server
     */
    flap() {
        this.socket.emit('playerFlap', {
            timestamp: Date.now()
        });
    }
    
    // =============================================
    // State Interpolation
    // =============================================
    
    /**
     * Get interpolated state for smooth rendering
     * @returns {object|null} Interpolated game state
     */
    getInterpolatedState() {
        if (this.stateBuffer.length < 2) {
            return this.stateBuffer.length > 0 ? this.stateBuffer[0].state : null;
        }
        
        // Use the two most recent states for interpolation
        const older = this.stateBuffer[this.stateBuffer.length - 2];
        const newer = this.stateBuffer[this.stateBuffer.length - 1];
        
        const timeDiff = newer.timestamp - older.timestamp;
        const interpolationFactor = Math.min(1, (Date.now() - newer.timestamp) / timeDiff);
        
        // Interpolate positions
        const interpolatedPlayers = newer.state.players.map(newPlayer => {
            const oldPlayer = older.state.players.find(p => p.id === newPlayer.id);
            if (!oldPlayer) return newPlayer;
            
            return {
                ...newPlayer,
                x: this.lerp(oldPlayer.x, newPlayer.x, interpolationFactor),
                y: this.lerp(oldPlayer.y, newPlayer.y, interpolationFactor)
            };
        });
        
        return {
            ...newer.state,
            players: interpolatedPlayers
        };
    }
    
    /**
     * Linear interpolation
     */
    lerp(a, b, t) {
        return a + (b - a) * t;
    }
    
    // =============================================
    // Event Emitter Pattern
    // =============================================
    
    /**
     * Register an event listener
     * @param {string} event - Event name
     * @param {function} callback - Callback function
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }
    
    /**
     * Remove an event listener
     * @param {string} event - Event name
     * @param {function} callback - Callback function
     */
    off(event, callback) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index !== -1) {
                callbacks.splice(index, 1);
            }
        }
    }
    
    /**
     * Emit an event to all listeners
     * @param {string} event - Event name
     * @param {object} data - Event data
     */
    emit(event, data) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            callbacks.forEach(cb => cb(data));
        }
    }
    
    // =============================================
    // Latency Tracking
    // =============================================
    
    startPingInterval() {
        this.pingInterval = setInterval(() => {
            const start = Date.now();
            this.socket.emit('ping', {}, () => {
                this.latency = Date.now() - start;
            });
        }, 2000);
    }
    
    stopPingInterval() {
        if (this.pingInterval) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
        }
    }
    
    /**
     * Get current latency
     * @returns {number} Latency in ms
     */
    getLatency() {
        return this.latency;
    }
}

// Create global singleton instance
const networkManager = new NetworkManager();
