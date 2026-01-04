/**
 * =============================================
 * GameState.js - Server-Side Game Logic
 * =============================================
 * 
 * Authoritative game state management:
 * - Physics simulation (gravity, velocity)
 * - Pipe generation and movement
 * - Collision detection
 * - Score calculation
 * - State broadcasting
 * 
 * The server is the single source of truth for all game state.
 */

// Game constants (must match client for prediction)
const GAME_CONFIG = {
    // Physics
    GRAVITY: 1200,
    JUMP_VELOCITY: -400,
    
    // Game dimensions
    GAME_WIDTH: 400,
    GAME_HEIGHT: 600,
    
    // Bird
    BIRD_START_X: 100,
    BIRD_START_Y: 300,
    BIRD_WIDTH: 40,
    BIRD_HEIGHT: 30,
    BIRD_HITBOX_WIDTH: 30,
    BIRD_HITBOX_HEIGHT: 22,
    
    // Pipes
    PIPE_SPEED: 200,
    PIPE_SPAWN_INTERVAL: 1500, // ms
    PIPE_GAP: 150,
    PIPE_WIDTH: 60,
    MIN_PIPE_HEIGHT: 80,
    
    // Ground
    GROUND_HEIGHT: 80,
    
    // Tick rate
    TICK_RATE: 60, // FPS
    TICK_INTERVAL: 1000 / 60 // ~16.67ms
};

/**
 * GameState - Manages a single game instance
 */
class GameState {
    /**
     * Create a new game state
     * @param {Room} room - The room this game belongs to
     */
    constructor(room) {
        this.room = room;
        this.pipes = [];
        this.pipeIdCounter = 0;
        this.gameTime = 0;
        this.isRunning = false;
        this.lastPipeSpawn = 0;
        this.groundY = GAME_CONFIG.GAME_HEIGHT - GAME_CONFIG.GROUND_HEIGHT;
        
        // Scoring
        this.scoreZones = []; // Track which pipes have been passed
    }

    /**
     * Initialize game state for all players
     */
    initialize() {
        // Reset all players to starting positions
        const players = this.room.getPlayersArray();
        
        players.forEach((player, index) => {
            // Stagger starting positions slightly
            player.x = GAME_CONFIG.BIRD_START_X;
            player.y = GAME_CONFIG.BIRD_START_Y + (index * 5); // Slight vertical offset
            player.velocityY = 0;
            player.score = 0;
            player.alive = true;
            player.passedPipes = new Set(); // Track passed pipe IDs
        });

        // Clear pipes
        this.pipes = [];
        this.pipeIdCounter = 0;
        this.gameTime = 0;
        this.lastPipeSpawn = -GAME_CONFIG.PIPE_SPAWN_INTERVAL; // Spawn first pipe immediately
        this.isRunning = true;

        console.log(`🎮 Game initialized for room ${this.room.code} with ${players.length} players`);
    }

    /**
     * Process a flap (jump) input from a player
     * @param {string} playerId - Socket ID
     * @param {number} timestamp - Client timestamp (for lag compensation)
     */
    handleFlap(playerId, timestamp) {
        const player = this.room.getPlayer(playerId);
        if (!player || !player.alive || !this.isRunning) return;

        // Apply jump velocity
        player.velocityY = GAME_CONFIG.JUMP_VELOCITY;
    }

    /**
     * Update game state (called every tick)
     * @param {number} deltaTime - Time since last update in seconds
     */
    update(deltaTime) {
        if (!this.isRunning) return;

        this.gameTime += deltaTime * 1000; // Convert to ms

        // Update all alive players
        const players = this.room.getPlayersArray();
        for (const player of players) {
            if (player.alive) {
                this.updatePlayer(player, deltaTime);
            }
        }

        // Update pipes
        this.updatePipes(deltaTime);

        // Spawn new pipes
        this.spawnPipes();

        // Check collisions
        this.checkCollisions();

        // Check if game is over (all players dead)
        const aliveCount = this.room.getAliveCount();
        if (aliveCount === 0) {
            this.isRunning = false;
            this.room.state = 'ended';
        }
    }

    /**
     * Update a single player's physics
     * @param {object} player - Player object
     * @param {number} deltaTime - Delta time in seconds
     */
    updatePlayer(player, deltaTime) {
        // Apply gravity
        player.velocityY += GAME_CONFIG.GRAVITY * deltaTime;
        
        // Update position
        player.y += player.velocityY * deltaTime;

        // Check bounds
        if (player.y < 0) {
            player.y = 0;
            player.velocityY = 0;
        }

        // Check ground collision
        if (player.y >= this.groundY - GAME_CONFIG.BIRD_HEIGHT / 2) {
            player.y = this.groundY - GAME_CONFIG.BIRD_HEIGHT / 2;
            this.killPlayer(player);
        }
    }

    /**
     * Spawn pipes at intervals
     */
    spawnPipes() {
        if (this.gameTime - this.lastPipeSpawn >= GAME_CONFIG.PIPE_SPAWN_INTERVAL) {
            this.lastPipeSpawn = this.gameTime;

            // Random gap position
            const minGapY = GAME_CONFIG.MIN_PIPE_HEIGHT + GAME_CONFIG.PIPE_GAP / 2;
            const maxGapY = this.groundY - GAME_CONFIG.MIN_PIPE_HEIGHT - GAME_CONFIG.PIPE_GAP / 2;
            const gapCenterY = minGapY + Math.random() * (maxGapY - minGapY);

            // Create pipe pair
            const pipeId = this.pipeIdCounter++;
            this.pipes.push({
                id: pipeId,
                x: GAME_CONFIG.GAME_WIDTH + GAME_CONFIG.PIPE_WIDTH / 2,
                gapY: gapCenterY,
                scored: false
            });
        }
    }

    /**
     * Update pipe positions
     * @param {number} deltaTime - Delta time in seconds
     */
    updatePipes(deltaTime) {
        const moveAmount = GAME_CONFIG.PIPE_SPEED * deltaTime;

        for (let i = this.pipes.length - 1; i >= 0; i--) {
            const pipe = this.pipes[i];
            pipe.x -= moveAmount;

            // Remove off-screen pipes
            if (pipe.x < -GAME_CONFIG.PIPE_WIDTH) {
                this.pipes.splice(i, 1);
            }
        }
    }

    /**
     * Check all collisions
     */
    checkCollisions() {
        const players = this.room.getPlayersArray();

        for (const player of players) {
            if (!player.alive) continue;

            // Bird hitbox (smaller than visual)
            const birdLeft = player.x - GAME_CONFIG.BIRD_HITBOX_WIDTH / 2;
            const birdRight = player.x + GAME_CONFIG.BIRD_HITBOX_WIDTH / 2;
            const birdTop = player.y - GAME_CONFIG.BIRD_HITBOX_HEIGHT / 2;
            const birdBottom = player.y + GAME_CONFIG.BIRD_HITBOX_HEIGHT / 2;

            for (const pipe of this.pipes) {
                // Pipe boundaries
                const pipeLeft = pipe.x - GAME_CONFIG.PIPE_WIDTH / 2;
                const pipeRight = pipe.x + GAME_CONFIG.PIPE_WIDTH / 2;
                const gapTop = pipe.gapY - GAME_CONFIG.PIPE_GAP / 2;
                const gapBottom = pipe.gapY + GAME_CONFIG.PIPE_GAP / 2;

                // Check if bird is horizontally aligned with pipe
                if (birdRight > pipeLeft && birdLeft < pipeRight) {
                    // Check collision with top or bottom pipe
                    if (birdTop < gapTop || birdBottom > gapBottom) {
                        this.killPlayer(player);
                        break;
                    }
                }

                // Check if bird passed the pipe (for scoring)
                if (!player.passedPipes.has(pipe.id) && birdLeft > pipeRight) {
                    player.passedPipes.add(pipe.id);
                    player.score++;
                }
            }
        }
    }

    /**
     * Kill a player
     * @param {object} player - Player object
     */
    killPlayer(player) {
        if (!player.alive) return;
        
        player.alive = false;
        console.log(`💀 ${player.name} died with score ${player.score}`);
    }

    /**
     * Get current game state for broadcasting
     * @returns {object} Serialized game state
     */
    getState() {
        const players = this.room.getPlayersArray().map(p => ({
            id: p.id,
            name: p.name,
            color: p.color,
            x: p.x,
            y: p.y,
            velocityY: p.velocityY,
            score: p.score,
            alive: p.alive
        }));

        return {
            gameTime: this.gameTime,
            isRunning: this.isRunning,
            players,
            pipes: this.pipes.map(p => ({
                id: p.id,
                x: p.x,
                gapY: p.gapY
            }))
        };
    }

    /**
     * Get final rankings
     * @returns {Array} Players sorted by score (descending)
     */
    getRankings() {
        return this.room.getPlayersArray()
            .sort((a, b) => b.score - a.score)
            .map((p, index) => ({
                rank: index + 1,
                id: p.id,
                name: p.name,
                color: p.color,
                score: p.score
            }));
    }
}

module.exports = { GameState, GAME_CONFIG };
