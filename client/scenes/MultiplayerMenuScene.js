/**
 * MultiplayerMenuScene - Entry point for multiplayer mode
 */

class MultiplayerMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MultiplayerMenuScene' });
    }
    
    create() {
        const { width, height } = this.cameras.main;
        
        // Background
        this.add.rectangle(width / 2, height / 2, width, height, 0x2C3E50);
        
        // Title
        this.add.text(width / 2, 100, '🐦 FLAPPY BIRD', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#F7DC6F',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        this.add.text(width / 2, 145, 'MULTIPLAYER', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#E74C3C'
        }).setOrigin(0.5);
        
        // Decorative bird
        this.createBirdDecor(width / 2, height / 2 - 50);
        
        // Play button
        this.createButton(width / 2, height / 2 + 60, 'PLAY ONLINE', 0x27AE60, () => {
            this.scene.start('LobbyScene', { playerName: 'Player' });
        });
        
        // Instructions
        this.add.text(width / 2, height - 80, 'Create a room or join with a code!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#95A5A6'
        }).setOrigin(0.5);
        
        this.add.text(width / 2, height - 50, 'Last Bird Standing wins!', {
            fontFamily: 'Arial',
            fontSize: '12px',
            color: '#7F8C8D'
        }).setOrigin(0.5);
    }
    
    createBirdDecor(x, y) {
        const g = this.make.graphics({ add: false });
        g.fillStyle(0xF7DC6F, 1);
        g.fillEllipse(20, 15, 40, 30);
        g.fillStyle(0xFFFFFF, 1);
        g.fillCircle(28, 10, 7);
        g.fillStyle(0x2C3E50, 1);
        g.fillCircle(30, 10, 4);
        g.fillStyle(0xE74C3C, 1);
        g.fillTriangle(35, 13, 50, 15, 35, 19);
        g.generateTexture('menu-bird', 55, 30);
        g.destroy();
        
        const bird = this.add.image(x, y, 'menu-bird');
        this.tweens.add({
            targets: bird,
            y: y + 15,
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
    
    createButton(x, y, text, color, callback) {
        const bg = this.add.rectangle(x, y, 200, 55, color)
            .setStrokeStyle(3, 0x1E8449)
            .setInteractive({ useHandCursor: true });
        
        this.add.text(x, y, text, {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#FFFFFF',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        
        bg.on('pointerover', () => bg.setFillStyle(0x2ECC71));
        bg.on('pointerout', () => bg.setFillStyle(color));
        bg.on('pointerdown', callback);
    }
}
