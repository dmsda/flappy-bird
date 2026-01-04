/**
 * =============================================
 * LobbyScene - Multiplayer Lobby
 * =============================================
 * 
 * Handles:
 * - Room creation/joining
 * - Player list display
 * - Ready state management
 * - Game start countdown
 */

class LobbyScene extends Phaser.Scene {
    constructor() {
        super({ key: 'LobbyScene' });
    }
    
    /**
     * Initialize scene
     */
    init(data) {
        this.playerName = data?.playerName || 'Player';
        this.roomCode = data?.roomCode || null;
    }
    
    /**
     * Create - Setup lobby UI
     */
    create() {
        const { width, height } = this.cameras.main;
        
        // Background
        this.add.rectangle(width / 2, height / 2, width, height, 0x2C3E50);
        
        // Title
        this.add.text(width / 2, 40, '🐦 FLAPPY BIRD', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '32px',
            color: '#F7DC6F',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        
        this.add.text(width / 2, 75, 'MULTIPLAYER', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '18px',
            color: '#FFFFFF'
        }).setOrigin(0.5);
        
        // State: connecting, lobby, countdown
        this.currentState = 'connecting';
        
        // UI containers
        this.connectingUI = this.add.container(0, 0);
        this.lobbyUI = this.add.container(0, 0).setVisible(false);
        
        // Create connecting UI
        this.createConnectingUI();
        
        // Create lobby UI (hidden initially)
        this.createLobbyUI();
        
        // Connect to server
        this.connectToServer();
        
        // Setup network event listeners
        this.setupNetworkListeners();
    }
    
    /**
     * Create connecting/join UI
     */
    createConnectingUI() {
        const { width, height } = this.cameras.main;
        
        // Name input label
        this.connectingUI.add(
            this.add.text(width / 2, 150, 'Your Name:', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '16px',
                color: '#BDC3C7'
            }).setOrigin(0.5)
        );
        
        // Name display (using Phaser text as we can't use HTML input easily)
        this.nameText = this.add.text(width / 2, 180, this.playerName, {
            fontFamily: 'Arial, sans-serif',
            fontSize: '24px',
            color: '#FFFFFF',
            backgroundColor: '#34495E',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive();
        this.connectingUI.add(this.nameText);
        
        // Room code input label
        this.connectingUI.add(
            this.add.text(width / 2, 250, 'Room Code (leave empty to create):', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '14px',
                color: '#BDC3C7'
            }).setOrigin(0.5)
        );
        
        // Room code text
        this.roomCodeText = this.add.text(width / 2, 280, this.roomCode || '------', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '28px',
            color: this.roomCode ? '#FFFFFF' : '#7F8C8D',
            backgroundColor: '#34495E',
            padding: { x: 30, y: 10 }
        }).setOrigin(0.5).setInteractive();
        this.connectingUI.add(this.roomCodeText);
        
        // Join/Create button
        this.joinButton = this.createButton(
            width / 2, 360,
            this.roomCode ? 'JOIN ROOM' : 'CREATE ROOM',
            0x27AE60,
            () => this.joinRoom()
        );
        this.connectingUI.add(this.joinButton);
        
        // Status text
        this.statusText = this.add.text(width / 2, 420, 'Connecting to server...', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            color: '#F39C12'
        }).setOrigin(0.5);
        this.connectingUI.add(this.statusText);
        
        // Back button
        const backBtn = this.createButton(width / 2, height - 50, 'BACK', 0x95A5A6, () => {
            networkManager.disconnect();
            this.scene.start('MenuScene');
        });
        this.connectingUI.add(backBtn);
        
        // Simple name editing (click to type)
        this.setupNameInput();
        this.setupRoomCodeInput();
    }
    
    /**
     * Setup simple name input using keyboard
     */
    setupNameInput() {
        let editing = false;
        
        this.nameText.on('pointerdown', () => {
            editing = true;
            this.nameText.setBackgroundColor('#4A6785');
            this.playerName = '';
            this.nameText.setText('|');
        });
        
        this.input.keyboard.on('keydown', (event) => {
            if (!editing) return;
            
            if (event.key === 'Enter' || event.key === 'Escape') {
                editing = false;
                this.nameText.setBackgroundColor('#34495E');
                if (this.playerName.length === 0) {
                    this.playerName = 'Player';
                }
                this.nameText.setText(this.playerName);
            } else if (event.key === 'Backspace') {
                this.playerName = this.playerName.slice(0, -1);
                this.nameText.setText(this.playerName + '|');
            } else if (event.key.length === 1 && this.playerName.length < 15) {
                this.playerName += event.key;
                this.nameText.setText(this.playerName + '|');
            }
        });
    }
    
    /**
     * Setup room code input
     */
    setupRoomCodeInput() {
        let editing = false;
        
        this.roomCodeText.on('pointerdown', () => {
            editing = true;
            this.roomCodeText.setBackgroundColor('#4A6785');
            this.roomCodeText.setColor('#FFFFFF');
            this.roomCode = '';
            this.roomCodeText.setText('|');
        });
        
        this.input.keyboard.on('keydown', (event) => {
            if (!editing) return;
            if (this.roomCodeText.backgroundColor !== '#4A6785') return;
            
            if (event.key === 'Enter' || event.key === 'Escape') {
                editing = false;
                this.roomCodeText.setBackgroundColor('#34495E');
                if (!this.roomCode || this.roomCode.length === 0) {
                    this.roomCode = null;
                    this.roomCodeText.setText('------');
                    this.roomCodeText.setColor('#7F8C8D');
                    this.updateJoinButton('CREATE ROOM');
                } else {
                    this.roomCodeText.setText(this.roomCode.toUpperCase());
                    this.updateJoinButton('JOIN ROOM');
                }
            } else if (event.key === 'Backspace') {
                this.roomCode = (this.roomCode || '').slice(0, -1);
                this.roomCodeText.setText((this.roomCode || '') + '|');
            } else if (event.key.length === 1 && (this.roomCode || '').length < 6) {
                const char = event.key.toUpperCase();
                if (/[A-Z0-9]/.test(char)) {
                    this.roomCode = (this.roomCode || '') + char;
                    this.roomCodeText.setText(this.roomCode + '|');
                }
            }
        });
    }
    
    updateJoinButton(text) {
        // Update button text
        this.joinButton.getAt(1).setText(text);
    }
    
    /**
     * Create lobby UI
     */
    createLobbyUI() {
        const { width, height } = this.cameras.main;
        
        // Room code display
        this.lobbyRoomCode = this.add.text(width / 2, 120, 'ROOM: ------', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '24px',
            color: '#F7DC6F',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.lobbyUI.add(this.lobbyRoomCode);
        
        // Instruction
        this.lobbyUI.add(
            this.add.text(width / 2, 150, 'Share this code with friends!', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '12px',
                color: '#95A5A6'
            }).setOrigin(0.5)
        );
        
        // Players list container
        this.playersContainer = this.add.container(0, 0);
        this.lobbyUI.add(this.playersContainer);
        
        // Ready button
        this.readyButton = this.createButton(
            width / 2, height - 120,
            'READY',
            0x3498DB,
            () => this.toggleReady()
        );
        this.lobbyUI.add(this.readyButton);
        
        // Leave button
        this.lobbyUI.add(
            this.createButton(width / 2, height - 60, 'LEAVE', 0xE74C3C, () => {
                networkManager.leaveRoom();
                this.showConnectingUI();
            })
        );
        
        // Countdown text (hidden initially)
        this.countdownText = this.add.text(width / 2, height / 2, '', {
            fontFamily: 'Arial Black, Arial, sans-serif',
            fontSize: '72px',
            color: '#FFFFFF',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setVisible(false);
        this.lobbyUI.add(this.countdownText);
    }
    
    /**
     * Create a button
     */
    createButton(x, y, text, color, callback) {
        const container = this.add.container(x, y);
        
        const bg = this.add.rectangle(0, 0, 180, 50, color, 1)
            .setStrokeStyle(2, Phaser.Display.Color.ValueToColor(color).darken(20).color)
            .setInteractive({ useHandCursor: true });
        
        const label = this.add.text(0, 0, text, {
            fontFamily: 'Arial, sans-serif',
            fontSize: '18px',
            color: '#FFFFFF',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        
        container.add([bg, label]);
        
        bg.on('pointerover', () => bg.setFillStyle(Phaser.Display.Color.ValueToColor(color).lighten(15).color));
        bg.on('pointerout', () => bg.setFillStyle(color));
        bg.on('pointerdown', callback);
        
        return container;
    }
    
    /**
     * Connect to game server
     */
    async connectToServer() {
        try {
            await networkManager.connect();
            this.statusText.setText('Connected! Enter your name and join.');
            this.statusText.setColor('#27AE60');
        } catch (error) {
            this.statusText.setText('Failed to connect. Retrying...');
            this.statusText.setColor('#E74C3C');
            
            // Retry connection
            this.time.delayedCall(3000, () => this.connectToServer());
        }
    }
    
    /**
     * Setup network event listeners
     */
    setupNetworkListeners() {
        networkManager.on('roomJoined', (data) => {
            this.showLobbyUI(data.room);
        });
        
        networkManager.on('playerJoined', (data) => {
            this.updatePlayersList();
        });
        
        networkManager.on('playerLeft', (data) => {
            this.updatePlayersList();
        });
        
        networkManager.on('playerReadyChanged', (data) => {
            this.updatePlayersList();
        });
        
        networkManager.on('gameCountdown', (data) => {
            this.showCountdown(data.countdown);
        });
        
        networkManager.on('gameStart', (data) => {
            this.scene.start('MultiplayerGameScene', { gameData: data });
        });
        
        networkManager.on('error', (data) => {
            this.statusText.setText(`Error: ${data.message}`);
            this.statusText.setColor('#E74C3C');
        });
    }
    
    /**
     * Join or create a room
     */
    joinRoom() {
        if (!networkManager.isConnected) {
            this.statusText.setText('Not connected to server!');
            return;
        }
        
        this.statusText.setText('Joining room...');
        networkManager.joinRoom(this.playerName, this.roomCode);
    }
    
    /**
     * Show connecting UI
     */
    showConnectingUI() {
        this.currentState = 'connecting';
        this.connectingUI.setVisible(true);
        this.lobbyUI.setVisible(false);
    }
    
    /**
     * Show lobby UI
     */
    showLobbyUI(room) {
        this.currentState = 'lobby';
        this.connectingUI.setVisible(false);
        this.lobbyUI.setVisible(true);
        
        this.lobbyRoomCode.setText(`ROOM: ${room.code}`);
        this.updatePlayersList();
    }
    
    /**
     * Update players list display
     */
    updatePlayersList() {
        const { width } = this.cameras.main;
        this.playersContainer.removeAll(true);
        
        const room = networkManager.currentRoom;
        if (!room) return;
        
        // Refresh room data
        const players = room.players || [];
        
        players.forEach((player, index) => {
            const y = 200 + index * 45;
            
            // Player color indicator
            const colorBox = this.add.rectangle(60, y, 30, 30, player.color)
                .setStrokeStyle(2, 0x000000);
            
            // Player name
            const isMe = player.id === networkManager.playerId;
            const nameText = this.add.text(90, y, player.name + (isMe ? ' (You)' : ''), {
                fontFamily: 'Arial, sans-serif',
                fontSize: '18px',
                color: isMe ? '#F7DC6F' : '#FFFFFF'
            }).setOrigin(0, 0.5);
            
            // Ready indicator
            const readyText = this.add.text(width - 60, y, player.ready ? '✓ READY' : 'NOT READY', {
                fontFamily: 'Arial, sans-serif',
                fontSize: '14px',
                color: player.ready ? '#27AE60' : '#95A5A6'
            }).setOrigin(1, 0.5);
            
            this.playersContainer.add([colorBox, nameText, readyText]);
        });
        
        // Update ready button state
        const me = players.find(p => p.id === networkManager.playerId);
        if (me) {
            const isReady = me.ready;
            this.readyButton.getAt(0).setFillStyle(isReady ? 0x95A5A6 : 0x3498DB);
            this.readyButton.getAt(1).setText(isReady ? 'NOT READY' : 'READY');
        }
    }
    
    /**
     * Toggle ready state
     */
    toggleReady() {
        networkManager.setReady();
    }
    
    /**
     * Show countdown
     */
    showCountdown(count) {
        this.countdownText.setText(count.toString());
        this.countdownText.setVisible(true);
        this.countdownText.setScale(2);
        
        this.tweens.add({
            targets: this.countdownText,
            scale: 1,
            duration: 500,
            ease: 'Back.easeOut'
        });
    }
}
