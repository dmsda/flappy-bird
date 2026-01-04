/**
 * =============================================
 * MultiplayerGameScene - Real-time Multiplayer Gameplay
 * =============================================
 * 
 * Handles:
 * - Rendering all players from server state
 * - Sending input to server
 * - Interpolating positions for smooth display
 * - Live leaderboard
 */

class MultiplayerGameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MultiplayerGameScene' });
    }
    
    /**
     * Initialize with game data from server
     */
    init(data) {
        this.gameData = data?.gameData || {};
        this.gameConfig = this.gameData.config || {};
    }
    
    /**
     * Create - Setup all game objects
     */
    create() {
        const { width, height } = this.cameras.main;
        
        // Game constants from server
        this.GROUND_HEIGHT = this.gameConfig.GROUND_HEIGHT || 80;
        this.PIPE_WIDTH = this.gameConfig.PIPE_WIDTH || 60;
        this.PIPE_GAP = this.gameConfig.PIPE_GAP || 150;
        
        // Generate assets
        this.generateAssets();
        
        // Add background
        this.add.image(width / 2, (height - this.GROUND_HEIGHT) / 2, 'mp-background');
        
        // Create pipe group (display only)
        this.pipeSprites = [];
        
        // Create bird sprites (one per player)
        this.birdSprites = new Map();
        
        // Create ground
        this.ground = this.add.tileSprite(
            width / 2,
            height - this.GROUND_HEIGHT / 2,
            width,
            this.GROUND_HEIGHT,
            'mp-ground'
        );
        
        // Create score display
        this.createScoreDisplay();
        
        // Create leaderboard
        this.createLeaderboard();
        
        // Create latency display
        this.latencyText = this.add.text(width - 10, 10, 'Ping: --', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '12px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(1, 0).setDepth(100);
        
        // Setup input
        this.setupInput();
        
        // Setup network listeners
        this.setupNetworkListeners();
        
        // Initial state from gameStart
        if (this.gameData.state) {
            this.updateFromServerState(this.gameData.state);
        }
        
        console.log('🎮 MultiplayerGameScene created');
    }
    
    /**
     * Generate multiplayer-specific assets
     */
    generateAssets() {
        // Background
        this.generateBackground();
        
        // Ground
        this.generateGround();
        
        // Pipe
        this.generatePipe();
    }
    
    generateBackground() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 400;
        const height = 600 - (this.gameConfig.GROUND_HEIGHT || 80);
        
        // Gradient sky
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
        
        graphics.generateTexture('mp-background', width, height);
        graphics.destroy();
    }
    
    generateGround() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 40;
        const height = this.GROUND_HEIGHT;
        
        graphics.fillStyle(0x228B22, 1);
        graphics.fillRect(0, 0, width, 15);
        graphics.fillStyle(0xDEB887, 1);
        graphics.fillRect(0, 15, width, height - 15);
        graphics.fillStyle(0xC19A6B, 1);
        graphics.fillTriangle(0, 15, 20, height, 30, height);
        
        graphics.generateTexture('mp-ground', width, height);
        graphics.destroy();
    }
    
    generatePipe() {
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = this.PIPE_WIDTH;
        const height = 400;
        
        // Body
        graphics.fillStyle(0x27AE60, 1);
        graphics.fillRect(0, 0, width, height);
        graphics.fillStyle(0x2ECC71, 1);
        graphics.fillRect(0, 0, 8, height);
        graphics.fillStyle(0x1E8449, 1);
        graphics.fillRect(width - 8, 0, 8, height);
        
        graphics.generateTexture('mp-pipe', width, height);
        graphics.destroy();
        
        // Cap
        const capGraphics = this.make.graphics({ x: 0, y: 0, add: false });
        const capWidth = width + 10;
        const capHeight = 30;
        
        capGraphics.fillStyle(0x229954, 1);
        capGraphics.fillRect(0, 0, capWidth, capHeight);
        capGraphics.fillStyle(0x2ECC71, 1);
        capGraphics.fillRect(0, 0, 8, capHeight);
        capGraphics.fillStyle(0x1E8449, 1);
        capGraphics.fillRect(capWidth - 8, 0, 8, capHeight);
        
        capGraphics.generateTexture('mp-pipe-cap', capWidth, capHeight);
        capGraphics.destroy();
    }
    
    drawCloud(graphics, x, y, scale) {
        const s = scale * 30;
        graphics.fillCircle(x, y, s);
        graphics.fillCircle(x + s * 0.8, y - s * 0.3, s * 0.8);
        graphics.fillCircle(x + s * 1.6, y, s);
    }
    
    /**
     * Generate bird sprite with specific color
     */
    generateBirdSprite(color, textureKey) {
        if (this.textures.exists(textureKey)) return;
        
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        const width = 40;
        const height = 30;
        
        // Body
        graphics.fillStyle(color, 1);
        graphics.fillEllipse(width / 2, height / 2, width, height);
        graphics.lineStyle(2, Phaser.Display.Color.ValueToColor(color).darken(30).color, 1);
        graphics.strokeEllipse(width / 2, height / 2, width, height);
        
        // Wing
        graphics.fillStyle(Phaser.Display.Color.ValueToColor(color).darken(15).color, 1);
        graphics.fillEllipse(width / 2 - 5, height / 2, 14, 10);
        
        // Eye
        graphics.fillStyle(0xFFFFFF, 1);
        graphics.fillCircle(width / 2 + 8, height / 2 - 5, 7);
        graphics.fillStyle(0x2C3E50, 1);
        graphics.fillCircle(width / 2 + 10, height / 2 - 5, 4);
        graphics.fillStyle(0xFFFFFF, 1);
        graphics.fillCircle(width / 2 + 11, height / 2 - 7, 2);
        
        // Beak
        graphics.fillStyle(0xE74C3C, 1);
        graphics.fillTriangle(
            width / 2 + 15, height / 2 - 2,
            width + 5, height / 2,
            width / 2 + 15, height / 2 + 4
        );
        
        graphics.generateTexture(textureKey, width + 10, height);
        graphics.destroy();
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
     * Create live leaderboard
     */
    createLeaderboard() {
        this.leaderboardContainer = this.add.container(10, 100).setDepth(100);
        
        // Background
        this.leaderboardBg = this.add.rectangle(0, 0, 120, 30, 0x000000, 0.5)
            .setOrigin(0, 0);
        this.leaderboardContainer.add(this.leaderboardBg);
        
        this.leaderboardTexts = [];
    }
    
    /**
     * Update leaderboard display
     */
    updateLeaderboard(players) {
        // Sort by score descending
        const sorted = [...players].sort((a, b) => b.score - a.score);
        
        // Clear existing texts
        this.leaderboardTexts.forEach(t => t.destroy());
        this.leaderboardTexts = [];
        
        // Update background height
        this.leaderboardBg.setSize(120, 10 + sorted.length * 22);
        
        // Add player entries
        sorted.forEach((player, index) => {
            const isMe = player.id === networkManager.playerId;
            const color = player.alive ? (isMe ? '#F7DC6F' : '#FFFFFF') : '#7F8C8D';
            
            const text = this.add.text(5, 5 + index * 22, 
                `${index + 1}. ${player.name.substring(0, 8)}: ${player.score}`, {
                fontFamily: 'Arial, sans-serif',
                fontSize: '12px',
                color: color
            });
            
            this.leaderboardContainer.add(text);
            this.leaderboardTexts.push(text);
        });
    }
    
    /**
     * Setup input handlers
     */
    setupInput() {
        // Pointer (mouse/touch)
        this.input.on('pointerdown', () => this.handleFlap());
        
        // Keyboard
        this.input.keyboard.on('keydown-SPACE', () => this.handleFlap());
        this.input.keyboard.on('keydown-UP', () => this.handleFlap());
    }
    
    /**
     * Handle flap input
     */
    handleFlap() {
        // Check if our bird is alive
        const myPlayer = this.lastState?.players?.find(p => p.id === networkManager.playerId);
        if (myPlayer && myPlayer.alive) {
            networkManager.flap();
        }
    }
    
    /**
     * Setup network event listeners
     */
    setupNetworkListeners() {
        networkManager.on('stateUpdate', (state) => {
            this.updateFromServerState(state);
        });
        
        networkManager.on('gameOver', (data) => {
            this.scene.start('MultiplayerGameOverScene', { rankings: data.rankings });
        });
    }
    
    /**
     * Update game from server state
     */
    updateFromServerState(state) {
        this.lastState = state;
        
        // Update players
        this.updatePlayers(state.players);
        
        // Update pipes
        this.updatePipes(state.pipes);
        
        // Update my score
        const myPlayer = state.players.find(p => p.id === networkManager.playerId);
        if (myPlayer) {
            this.scoreText.setText(myPlayer.score.toString());
        }
        
        // Update leaderboard
        this.updateLeaderboard(state.players);
    }
    
    /**
     * Update player sprites
     */
    updatePlayers(players) {
        // Remove sprites for disconnected players
        for (const [id, sprite] of this.birdSprites) {
            if (!players.find(p => p.id === id)) {
                sprite.destroy();
                this.birdSprites.delete(id);
            }
        }
        
        // Update or create sprites for each player
        players.forEach(player => {
            let sprite = this.birdSprites.get(player.id);
            
            if (!sprite) {
                // Create new sprite for this player
                const textureKey = `bird-${player.color.toString(16)}`;
                this.generateBirdSprite(player.color, textureKey);
                
                sprite = this.add.image(player.x, player.y, textureKey);
                sprite.setDepth(player.id === networkManager.playerId ? 50 : 40);
                this.birdSprites.set(player.id, sprite);
            }
            
            // Update position with interpolation
            const targetX = player.x;
            const targetY = player.y;
            
            sprite.x = Phaser.Math.Linear(sprite.x, targetX, 0.3);
            sprite.y = Phaser.Math.Linear(sprite.y, targetY, 0.3);
            
            // Update rotation based on velocity
            const targetAngle = Phaser.Math.Clamp(player.velocityY * 0.1, -30, 90);
            sprite.angle = Phaser.Math.Linear(sprite.angle, targetAngle, 0.1);
            
            // Fade out dead players
            if (!player.alive) {
                sprite.setAlpha(0.3);
            } else {
                sprite.setAlpha(1);
            }
        });
    }
    
    /**
     * Update pipe sprites
     */
    updatePipes(pipes) {
        // Clear old pipes
        this.pipeSprites.forEach(sprites => {
            sprites.forEach(s => s.destroy());
        });
        this.pipeSprites = [];
        
        const { height } = this.cameras.main;
        const groundY = height - this.GROUND_HEIGHT;
        
        // Create sprites for each pipe
        pipes.forEach(pipe => {
            const sprites = [];
            
            // Top pipe
            const topPipeHeight = pipe.gapY - this.PIPE_GAP / 2;
            if (topPipeHeight > 0) {
                const topPipe = this.add.image(pipe.x, topPipeHeight / 2, 'mp-pipe');
                topPipe.setDisplaySize(this.PIPE_WIDTH, topPipeHeight);
                sprites.push(topPipe);
                
                // Top cap
                const topCap = this.add.image(pipe.x, pipe.gapY - this.PIPE_GAP / 2 - 15, 'mp-pipe-cap');
                topCap.setFlipY(true);
                sprites.push(topCap);
            }
            
            // Bottom pipe
            const bottomY = pipe.gapY + this.PIPE_GAP / 2;
            const bottomPipeHeight = groundY - bottomY;
            if (bottomPipeHeight > 0) {
                const bottomPipe = this.add.image(pipe.x, bottomY + bottomPipeHeight / 2, 'mp-pipe');
                bottomPipe.setDisplaySize(this.PIPE_WIDTH, bottomPipeHeight);
                sprites.push(bottomPipe);
                
                // Bottom cap
                const bottomCap = this.add.image(pipe.x, bottomY + 15, 'mp-pipe-cap');
                sprites.push(bottomCap);
            }
            
            this.pipeSprites.push(sprites);
        });
    }
    
    /**
     * Update loop
     */
    update() {
        // Scroll ground
        this.ground.tilePositionX += (this.gameConfig.PIPE_SPEED || 200) / 60;
        
        // Update latency display
        this.latencyText.setText(`Ping: ${networkManager.getLatency()}ms`);
    }
}
