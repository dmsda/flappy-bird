/**
 * =============================================
 * MenuScene
 * =============================================
 * 
 * Main menu screen with title and start instruction.
 * Displays high score if available.
 */

class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }
    
    /**
     * Create - Setup menu elements
     */
    create() {
        const { width, height } = this.cameras.main;
        
        // Add background
        this.add.image(width / 2, (height - GAME_CONFIG.GROUND_HEIGHT) / 2, 'background');
        
        // Add scrolling ground
        this.ground = this.add.tileSprite(
            width / 2,
            height - GAME_CONFIG.GROUND_HEIGHT / 2,
            width,
            GAME_CONFIG.GROUND_HEIGHT,
            'ground'
        );
        
        // Add floating bird
        this.bird = this.add.image(width / 2, height / 2 - 50, 'bird');
        this.birdTween = this.tweens.add({
            targets: this.bird,
            y: this.bird.y + 20,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Title text - FLAPPY
        this.add.text(width / 2, 140, 'FLAPPY', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '48px',
            color: '#FFD700',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        
        // Title text - BIRD
        this.add.text(width / 2, 195, 'BIRD', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '48px',
            color: '#FF6B6B',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        
        // Instruction text
        this.instructionText = this.add.text(width / 2, height / 2 + 80, 'Tap to Start', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '24px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        // Blinking animation for instruction
        this.tweens.add({
            targets: this.instructionText,
            alpha: 0.3,
            duration: 500,
            yoyo: true,
            repeat: -1
        });
        
        // High score display
        const highScore = this.getHighScore();
        if (highScore > 0) {
            this.add.text(width / 2, height / 2 + 140, `Best: ${highScore}`, {
                fontFamily: 'Arial, sans-serif',
                fontSize: '20px',
                color: '#98D8AA',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
        }
        
        // Input handlers
        this.setupInput();
    }
    
    /**
     * Update - Scroll ground
     */
    update() {
        // Scroll ground
        this.ground.tilePositionX += GAME_CONFIG.GROUND_SPEED / 60;
    }
    
    /**
     * Setup input handlers
     */
    setupInput() {
        // Pointer (mouse/touch)
        this.input.on('pointerdown', this.startGame, this);
        
        // Keyboard
        this.input.keyboard.on('keydown-SPACE', this.startGame, this);
        this.input.keyboard.on('keydown-UP', this.startGame, this);
    }
    
    /**
     * Start the game
     */
    startGame() {
        this.scene.start('GameScene');
    }
    
    /**
     * Get high score from localStorage
     */
    getHighScore() {
        const saved = localStorage.getItem(GAME_CONFIG.HIGH_SCORE_KEY);
        return saved ? parseInt(saved, 10) : 0;
    }
}
