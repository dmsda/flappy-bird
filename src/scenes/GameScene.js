/**
 * =============================================
 * GameScene
 * =============================================
 * 
 * Main gameplay scene with physics, pipes, and scoring.
 * Handles all game logic during active play.
 */

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }
    
    /**
     * Initialize scene variables
     */
    init() {
        this.score = 0;
        this.isGameOver = false;
    }
    
    /**
     * Create - Setup all game objects
     */
    create() {
        const { width, height } = this.cameras.main;
        
        // Add background
        this.add.image(width / 2, (height - GAME_CONFIG.GROUND_HEIGHT) / 2, 'background');
        
        // Create pipe groups
        this.pipes = this.physics.add.group();
        this.scoreZones = this.physics.add.group();
        
        // Create bird with physics
        this.createBird();
        
        // Create ground
        this.createGround();
        
        // Setup collisions
        this.setupCollisions();
        
        // Setup input
        this.setupInput();
        
        // Create score display
        this.createScoreDisplay();
        
        // Start pipe spawning
        this.pipeTimer = this.time.addEvent({
            delay: GAME_CONFIG.PIPE_SPAWN_INTERVAL,
            callback: this.spawnPipe,
            callbackScope: this,
            loop: true
        });
        
        // Initial jump to start
        this.jump();
    }
    
    /**
     * Update - Game loop
     */
    update() {
        if (this.isGameOver) return;
        
        // Scroll ground
        this.ground.tilePositionX += GAME_CONFIG.GROUND_SPEED / 60;
        
        // Update bird rotation based on velocity
        this.updateBirdRotation();
        
        // Check if bird goes off screen (top)
        if (this.bird.y < -this.bird.height) {
            this.gameOver();
        }
        
        // Clean up off-screen pipes
        this.cleanupPipes();
    }
    
    /**
     * Create the bird sprite with physics
     */
    createBird() {
        this.bird = this.physics.add.sprite(
            GAME_CONFIG.BIRD_START_X,
            GAME_CONFIG.BIRD_START_Y,
            'bird'
        );
        
        // Set physics body
        this.bird.setCollideWorldBounds(false);
        this.bird.body.setGravityY(GAME_CONFIG.GRAVITY);
        
        // Smaller hitbox for fair gameplay
        this.bird.body.setSize(30, 22);
        this.bird.body.setOffset(5, 4);
    }
    
    /**
     * Create the ground with physics
     */
    createGround() {
        const { width, height } = this.cameras.main;
        
        // Visual ground (TileSprite for scrolling)
        this.ground = this.add.tileSprite(
            width / 2,
            height - GAME_CONFIG.GROUND_HEIGHT / 2,
            width,
            GAME_CONFIG.GROUND_HEIGHT,
            'ground'
        );
        
        // Physics body for ground collision
        this.groundCollider = this.physics.add.staticImage(
            width / 2,
            height - GAME_CONFIG.GROUND_HEIGHT / 2,
            null
        );
        this.groundCollider.setDisplaySize(width, GAME_CONFIG.GROUND_HEIGHT);
        this.groundCollider.setVisible(false);
        this.groundCollider.refreshBody();
    }
    
    /**
     * Setup collision detection
     */
    setupCollisions() {
        // Bird vs Ground
        this.physics.add.collider(
            this.bird,
            this.groundCollider,
            this.gameOver,
            null,
            this
        );
        
        // Bird vs Pipes
        this.physics.add.collider(
            this.bird,
            this.pipes,
            this.gameOver,
            null,
            this
        );
        
        // Bird vs Score Zones (invisible triggers)
        this.physics.add.overlap(
            this.bird,
            this.scoreZones,
            this.incrementScore,
            null,
            this
        );
    }
    
    /**
     * Setup input handlers
     */
    setupInput() {
        // Pointer (mouse/touch)
        this.input.on('pointerdown', this.jump, this);
        
        // Keyboard
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.upKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
        
        this.spaceKey.on('down', this.jump, this);
        this.upKey.on('down', this.jump, this);
    }
    
    /**
     * Create score display
     */
    createScoreDisplay() {
        const { width } = this.cameras.main;
        
        this.scoreText = this.add.text(width / 2, 50, '0', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '48px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(100);
    }
    
    /**
     * Make the bird jump
     */
    jump() {
        if (this.isGameOver) return;
        
        this.bird.body.setVelocityY(GAME_CONFIG.JUMP_VELOCITY);
    }
    
    /**
     * Update bird rotation based on velocity
     */
    updateBirdRotation() {
        // Map velocity to rotation angle
        const velocity = this.bird.body.velocity.y;
        const targetAngle = Phaser.Math.Clamp(velocity * 0.1, -30, 90);
        
        // Smooth rotation
        this.bird.angle = Phaser.Math.Linear(this.bird.angle, targetAngle, 0.1);
    }
    
    /**
     * Spawn a new pipe pair
     */
    spawnPipe() {
        if (this.isGameOver) return;
        
        const { width, height } = this.cameras.main;
        const groundY = height - GAME_CONFIG.GROUND_HEIGHT;
        
        // Random gap position
        const minGapY = GAME_CONFIG.MIN_PIPE_HEIGHT + GAME_CONFIG.PIPE_GAP / 2;
        const maxGapY = groundY - GAME_CONFIG.MIN_PIPE_HEIGHT - GAME_CONFIG.PIPE_GAP / 2;
        const gapCenterY = Phaser.Math.Between(minGapY, maxGapY);
        
        const pipeX = width + GAME_CONFIG.PIPE_WIDTH / 2;
        
        // Top pipe
        this.createPipe(pipeX, gapCenterY - GAME_CONFIG.PIPE_GAP / 2, true);
        
        // Bottom pipe
        this.createPipe(pipeX, gapCenterY + GAME_CONFIG.PIPE_GAP / 2, false);
        
        // Score zone (invisible trigger between pipes)
        this.createScoreZone(pipeX, gapCenterY);
    }
    
    /**
     * Create a single pipe (top or bottom)
     */
    createPipe(x, gapEdgeY, isTop) {
        const { height } = this.cameras.main;
        const groundY = height - GAME_CONFIG.GROUND_HEIGHT;
        
        // Calculate pipe height
        let pipeHeight, pipeY;
        
        if (isTop) {
            pipeHeight = gapEdgeY - 30; // Minus cap height
            pipeY = pipeHeight / 2;
        } else {
            pipeHeight = groundY - gapEdgeY - 30;
            pipeY = gapEdgeY + 30 + pipeHeight / 2;
        }
        
        // Create pipe body
        const pipeBody = this.physics.add.image(x, pipeY, 'pipe-body');
        pipeBody.setDisplaySize(GAME_CONFIG.PIPE_WIDTH, pipeHeight);
        pipeBody.body.setVelocityX(-GAME_CONFIG.PIPE_SPEED);
        pipeBody.body.setAllowGravity(false);
        pipeBody.body.setImmovable(true);
        this.pipes.add(pipeBody);
        
        // Create pipe cap
        const capY = isTop ? gapEdgeY - 15 : gapEdgeY + 15;
        const pipeCap = this.physics.add.image(x, capY, 'pipe-cap');
        pipeCap.setDisplaySize(GAME_CONFIG.PIPE_WIDTH + 10, 30);
        pipeCap.body.setVelocityX(-GAME_CONFIG.PIPE_SPEED);
        pipeCap.body.setAllowGravity(false);
        pipeCap.body.setImmovable(true);
        if (!isTop) pipeCap.setFlipY(true);
        this.pipes.add(pipeCap);
    }
    
    /**
     * Create invisible score zone between pipes
     */
    createScoreZone(x, y) {
        const zone = this.physics.add.image(x + GAME_CONFIG.PIPE_WIDTH, y, null);
        zone.setDisplaySize(10, GAME_CONFIG.PIPE_GAP);
        zone.setVisible(false);
        zone.body.setVelocityX(-GAME_CONFIG.PIPE_SPEED);
        zone.body.setAllowGravity(false);
        zone.body.setImmovable(true);
        zone.scored = false; // Flag to prevent double scoring
        this.scoreZones.add(zone);
    }
    
    /**
     * Increment score when passing through zone
     */
    incrementScore(bird, zone) {
        if (zone.scored || this.isGameOver) return;
        
        zone.scored = true;
        this.score++;
        this.scoreText.setText(this.score.toString());
    }
    
    /**
     * Clean up off-screen pipes
     */
    cleanupPipes() {
        // Remove pipes that have gone off screen
        this.pipes.getChildren().forEach(pipe => {
            if (pipe.x < -GAME_CONFIG.PIPE_WIDTH) {
                pipe.destroy();
            }
        });
        
        // Remove score zones
        this.scoreZones.getChildren().forEach(zone => {
            if (zone.x < -GAME_CONFIG.PIPE_WIDTH) {
                zone.destroy();
            }
        });
    }
    
    /**
     * Handle game over
     */
    gameOver() {
        if (this.isGameOver) return;
        
        this.isGameOver = true;
        
        // Stop pipe spawning
        this.pipeTimer.destroy();
        
        // Stop all movement
        this.physics.pause();
        
        // Flash effect
        this.cameras.main.flash(200, 255, 255, 255);
        
        // Delay before game over scene
        this.time.delayedCall(500, () => {
            this.scene.start('GameOverScene', { score: this.score });
        });
    }
}
