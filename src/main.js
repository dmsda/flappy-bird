/**
 * =============================================
 * FLAPPY BIRD - PHASER.JS 3
 * Main Game Configuration
 * =============================================
 * 
 * Entry point for the Phaser game.
 * Configures game settings, physics, and scene management.
 */

// Game configuration object
const config = {
    // Renderer type: AUTO will use WebGL if available, fallback to Canvas
    type: Phaser.AUTO,
    
    // Game dimensions
    width: 400,
    height: 600,
    
    // Parent container
    parent: 'game-container',
    
    // Background color (sky blue)
    backgroundColor: '#70C5CE',
    
    // Physics configuration
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }, // Gravity handled per-object for more control
            debug: false       // Set to true to see collision boxes
        }
    },
    
    // Scene list (order matters - first scene starts automatically)
    scene: [PreloadScene, MenuScene, GameScene, GameOverScene],
    
    // Scale manager for responsive design
    scale: {
        mode: Phaser.Scale.FIT,           // Scale to fit parent
        autoCenter: Phaser.Scale.CENTER_BOTH, // Center in parent
        min: {
            width: 300,
            height: 450
        },
        max: {
            width: 600,
            height: 900
        }
    },
    
    // Render settings
    render: {
        pixelArt: false,        // Smooth scaling
        antialias: true,
        roundPixels: true
    },
    
    // Input settings
    input: {
        activePointers: 1       // Single touch support
    }
};

// Game constants - shared across scenes
const GAME_CONFIG = {
    // Physics
    GRAVITY: 1200,
    JUMP_VELOCITY: -400,
    
    // Bird
    BIRD_START_X: 100,
    BIRD_START_Y: 300,
    
    // Pipes
    PIPE_SPEED: 200,
    PIPE_SPAWN_INTERVAL: 1500,  // ms
    PIPE_GAP: 150,
    PIPE_WIDTH: 60,
    MIN_PIPE_HEIGHT: 80,
    MAX_PIPE_HEIGHT: 350,
    
    // Ground
    GROUND_HEIGHT: 80,
    GROUND_SPEED: 200,
    
    // LocalStorage key
    HIGH_SCORE_KEY: 'flappyBirdPhaserHighScore'
};

// Create the game instance
const game = new Phaser.Game(config);

console.log('🐦 Flappy Bird (Phaser.js 3) initialized!');
