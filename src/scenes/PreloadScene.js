/**
 * =============================================
 * PreloadScene
 * =============================================
 * 
 * Handles loading of all game assets.
 * Generates sprites programmatically using Phaser Graphics.
 */

class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }
    
    /**
     * Preload - Generate all game assets
     */
    preload() {
        // Show loading text
        const loadingText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY,
            'Loading...',
            {
                fontFamily: 'Arial, sans-serif',
                fontSize: '24px',
                color: '#ffffff'
            }
        ).setOrigin(0.5);
        
        // Generate assets programmatically
        this.generateBirdSprite();
        this.generatePipeSprite();
        this.generateGroundSprite();
        this.generateBackgroundSprite();
    }
    
    /**
     * Create - Transition to MenuScene
     */
    create() {
        this.scene.start('MenuScene');
    }
    
    /**
     * Generate bird sprite using graphics
     */
    generateBirdSprite() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 40;
        const height = 30;
        
        // Bird body (yellow oval)
        graphics.fillStyle(0xF7DC6F, 1);
        graphics.fillEllipse(width / 2, height / 2, width, height);
        
        // Body outline
        graphics.lineStyle(2, 0xD68910, 1);
        graphics.strokeEllipse(width / 2, height / 2, width, height);
        
        // Wing (orange)
        graphics.fillStyle(0xF39C12, 1);
        graphics.fillEllipse(width / 2 - 5, height / 2, 14, 10);
        graphics.lineStyle(1, 0xD68910, 1);
        graphics.strokeEllipse(width / 2 - 5, height / 2, 14, 10);
        
        // Eye (white)
        graphics.fillStyle(0xFFFFFF, 1);
        graphics.fillCircle(width / 2 + 8, height / 2 - 5, 7);
        
        // Pupil (black)
        graphics.fillStyle(0x2C3E50, 1);
        graphics.fillCircle(width / 2 + 10, height / 2 - 5, 4);
        
        // Eye highlight
        graphics.fillStyle(0xFFFFFF, 1);
        graphics.fillCircle(width / 2 + 11, height / 2 - 7, 2);
        
        // Beak (red triangle)
        graphics.fillStyle(0xE74C3C, 1);
        graphics.fillTriangle(
            width / 2 + 15, height / 2 - 2,
            width + 5, height / 2,
            width / 2 + 15, height / 2 + 4
        );
        
        // Generate texture from graphics
        graphics.generateTexture('bird', width + 10, height);
        graphics.destroy();
    }
    
    /**
     * Generate pipe sprite (single segment)
     */
    generatePipeSprite() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = GAME_CONFIG.PIPE_WIDTH;
        const height = 400; // Tall enough for any pipe
        
        // Pipe body (green)
        graphics.fillStyle(0x27AE60, 1);
        graphics.fillRect(0, 0, width, height);
        
        // Highlight (left edge)
        graphics.fillStyle(0x2ECC71, 1);
        graphics.fillRect(0, 0, 8, height);
        
        // Shadow (right edge)
        graphics.fillStyle(0x1E8449, 1);
        graphics.fillRect(width - 8, 0, 8, height);
        
        graphics.generateTexture('pipe-body', width, height);
        graphics.destroy();
        
        // Generate pipe cap
        this.generatePipeCapSprite();
    }
    
    /**
     * Generate pipe cap sprite
     */
    generatePipeCapSprite() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = GAME_CONFIG.PIPE_WIDTH + 10;
        const height = 30;
        
        // Cap (darker green)
        graphics.fillStyle(0x229954, 1);
        graphics.fillRect(0, 0, width, height);
        
        // Highlight
        graphics.fillStyle(0x2ECC71, 1);
        graphics.fillRect(0, 0, 8, height);
        
        // Shadow
        graphics.fillStyle(0x1E8449, 1);
        graphics.fillRect(width - 8, 0, 8, height);
        
        graphics.generateTexture('pipe-cap', width, height);
        graphics.destroy();
    }
    
    /**
     * Generate ground sprite (tileable)
     */
    generateGroundSprite() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 40;
        const height = GAME_CONFIG.GROUND_HEIGHT;
        
        // Grass top
        graphics.fillStyle(0x228B22, 1);
        graphics.fillRect(0, 0, width, 15);
        
        // Ground body
        graphics.fillStyle(0xDEB887, 1);
        graphics.fillRect(0, 15, width, height - 15);
        
        // Stripe pattern
        graphics.fillStyle(0xC19A6B, 1);
        graphics.fillTriangle(0, 15, 20, height, 30, height);
        graphics.fillTriangle(0, height, 10, height, 0, 15);
        
        // Grass tufts
        graphics.fillStyle(0x1E7B1E, 1);
        graphics.fillTriangle(5, 15, 10, 0, 15, 15);
        graphics.fillTriangle(25, 15, 30, 0, 35, 15);
        
        graphics.generateTexture('ground', width, height);
        graphics.destroy();
    }
    
    /**
     * Generate background sprite
     */
    generateBackgroundSprite() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 400;
        const height = 600 - GAME_CONFIG.GROUND_HEIGHT;
        
        // Sky gradient
        const colors = [0x87CEEB, 0x4EC0E9, 0x70D6FF];
        const step = height / colors.length;
        
        for (let i = 0; i < colors.length; i++) {
            graphics.fillStyle(colors[i], 1);
            graphics.fillRect(0, i * step, width, step + 1);
        }
        
        // Clouds
        graphics.fillStyle(0xFFFFFF, 0.8);
        this.drawCloud(graphics, 50, 80, 1);
        this.drawCloud(graphics, 200, 120, 0.8);
        this.drawCloud(graphics, 320, 60, 0.6);
        this.drawCloud(graphics, 100, 200, 0.5);
        
        graphics.generateTexture('background', width, height);
        graphics.destroy();
    }
    
    /**
     * Draw a cloud shape
     */
    drawCloud(graphics, x, y, scale) {
        const s = scale * 30;
        graphics.fillCircle(x, y, s);
        graphics.fillCircle(x + s * 0.8, y - s * 0.3, s * 0.8);
        graphics.fillCircle(x + s * 1.6, y, s);
        graphics.fillCircle(x + s * 0.8, y + s * 0.3, s * 0.6);
    }
}
