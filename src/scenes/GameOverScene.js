/**
 * =============================================
 * GameOverScene
 * =============================================
 * 
 * Displays final score and handles restart.
 * Updates high score in localStorage.
 */

class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }
    
    /**
     * Initialize with score from GameScene
     */
    init(data) {
        this.finalScore = data.score || 0;
    }
    
    /**
     * Create - Setup game over screen
     */
    create() {
        const { width, height } = this.cameras.main;
        
        // Get and update high score
        const highScore = this.getHighScore();
        const isNewRecord = this.finalScore > highScore;
        
        if (isNewRecord) {
            this.saveHighScore(this.finalScore);
        }
        
        const currentHighScore = isNewRecord ? this.finalScore : highScore;
        
        // Semi-transparent overlay
        this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
        
        // Game Over text
        this.add.text(width / 2, 150, 'GAME OVER', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '36px',
            color: '#FF6B6B',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        
        // Score panel background
        this.add.rectangle(width / 2, height / 2 - 30, 250, 150, 0xDEB887, 1)
            .setStrokeStyle(4, 0x8B7355);
        
        // Score label
        this.add.text(width / 2, height / 2 - 80, 'Score', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '20px',
            color: '#8B7355'
        }).setOrigin(0.5);
        
        // Score value
        this.add.text(width / 2, height / 2 - 45, this.finalScore.toString(), {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '40px',
            color: '#2C3E50'
        }).setOrigin(0.5);
        
        // Best label
        this.add.text(width / 2, height / 2, 'Best', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '20px',
            color: '#8B7355'
        }).setOrigin(0.5);
        
        // Best value
        this.add.text(width / 2, height / 2 + 35, currentHighScore.toString(), {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '40px',
            color: '#27AE60'
        }).setOrigin(0.5);
        
        // New record indicator
        if (isNewRecord && this.finalScore > 0) {
            const newRecordText = this.add.text(width / 2, height / 2 - 120, '🏆 NEW RECORD!', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '18px',
                color: '#FFD700',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            
            // Pulse animation
            this.tweens.add({
                targets: newRecordText,
                scale: 1.2,
                duration: 300,
                yoyo: true,
                repeat: -1
            });
        }
        
        // Restart instruction
        const restartText = this.add.text(width / 2, height / 2 + 120, 'Tap to Restart', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '22px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        // Blinking animation
        this.tweens.add({
            targets: restartText,
            alpha: 0.3,
            duration: 500,
            yoyo: true,
            repeat: -1
        });
        
        // Menu button
        this.createMenuButton(width / 2, height / 2 + 180);
        
        // Setup input (with delay to prevent accidental tap)
        this.time.delayedCall(300, () => {
            this.setupInput();
        });
    }
    
    /**
     * Create menu button
     */
    createMenuButton(x, y) {
        const button = this.add.rectangle(x, y, 120, 40, 0x4A90D9, 1)
            .setStrokeStyle(2, 0x357ABD)
            .setInteractive({ useHandCursor: true });
        
        this.add.text(x, y, 'Menu', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '18px',
            color: '#FFFFFF'
        }).setOrigin(0.5);
        
        button.on('pointerover', () => button.setFillStyle(0x5AA0E9));
        button.on('pointerout', () => button.setFillStyle(0x4A90D9));
        button.on('pointerdown', () => this.goToMenu());
    }
    
    /**
     * Setup input handlers
     */
    setupInput() {
        // Pointer (mouse/touch) - restart game
        this.input.on('pointerdown', this.restartGame, this);
        
        // Keyboard
        this.input.keyboard.on('keydown-SPACE', this.restartGame, this);
        this.input.keyboard.on('keydown-UP', this.restartGame, this);
        this.input.keyboard.on('keydown-ESC', this.goToMenu, this);
    }
    
    /**
     * Restart the game
     */
    restartGame() {
        this.scene.start('GameScene');
    }
    
    /**
     * Go back to menu
     */
    goToMenu() {
        this.scene.start('MenuScene');
    }
    
    /**
     * Get high score from localStorage
     */
    getHighScore() {
        const saved = localStorage.getItem(GAME_CONFIG.HIGH_SCORE_KEY);
        return saved ? parseInt(saved, 10) : 0;
    }
    
    /**
     * Save high score to localStorage
     */
    saveHighScore(score) {
        localStorage.setItem(GAME_CONFIG.HIGH_SCORE_KEY, score.toString());
    }
}
