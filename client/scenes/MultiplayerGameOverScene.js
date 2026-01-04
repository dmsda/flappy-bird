/**
 * MultiplayerGameOverScene - Final Rankings Display
 */

class MultiplayerGameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MultiplayerGameOverScene' });
    }
    
    init(data) {
        this.rankings = data?.rankings || [];
    }
    
    create() {
        const { width, height } = this.cameras.main;
        
        // Overlay
        this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7);
        
        // Title
        this.add.text(width / 2, 60, 'GAME OVER', {
            fontFamily: 'Arial Black',
            fontSize: '36px',
            color: '#FF6B6B',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);
        
        this.add.text(width / 2, 110, '🏆 FINAL RANKINGS', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#F7DC6F'
        }).setOrigin(0.5);
        
        // Rankings panel
        const panelH = Math.min(350, 60 + this.rankings.length * 50);
        this.add.rectangle(width / 2, 150 + panelH / 2, 280, panelH, 0x34495E, 0.9);
        
        // Display rankings
        this.rankings.forEach((player, i) => {
            const y = 180 + i * 50;
            const isMe = player.id === networkManager.playerId;
            const medals = ['🥇', '🥈', '🥉'];
            
            this.add.text(90, y, medals[i] || `${i+1}.`, {
                fontSize: '24px', color: '#FFFFFF'
            }).setOrigin(0.5);
            
            this.add.rectangle(120, y, 20, 20, player.color);
            
            this.add.text(140, y, player.name + (isMe ? ' (You)' : ''), {
                fontSize: '16px',
                color: isMe ? '#F7DC6F' : '#FFFFFF'
            }).setOrigin(0, 0.5);
            
            this.add.text(310, y, player.score.toString(), {
                fontSize: '20px', color: '#27AE60'
            }).setOrigin(1, 0.5);
        });
        
        // Buttons
        this.createBtn(width/2, height-110, 'PLAY AGAIN', 0x27AE60, () => {
            this.scene.start('LobbyScene', { roomCode: networkManager.currentRoom?.code });
        });
        
        this.createBtn(width/2, height-55, 'LEAVE', 0xE74C3C, () => {
            networkManager.leaveRoom();
            this.scene.start('MultiplayerMenuScene');
        });
    }
    
    createBtn(x, y, text, color, cb) {
        const bg = this.add.rectangle(x, y, 180, 45, color)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, text, { fontSize: '16px', color: '#FFF' }).setOrigin(0.5);
        bg.on('pointerdown', cb);
    }
}
