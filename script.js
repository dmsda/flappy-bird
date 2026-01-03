/**
 * =============================================
 * FLAPPY BIRD - MAIN GAME SCRIPT
 * =============================================
 * 
 * A classic Flappy Bird clone built with vanilla JavaScript
 * and HTML5 Canvas. Features proper physics, collision detection,
 * scoring system, and responsive controls.
 * 
 * Architecture:
 * - Game state machine (START, PLAYING, GAME_OVER)
 * - Object-based entities (bird, pipes)
 * - requestAnimationFrame game loop
 * - localStorage for high score persistence
 */

// =============================================
// CANVAS SETUP
// =============================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game dimensions (4:3 aspect ratio, optimized for mobile)
const GAME_WIDTH = 400;
const GAME_HEIGHT = 600;

// Set canvas size
canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

// =============================================
// GAME CONSTANTS
// =============================================

// Physics constants
const GRAVITY = 0.5;           // Downward acceleration per frame
const JUMP_VELOCITY = -9;      // Upward velocity when jumping
const MAX_FALL_SPEED = 12;     // Terminal velocity (prevents excessive speed)

// Bird constants
const BIRD_WIDTH = 40;
const BIRD_HEIGHT = 30;
const BIRD_X = 80;             // Fixed X position (bird doesn't move horizontally)

// Pipe constants
const PIPE_WIDTH = 60;
const PIPE_GAP = 160;          // Vertical gap between top and bottom pipes
const PIPE_SPEED = 3;          // Horizontal movement speed
const PIPE_SPAWN_INTERVAL = 90; // Frames between pipe spawns (~1.5s at 60fps)
const MIN_PIPE_HEIGHT = 80;    // Minimum height for top pipe
const MAX_PIPE_HEIGHT = 350;   // Maximum height for top pipe

// Ground constants
const GROUND_HEIGHT = 80;
const GROUND_SPEED = PIPE_SPEED; // Same speed as pipes for consistent movement

// Colors (vibrant and contrasting)
const COLORS = {
    sky: '#70C5CE',
    bird: '#F7DC6F',
    birdOutline: '#D68910',
    birdWing: '#F39C12',
    birdEye: '#2C3E50',
    birdBeak: '#E74C3C',
    pipeBody: '#27AE60',
    pipeHighlight: '#2ECC71',
    pipeShadow: '#1E8449',
    pipeCap: '#229954',
    ground: '#DEB887',
    groundDark: '#C19A6B',
    groundGrass: '#228B22',
    textPrimary: '#FFFFFF',
    textShadow: '#000000',
    overlay: 'rgba(0, 0, 0, 0.5)'
};

// =============================================
// GAME STATE
// =============================================

/**
 * Game states enum
 * START: Waiting for player to begin
 * PLAYING: Active gameplay
 * GAME_OVER: Player has lost, waiting for restart
 */
const GameState = {
    START: 'START',
    PLAYING: 'PLAYING',
    GAME_OVER: 'GAME_OVER'
};

// Current game state
let gameState = GameState.START;

// =============================================
// GAME ENTITIES
// =============================================

/**
 * Bird object - the player character
 * Contains position, velocity, and rendering properties
 */
let bird = {
    x: BIRD_X,
    y: GAME_HEIGHT / 2,
    width: BIRD_WIDTH,
    height: BIRD_HEIGHT,
    velocity: 0,
    rotation: 0,           // Visual rotation based on velocity
    wingPhase: 0           // For wing animation
};

/**
 * Array of pipe obstacles
 * Each pipe has: x, y (top of gap), passed (for scoring)
 */
let pipes = [];

/**
 * Ground scroll offset for animation
 */
let groundOffset = 0;

/**
 * Frame counter for pipe spawning
 */
let frameCount = 0;

/**
 * Score tracking
 */
let score = 0;
let highScore = loadHighScore();

// =============================================
// UTILITY FUNCTIONS
// =============================================

/**
 * Load high score from localStorage
 * @returns {number} The saved high score or 0 if none exists
 */
function loadHighScore() {
    const saved = localStorage.getItem('flappyBirdHighScore');
    return saved ? parseInt(saved, 10) : 0;
}

/**
 * Save high score to localStorage
 * @param {number} score - The score to save
 */
function saveHighScore(score) {
    localStorage.setItem('flappyBirdHighScore', score.toString());
}

/**
 * Generate a random pipe height
 * @returns {number} Random height for the top pipe
 */
function randomPipeHeight() {
    return Math.floor(
        Math.random() * (MAX_PIPE_HEIGHT - MIN_PIPE_HEIGHT) + MIN_PIPE_HEIGHT
    );
}

// =============================================
// GAME CONTROL FUNCTIONS
// =============================================

/**
 * Reset the game to initial state
 * Called at start and after game over
 */
function resetGame() {
    // Reset bird position and physics
    bird.x = BIRD_X;
    bird.y = GAME_HEIGHT / 2;
    bird.velocity = 0;
    bird.rotation = 0;
    bird.wingPhase = 0;
    
    // Clear all pipes
    pipes = [];
    
    // Reset counters
    frameCount = 0;
    score = 0;
    groundOffset = 0;
}

/**
 * Start the game (transition from START to PLAYING)
 */
function startGame() {
    if (gameState === GameState.START) {
        gameState = GameState.PLAYING;
        jump(); // Initial jump when starting
    }
}

/**
 * Handle game over
 */
function gameOver() {
    gameState = GameState.GAME_OVER;
    
    // Update high score if current score is higher
    if (score > highScore) {
        highScore = score;
        saveHighScore(highScore);
    }
}

/**
 * Restart the game after game over
 */
function restartGame() {
    if (gameState === GameState.GAME_OVER) {
        resetGame();
        gameState = GameState.START;
    }
}

/**
 * Make the bird jump
 * Sets upward velocity regardless of current velocity
 */
function jump() {
    if (gameState === GameState.PLAYING) {
        bird.velocity = JUMP_VELOCITY;
    }
}

// =============================================
// PIPE MANAGEMENT
// =============================================

/**
 * Spawn a new pipe obstacle
 * Creates a pipe object with random gap position
 */
function spawnPipe() {
    const topHeight = randomPipeHeight();
    
    pipes.push({
        x: GAME_WIDTH,           // Start at right edge
        y: topHeight,            // Height of top pipe (bottom of top pipe)
        passed: false            // For scoring - has bird passed this pipe?
    });
}

/**
 * Update all pipes (movement and cleanup)
 */
function updatePipes() {
    // Move pipes to the left
    for (let i = pipes.length - 1; i >= 0; i--) {
        pipes[i].x -= PIPE_SPEED;
        
        // Check if bird has passed this pipe (for scoring)
        if (!pipes[i].passed && pipes[i].x + PIPE_WIDTH < bird.x) {
            pipes[i].passed = true;
            score++;
        }
        
        // Remove pipes that have gone off screen
        if (pipes[i].x + PIPE_WIDTH < 0) {
            pipes.splice(i, 1);
        }
    }
}

// =============================================
// COLLISION DETECTION
// =============================================

/**
 * Check for collisions between bird and obstacles
 * Uses AABB (Axis-Aligned Bounding Box) collision detection
 * @returns {boolean} True if collision detected
 */
function checkCollision() {
    // Bird bounding box (slightly smaller than visual for fair gameplay)
    const birdLeft = bird.x + 5;
    const birdRight = bird.x + bird.width - 5;
    const birdTop = bird.y + 5;
    const birdBottom = bird.y + bird.height - 5;
    
    // Check ground collision
    const groundY = GAME_HEIGHT - GROUND_HEIGHT;
    if (birdBottom >= groundY) {
        bird.y = groundY - bird.height + 5; // Snap to ground
        return true;
    }
    
    // Check ceiling collision
    if (birdTop <= 0) {
        bird.y = -5; // Snap to ceiling
        return true;
    }
    
    // Check pipe collisions
    for (const pipe of pipes) {
        const pipeLeft = pipe.x;
        const pipeRight = pipe.x + PIPE_WIDTH;
        
        // Top pipe bounds
        const topPipeBottom = pipe.y;
        
        // Bottom pipe bounds
        const bottomPipeTop = pipe.y + PIPE_GAP;
        
        // Check horizontal overlap first (optimization)
        if (birdRight > pipeLeft && birdLeft < pipeRight) {
            // Check top pipe collision
            if (birdTop < topPipeBottom) {
                return true;
            }
            // Check bottom pipe collision
            if (birdBottom > bottomPipeTop) {
                return true;
            }
        }
    }
    
    return false;
}

// =============================================
// UPDATE FUNCTIONS
// =============================================

/**
 * Update bird physics (gravity, velocity, rotation)
 */
function updateBird() {
    // Apply gravity
    bird.velocity += GRAVITY;
    
    // Clamp to terminal velocity
    if (bird.velocity > MAX_FALL_SPEED) {
        bird.velocity = MAX_FALL_SPEED;
    }
    
    // Update position
    bird.y += bird.velocity;
    
    // Update rotation based on velocity (visual feedback)
    // Map velocity to rotation: jumping = tilted up, falling = tilted down
    bird.rotation = Math.min(Math.max(bird.velocity * 3, -30), 90);
    
    // Animate wing flap
    bird.wingPhase += 0.3;
}

/**
 * Update ground animation
 */
function updateGround() {
    groundOffset -= GROUND_SPEED;
    
    // Reset offset to prevent infinite value growth
    if (groundOffset <= -40) {
        groundOffset = 0;
    }
}

/**
 * Main update function - called every frame
 * Handles all game logic updates
 */
function update() {
    if (gameState !== GameState.PLAYING) {
        // Still animate ground in START state for visual interest
        if (gameState === GameState.START) {
            updateGround();
            // Gentle floating animation for bird at start
            bird.wingPhase += 0.15;
            bird.y = GAME_HEIGHT / 2 + Math.sin(bird.wingPhase) * 10;
        }
        return;
    }
    
    // Update game entities
    updateBird();
    updatePipes();
    updateGround();
    
    // Spawn new pipes at intervals
    frameCount++;
    if (frameCount >= PIPE_SPAWN_INTERVAL) {
        spawnPipe();
        frameCount = 0;
    }
    
    // Check for collisions
    if (checkCollision()) {
        gameOver();
    }
}

// =============================================
// DRAWING FUNCTIONS
// =============================================

/**
 * Draw the sky background with gradient
 */
function drawBackground() {
    // Create sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    gradient.addColorStop(0, '#87CEEB');    // Light blue at top
    gradient.addColorStop(0.6, '#4EC0E9');  // Bright cyan
    gradient.addColorStop(1, '#70D6FF');    // Soft blue at bottom
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Draw some clouds for visual interest
    drawClouds();
}

/**
 * Draw decorative clouds
 */
function drawClouds() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    
    // Static clouds at various positions
    const clouds = [
        { x: 50, y: 80, scale: 1 },
        { x: 200, y: 120, scale: 0.8 },
        { x: 320, y: 60, scale: 0.6 },
        { x: 100, y: 200, scale: 0.5 }
    ];
    
    for (const cloud of clouds) {
        drawCloud(cloud.x, cloud.y, cloud.scale);
    }
}

/**
 * Draw a single cloud
 */
function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    
    // Cloud made of overlapping circles
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.arc(25, -10, 25, 0, Math.PI * 2);
    ctx.arc(50, 0, 30, 0, Math.PI * 2);
    ctx.arc(25, 10, 20, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

/**
 * Draw the bird character
 */
function drawBird() {
    ctx.save();
    
    // Move to bird center and rotate
    ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
    ctx.rotate((bird.rotation * Math.PI) / 180);
    
    // Draw bird body (oval)
    ctx.fillStyle = COLORS.bird;
    ctx.beginPath();
    ctx.ellipse(0, 0, bird.width / 2, bird.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw outline
    ctx.strokeStyle = COLORS.birdOutline;
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Draw wing (animated)
    const wingOffset = Math.sin(bird.wingPhase) * 5;
    ctx.fillStyle = COLORS.birdWing;
    ctx.beginPath();
    ctx.ellipse(-5, wingOffset, 12, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.birdOutline;
    ctx.stroke();
    
    // Draw eye (white part)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(10, -5, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw pupil
    ctx.fillStyle = COLORS.birdEye;
    ctx.beginPath();
    ctx.arc(12, -5, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw eye highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(13, -7, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw beak
    ctx.fillStyle = COLORS.birdBeak;
    ctx.beginPath();
    ctx.moveTo(bird.width / 2 - 5, 0);
    ctx.lineTo(bird.width / 2 + 10, -3);
    ctx.lineTo(bird.width / 2 + 10, 5);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
}

/**
 * Draw a single pipe
 * @param {Object} pipe - Pipe object with x and y properties
 */
function drawPipe(pipe) {
    const capHeight = 30;
    const capOverhang = 5;
    
    // Top pipe
    // Pipe body
    ctx.fillStyle = COLORS.pipeBody;
    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.y - capHeight);
    
    // Pipe highlight (left edge)
    ctx.fillStyle = COLORS.pipeHighlight;
    ctx.fillRect(pipe.x, 0, 8, pipe.y - capHeight);
    
    // Pipe shadow (right edge)
    ctx.fillStyle = COLORS.pipeShadow;
    ctx.fillRect(pipe.x + PIPE_WIDTH - 8, 0, 8, pipe.y - capHeight);
    
    // Pipe cap
    ctx.fillStyle = COLORS.pipeCap;
    ctx.fillRect(
        pipe.x - capOverhang, 
        pipe.y - capHeight, 
        PIPE_WIDTH + capOverhang * 2, 
        capHeight
    );
    
    // Cap highlight
    ctx.fillStyle = COLORS.pipeHighlight;
    ctx.fillRect(
        pipe.x - capOverhang, 
        pipe.y - capHeight, 
        8, 
        capHeight
    );
    
    // Bottom pipe
    const bottomPipeTop = pipe.y + PIPE_GAP;
    const bottomPipeHeight = GAME_HEIGHT - GROUND_HEIGHT - bottomPipeTop;
    
    // Pipe body
    ctx.fillStyle = COLORS.pipeBody;
    ctx.fillRect(pipe.x, bottomPipeTop + capHeight, PIPE_WIDTH, bottomPipeHeight - capHeight);
    
    // Pipe highlight
    ctx.fillStyle = COLORS.pipeHighlight;
    ctx.fillRect(pipe.x, bottomPipeTop + capHeight, 8, bottomPipeHeight - capHeight);
    
    // Pipe shadow
    ctx.fillStyle = COLORS.pipeShadow;
    ctx.fillRect(pipe.x + PIPE_WIDTH - 8, bottomPipeTop + capHeight, 8, bottomPipeHeight - capHeight);
    
    // Pipe cap
    ctx.fillStyle = COLORS.pipeCap;
    ctx.fillRect(
        pipe.x - capOverhang, 
        bottomPipeTop, 
        PIPE_WIDTH + capOverhang * 2, 
        capHeight
    );
    
    // Cap highlight
    ctx.fillStyle = COLORS.pipeHighlight;
    ctx.fillRect(
        pipe.x - capOverhang, 
        bottomPipeTop, 
        8, 
        capHeight
    );
}

/**
 * Draw all pipes
 */
function drawPipes() {
    for (const pipe of pipes) {
        drawPipe(pipe);
    }
}

/**
 * Draw the ground with scrolling animation
 */
function drawGround() {
    const groundY = GAME_HEIGHT - GROUND_HEIGHT;
    
    // Grass layer on top
    ctx.fillStyle = COLORS.groundGrass;
    ctx.fillRect(0, groundY, GAME_WIDTH, 15);
    
    // Main ground
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, groundY + 15, GAME_WIDTH, GROUND_HEIGHT - 15);
    
    // Ground pattern (scrolling)
    ctx.fillStyle = COLORS.groundDark;
    for (let x = groundOffset; x < GAME_WIDTH + 40; x += 40) {
        // Diagonal stripes
        ctx.beginPath();
        ctx.moveTo(x, groundY + 15);
        ctx.lineTo(x + 20, groundY + GROUND_HEIGHT);
        ctx.lineTo(x + 30, groundY + GROUND_HEIGHT);
        ctx.lineTo(x + 10, groundY + 15);
        ctx.closePath();
        ctx.fill();
    }
    
    // Grass tufts on top
    ctx.fillStyle = '#1E7B1E';
    for (let x = groundOffset; x < GAME_WIDTH + 40; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, groundY + 15);
        ctx.lineTo(x + 5, groundY);
        ctx.lineTo(x + 10, groundY + 15);
        ctx.closePath();
        ctx.fill();
    }
}

/**
 * Draw the current score during gameplay
 */
function drawScore() {
    ctx.save();
    
    // Score text style
    ctx.font = '32px "Press Start 2P", cursive';
    ctx.textAlign = 'center';
    
    // Draw shadow
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText(score.toString(), GAME_WIDTH / 2 + 3, 60 + 3);
    
    // Draw score
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(score.toString(), GAME_WIDTH / 2, 60);
    
    ctx.restore();
}

/**
 * Draw the start screen overlay
 */
function drawStartScreen() {
    // Draw semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    ctx.save();
    ctx.textAlign = 'center';
    
    // Game title
    ctx.font = '28px "Press Start 2P", cursive';
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText('FLAPPY', GAME_WIDTH / 2 + 3, 180 + 3);
    ctx.fillText('BIRD', GAME_WIDTH / 2 + 3, 220 + 3);
    ctx.fillStyle = '#FFD700'; // Gold
    ctx.fillText('FLAPPY', GAME_WIDTH / 2, 180);
    ctx.fillStyle = '#FF6B6B'; // Coral
    ctx.fillText('BIRD', GAME_WIDTH / 2, 220);
    
    // Instructions
    ctx.font = '12px "Press Start 2P", cursive';
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText('Click or Tap', GAME_WIDTH / 2 + 2, 320 + 2);
    ctx.fillText('to Start', GAME_WIDTH / 2 + 2, 345 + 2);
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText('Click or Tap', GAME_WIDTH / 2, 320);
    ctx.fillText('to Start', GAME_WIDTH / 2, 345);
    
    // High score
    if (highScore > 0) {
        ctx.font = '10px "Press Start 2P", cursive';
        ctx.fillStyle = COLORS.textShadow;
        ctx.fillText(`Best: ${highScore}`, GAME_WIDTH / 2 + 2, 400 + 2);
        ctx.fillStyle = '#98D8AA'; // Light green
        ctx.fillText(`Best: ${highScore}`, GAME_WIDTH / 2, 400);
    }
    
    ctx.restore();
}

/**
 * Draw the game over screen
 */
function drawGameOverScreen() {
    // Draw semi-transparent overlay
    ctx.fillStyle = COLORS.overlay;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    ctx.save();
    ctx.textAlign = 'center';
    
    // Game Over text
    ctx.font = '24px "Press Start 2P", cursive';
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText('GAME OVER', GAME_WIDTH / 2 + 3, 180 + 3);
    ctx.fillStyle = '#FF6B6B';
    ctx.fillText('GAME OVER', GAME_WIDTH / 2, 180);
    
    // Score
    ctx.font = '14px "Press Start 2P", cursive';
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText(`Score: ${score}`, GAME_WIDTH / 2 + 2, 250 + 2);
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText(`Score: ${score}`, GAME_WIDTH / 2, 250);
    
    // High score
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText(`Best: ${highScore}`, GAME_WIDTH / 2 + 2, 290 + 2);
    ctx.fillStyle = '#98D8AA';
    ctx.fillText(`Best: ${highScore}`, GAME_WIDTH / 2, 290);
    
    // New high score indicator
    if (score === highScore && score > 0) {
        ctx.font = '10px "Press Start 2P", cursive';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('NEW RECORD!', GAME_WIDTH / 2, 330);
    }
    
    // Restart instruction
    ctx.font = '10px "Press Start 2P", cursive';
    ctx.fillStyle = COLORS.textShadow;
    ctx.fillText('Click to Restart', GAME_WIDTH / 2 + 2, 400 + 2);
    ctx.fillStyle = COLORS.textPrimary;
    ctx.fillText('Click to Restart', GAME_WIDTH / 2, 400);
    
    ctx.restore();
}

/**
 * Main draw function - called every frame
 * Renders all game elements
 */
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    
    // Draw game elements in order (back to front)
    drawBackground();
    drawPipes();
    drawGround();
    drawBird();
    
    // Draw UI based on game state
    switch (gameState) {
        case GameState.START:
            drawStartScreen();
            break;
        case GameState.PLAYING:
            drawScore();
            break;
        case GameState.GAME_OVER:
            drawScore();
            drawGameOverScreen();
            break;
    }
}

// =============================================
// GAME LOOP
// =============================================

/**
 * Main game loop using requestAnimationFrame
 * Updates game state and renders every frame
 */
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// =============================================
// INPUT HANDLING
// =============================================

/**
 * Handle user input (unified for all input methods)
 * @param {Event} event - The input event
 */
function handleInput(event) {
    // Prevent default browser behavior
    event.preventDefault();
    
    switch (gameState) {
        case GameState.START:
            startGame();
            break;
        case GameState.PLAYING:
            jump();
            break;
        case GameState.GAME_OVER:
            restartGame();
            break;
    }
}

// Mouse click handler
canvas.addEventListener('click', handleInput);

// Keyboard handler (spacebar and arrow up)
document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
        handleInput(event);
    }
});

// Touch handler for mobile devices
canvas.addEventListener('touchstart', handleInput, { passive: false });

// Prevent double-tap zoom on mobile
canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
}, { passive: false });

// =============================================
// GAME INITIALIZATION
// =============================================

/**
 * Initialize and start the game
 */
function init() {
    // Reset game to initial state
    resetGame();
    
    // Start the game loop
    gameLoop();
    
    console.log('🐦 Flappy Bird initialized! Click or tap to start.');
}

// Start the game when the script loads
init();
