/**
 * =============================================
 * Flappy Bird Multiplayer Server
 * =============================================
 * 
 * Node.js + Express + Socket.IO server for real-time
 * multiplayer Flappy Bird game.
 * 
 * Features:
 * - Room-based matchmaking
 * - Authoritative game state
 * - 60 FPS game loop
 * - Real-time state synchronization
 * 
 * Run: node server/index.js
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { RoomManager } = require('./Room');
const { GameState, GAME_CONFIG } = require('./GameState');

// =============================================
// Server Setup
// =============================================

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 3000;

// Serve static files from project root
app.use(express.static(path.join(__dirname, '..')));

// Room management
const roomManager = new RoomManager();

// Active game states (roomCode -> GameState)
const activeGames = new Map();

// =============================================
// Socket.IO Event Handlers
// =============================================

io.on('connection', (socket) => {
    console.log(`🔌 Player connected: ${socket.id}`);

    // -------------------------
    // Room Events
    // -------------------------

    /**
     * Join or create a room
     * @param {object} data - { roomCode?, playerName }
     */
    socket.on('joinRoom', (data) => {
        const { roomCode, playerName } = data;
        
        const result = roomManager.joinRoom(socket.id, roomCode, playerName);
        
        if (result.error) {
            socket.emit('error', { message: result.error });
            return;
        }

        const { room, player, isNewRoom } = result;

        // Join socket.io room for broadcasting
        socket.join(room.code);

        // Send confirmation to joining player
        socket.emit('roomJoined', {
            room: room.toJSON(),
            playerId: player.id,
            isHost: isNewRoom
        });

        // Notify other players in room
        socket.to(room.code).emit('playerJoined', {
            player: {
                id: player.id,
                name: player.name,
                color: player.color,
                ready: player.ready
            }
        });

        console.log(`👤 ${player.name} (${socket.id}) joined room ${room.code}`);
    });

    /**
     * Toggle ready state
     */
    socket.on('playerReady', (data) => {
        const room = roomManager.getPlayerRoom(socket.id);
        if (!room) return;

        const ready = data?.ready !== undefined ? data.ready : !room.getPlayer(socket.id)?.ready;
        room.setReady(socket.id, ready);

        // Broadcast ready state change
        io.to(room.code).emit('playerReadyChanged', {
            playerId: socket.id,
            ready: ready
        });

        // Check if all players are ready
        if (room.allPlayersReady() && room.state === 'waiting') {
            startCountdown(room);
        }
    });

    /**
     * Leave current room
     */
    socket.on('leaveRoom', () => {
        handlePlayerLeave(socket);
    });

    // -------------------------
    // Game Events
    // -------------------------

    /**
     * Handle player flap input
     */
    socket.on('playerFlap', (data) => {
        const room = roomManager.getPlayerRoom(socket.id);
        if (!room || room.state !== 'playing') return;

        const gameState = activeGames.get(room.code);
        if (gameState) {
            gameState.handleFlap(socket.id, data?.timestamp);
        }
    });

    // -------------------------
    // Disconnect Handling
    // -------------------------

    socket.on('disconnect', () => {
        console.log(`🔌 Player disconnected: ${socket.id}`);
        handlePlayerLeave(socket);
    });
});

// =============================================
// Helper Functions
// =============================================

/**
 * Handle player leaving (disconnect or manual leave)
 */
function handlePlayerLeave(socket) {
    const result = roomManager.leaveRoom(socket.id);
    if (!result) return;

    const { room, player } = result;
    socket.leave(room.code);

    // Notify remaining players
    io.to(room.code).emit('playerLeft', {
        playerId: socket.id,
        playerName: player?.name
    });

    // Stop game if room is empty
    if (room.isEmpty()) {
        stopGame(room.code);
    }
}

/**
 * Start countdown before game
 */
function startCountdown(room) {
    room.state = 'countdown';
    let countdown = 3;

    io.to(room.code).emit('gameCountdown', { countdown });

    const countdownInterval = setInterval(() => {
        countdown--;

        if (countdown > 0) {
            io.to(room.code).emit('gameCountdown', { countdown });
        } else {
            clearInterval(countdownInterval);
            startGame(room);
        }
    }, 1000);

    room.countdownTimer = countdownInterval;
}

/**
 * Start the game
 */
function startGame(room) {
    room.state = 'playing';
    room.resetPlayers();

    // Create game state
    const gameState = new GameState(room);
    gameState.initialize();
    activeGames.set(room.code, gameState);

    // Notify all players
    io.to(room.code).emit('gameStart', {
        config: GAME_CONFIG,
        state: gameState.getState()
    });

    // Start game loop
    const gameLoop = setInterval(() => {
        if (!gameState.isRunning) {
            clearInterval(gameLoop);
            endGame(room.code);
            return;
        }

        // Update at 60 FPS
        gameState.update(GAME_CONFIG.TICK_INTERVAL / 1000);

        // Broadcast state to all players
        io.to(room.code).emit('stateUpdate', gameState.getState());
    }, GAME_CONFIG.TICK_INTERVAL);

    // Store loop reference for cleanup
    room.gameLoop = gameLoop;

    console.log(`🎮 Game started in room ${room.code}`);
}

/**
 * End the game
 */
function endGame(roomCode) {
    const room = roomManager.getRoom(roomCode);
    const gameState = activeGames.get(roomCode);

    if (!room || !gameState) return;

    room.state = 'ended';

    // Send final rankings
    io.to(roomCode).emit('gameOver', {
        rankings: gameState.getRankings()
    });

    // Cleanup
    stopGame(roomCode);

    console.log(`🏁 Game ended in room ${roomCode}`);

    // Reset room state after delay (allow restart)
    setTimeout(() => {
        if (room && !room.isEmpty()) {
            room.state = 'waiting';
            room.resetPlayers();
            io.to(roomCode).emit('roomReset', room.toJSON());
        }
    }, 3000);
}

/**
 * Stop and cleanup game
 */
function stopGame(roomCode) {
    const room = roomManager.getRoom(roomCode);
    
    if (room?.gameLoop) {
        clearInterval(room.gameLoop);
        room.gameLoop = null;
    }

    if (room?.countdownTimer) {
        clearInterval(room.countdownTimer);
        room.countdownTimer = null;
    }

    activeGames.delete(roomCode);
}

// =============================================
// Start Server
// =============================================

server.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════╗
║   🐦 FLAPPY BIRD MULTIPLAYER SERVER 🐦         ║
╠════════════════════════════════════════════════╣
║   Server running on http://localhost:${PORT}      ║
║   Open multiplayer.html in browser to play!    ║
╚════════════════════════════════════════════════╝
    `);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n🛑 Shutting down server...');
    
    // Close all games
    for (const roomCode of activeGames.keys()) {
        stopGame(roomCode);
    }
    
    server.close(() => {
        console.log('👋 Server closed');
        process.exit(0);
    });
});
