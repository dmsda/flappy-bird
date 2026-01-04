/**
 * =============================================
 * Room.js - Room/Lobby Management
 * =============================================
 * 
 * Manages game rooms with:
 * - Room creation/joining with codes
 * - Player ready state management
 * - Game start countdown
 * - Room lifecycle management
 */

class Room {
    /**
     * Create a new room
     * @param {string} code - Unique room code
     * @param {number} maxPlayers - Maximum players allowed (default: 8)
     */
    constructor(code, maxPlayers = 8) {
        this.code = code;
        this.maxPlayers = maxPlayers;
        this.players = new Map(); // playerId -> player object
        this.state = 'waiting'; // waiting, countdown, playing, ended
        this.countdownTimer = null;
        this.createdAt = Date.now();
    }

    /**
     * Add a player to the room
     * @param {string} id - Socket ID
     * @param {string} name - Player display name
     * @returns {object|null} Player object or null if room is full
     */
    addPlayer(id, name) {
        if (this.players.size >= this.maxPlayers) {
            return null; // Room is full
        }

        if (this.state !== 'waiting') {
            return null; // Game already started
        }

        // Assign a color based on join order
        const colors = [
            0xF7DC6F, // Yellow (default bird)
            0xE74C3C, // Red
            0x3498DB, // Blue
            0x2ECC71, // Green
            0x9B59B6, // Purple
            0xE67E22, // Orange
            0x1ABC9C, // Teal
            0xF1C40F  // Gold
        ];

        const player = {
            id,
            name: name || `Player ${this.players.size + 1}`,
            color: colors[this.players.size % colors.length],
            ready: false,
            // Game state (initialized when game starts)
            x: 0,
            y: 0,
            velocityY: 0,
            score: 0,
            alive: true,
            joinOrder: this.players.size
        };

        this.players.set(id, player);
        return player;
    }

    /**
     * Remove a player from the room
     * @param {string} id - Socket ID
     * @returns {boolean} True if player was removed
     */
    removePlayer(id) {
        const removed = this.players.delete(id);
        
        // If room is empty and game hasn't started, it can be cleaned up
        // If game is in progress and all players left, end the game
        if (this.players.size === 0) {
            this.state = 'ended';
            if (this.countdownTimer) {
                clearInterval(this.countdownTimer);
                this.countdownTimer = null;
            }
        }

        return removed;
    }

    /**
     * Get a player by ID
     * @param {string} id - Socket ID
     * @returns {object|undefined} Player object
     */
    getPlayer(id) {
        return this.players.get(id);
    }

    /**
     * Toggle player ready state
     * @param {string} id - Socket ID
     * @returns {boolean} New ready state
     */
    toggleReady(id) {
        const player = this.players.get(id);
        if (player) {
            player.ready = !player.ready;
            return player.ready;
        }
        return false;
    }

    /**
     * Set player ready state
     * @param {string} id - Socket ID
     * @param {boolean} ready - Ready state
     */
    setReady(id, ready) {
        const player = this.players.get(id);
        if (player) {
            player.ready = ready;
        }
    }

    /**
     * Check if all players are ready
     * @returns {boolean} True if all players are ready
     */
    allPlayersReady() {
        if (this.players.size < 2) return false; // Need at least 2 players
        
        for (const player of this.players.values()) {
            if (!player.ready) return false;
        }
        return true;
    }

    /**
     * Get all players as an array
     * @returns {Array} Array of player objects
     */
    getPlayersArray() {
        return Array.from(this.players.values());
    }

    /**
     * Get player count
     * @returns {number} Number of players
     */
    getPlayerCount() {
        return this.players.size;
    }

    /**
     * Check if room is full
     * @returns {boolean} True if room is at capacity
     */
    isFull() {
        return this.players.size >= this.maxPlayers;
    }

    /**
     * Check if room is empty
     * @returns {boolean} True if no players
     */
    isEmpty() {
        return this.players.size === 0;
    }

    /**
     * Get alive player count
     * @returns {number} Number of alive players
     */
    getAliveCount() {
        let count = 0;
        for (const player of this.players.values()) {
            if (player.alive) count++;
        }
        return count;
    }

    /**
     * Reset all players for a new game
     */
    resetPlayers() {
        for (const player of this.players.values()) {
            player.ready = false;
            player.x = 100;
            player.y = 300;
            player.velocityY = 0;
            player.score = 0;
            player.alive = true;
        }
    }

    /**
     * Get room info for client
     * @returns {object} Room information
     */
    toJSON() {
        return {
            code: this.code,
            state: this.state,
            maxPlayers: this.maxPlayers,
            playerCount: this.players.size,
            players: this.getPlayersArray().map(p => ({
                id: p.id,
                name: p.name,
                color: p.color,
                ready: p.ready,
                score: p.score,
                alive: p.alive
            }))
        };
    }
}

/**
 * RoomManager - Manages all game rooms
 */
class RoomManager {
    constructor() {
        this.rooms = new Map(); // roomCode -> Room
        this.playerRooms = new Map(); // playerId -> roomCode
    }

    /**
     * Generate a unique room code
     * @returns {string} 6-character room code
     */
    generateRoomCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code;
        do {
            code = '';
            for (let i = 0; i < 6; i++) {
                code += chars.charAt(Math.floor(Math.random() * chars.length));
            }
        } while (this.rooms.has(code));
        return code;
    }

    /**
     * Create a new room
     * @param {number} maxPlayers - Maximum players
     * @returns {Room} The created room
     */
    createRoom(maxPlayers = 8) {
        const code = this.generateRoomCode();
        const room = new Room(code, maxPlayers);
        this.rooms.set(code, room);
        console.log(`🏠 Room created: ${code}`);
        return room;
    }

    /**
     * Get a room by code
     * @param {string} code - Room code
     * @returns {Room|undefined} The room
     */
    getRoom(code) {
        return this.rooms.get(code?.toUpperCase());
    }

    /**
     * Join a player to a room
     * @param {string} playerId - Socket ID
     * @param {string} roomCode - Room code (null to create new)
     * @param {string} playerName - Display name
     * @returns {object} { room, player, error }
     */
    joinRoom(playerId, roomCode, playerName) {
        let room;
        let isNewRoom = false;

        if (roomCode) {
            // Join existing room
            room = this.getRoom(roomCode);
            if (!room) {
                return { error: 'Room not found' };
            }
            if (room.isFull()) {
                return { error: 'Room is full' };
            }
            if (room.state !== 'waiting') {
                return { error: 'Game already in progress' };
            }
        } else {
            // Create new room
            room = this.createRoom();
            isNewRoom = true;
        }

        const player = room.addPlayer(playerId, playerName);
        if (!player) {
            return { error: 'Failed to join room' };
        }

        this.playerRooms.set(playerId, room.code);
        console.log(`👤 ${player.name} joined room ${room.code}`);

        return { room, player, isNewRoom };
    }

    /**
     * Leave current room
     * @param {string} playerId - Socket ID
     * @returns {object|null} { room, player } or null
     */
    leaveRoom(playerId) {
        const roomCode = this.playerRooms.get(playerId);
        if (!roomCode) return null;

        const room = this.rooms.get(roomCode);
        if (!room) return null;

        const player = room.getPlayer(playerId);
        room.removePlayer(playerId);
        this.playerRooms.delete(playerId);

        // Clean up empty rooms
        if (room.isEmpty()) {
            this.rooms.delete(roomCode);
            console.log(`🗑️ Room deleted: ${roomCode}`);
        }

        console.log(`👋 Player ${playerId} left room ${roomCode}`);
        return { room, player };
    }

    /**
     * Get room for a player
     * @param {string} playerId - Socket ID
     * @returns {Room|undefined} The room
     */
    getPlayerRoom(playerId) {
        const roomCode = this.playerRooms.get(playerId);
        return roomCode ? this.rooms.get(roomCode) : undefined;
    }

    /**
     * Get statistics
     * @returns {object} Stats
     */
    getStats() {
        return {
            totalRooms: this.rooms.size,
            totalPlayers: this.playerRooms.size
        };
    }
}

module.exports = { Room, RoomManager };
