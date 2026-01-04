# 🐦 Flappy Bird

A classic **Flappy Bird** clone built with **Phaser.js 3** - now with **real-time multiplayer**!

## 🎮 Game Modes

### Single Player
Open `index.html` - classic Flappy Bird experience.

### 🌐 Multiplayer (NEW!)
Real-time multiplayer with Socket.IO - compete against friends!

```bash
# Start server
npm install
npm run server

# Open http://localhost:3000/multiplayer.html
```

---

## ✨ Features

### Single Player
- 🎯 Classic Flappy Bird gameplay
- 🖱️ Multi-input: Mouse, Spacebar, Touch
- 💾 High score with localStorage
- 📱 Responsive design

### Multiplayer
- 🌐 **Real-time online play** - Up to 8 players per room
- 🏠 **Room system** - Create/join with 6-character codes
- 🏆 **Live leaderboard** - See scores in real-time
- 🎮 **Last Bird Standing** - Winner is the last alive
- ⚡ **60 FPS sync** - Smooth gameplay
- 🔒 **Server authoritative** - Anti-cheat physics

---

## 🕹️ Controls

| Input | Action |
|-------|--------|
| 🖱️ Mouse Click | Jump |
| ⌨️ Spacebar | Jump |
| ⌨️ Arrow Up | Jump |
| 📱 Touch/Tap | Jump |

---

## 🚀 Quick Start

### Single Player
Simply open `index.html` in your browser.

### Multiplayer
```bash
# Install dependencies
npm install

# Start server
npm run server

# Open in browser
http://localhost:3000/multiplayer.html
```

**How to play multiplayer:**
1. Player 1: Click **PLAY ONLINE** → **CREATE ROOM** → Share room code
2. Player 2+: Enter room code → **JOIN ROOM**
3. All players click **READY**
4. Game starts after 3-2-1 countdown!

---

## 📁 Project Structure

```
flappy-bird/
├── index.html          # Single player entry
├── multiplayer.html    # Multiplayer entry
├── package.json        # Server dependencies
│
├── src/                # Single player (Phaser scenes)
│   ├── main.js
│   └── scenes/
│
├── server/             # Multiplayer server
│   ├── index.js        # Express + Socket.IO
│   ├── GameState.js    # Physics & collision
│   └── Room.js         # Room management
│
└── client/             # Multiplayer client
    ├── NetworkManager.js
    └── scenes/
        ├── MultiplayerMenuScene.js
        ├── LobbyScene.js
        ├── MultiplayerGameScene.js
        └── MultiplayerGameOverScene.js
```

---

## 🔧 Technical Details

### Multiplayer Architecture

```
┌─────────────┐     Socket.IO      ┌─────────────┐
│   Client    │◄──────────────────►│   Server    │
│  (Phaser)   │    60 FPS sync     │  (Node.js)  │
├─────────────┤                    ├─────────────┤
│ Input       │───── flap ────────►│ Physics     │
│ Rendering   │◄──── state ────────│ Collision   │
│ Interpolate │                    │ Scoring     │
└─────────────┘                    └─────────────┘
```

### Technologies
- **Frontend**: Phaser.js 3, HTML5 Canvas
- **Backend**: Node.js, Express, Socket.IO
- **Protocol**: WebSocket (real-time bidirectional)

### Game Constants

| Constant | Value | Description |
|----------|-------|-------------|
| Gravity | 1200 | Downward acceleration |
| Jump Velocity | -400 | Upward velocity |
| Pipe Gap | 150px | Space between pipes |
| Pipe Speed | 200px/s | Horizontal movement |
| Tick Rate | 60 FPS | Server update rate |

---

## 🎨 Customization

Edit `server/GameState.js` for multiplayer or `src/main.js` for single player:

```javascript
const GAME_CONFIG = {
    GRAVITY: 1200,
    JUMP_VELOCITY: -400,
    PIPE_GAP: 150,
    PIPE_SPEED: 200,
    PIPE_SPAWN_INTERVAL: 1500
};
```

---

## 📦 Deployment

### Single Player (GitHub Pages)
Push to GitHub → Settings → Pages → Deploy from `main`

### Multiplayer (Server Required)
Deploy to Heroku, Railway, or any Node.js host:
```bash
npm run server
```

---

## 📝 License

MIT License - feel free to use, modify, and distribute.

## 🙏 Credits

- Original game concept by [Dong Nguyen](https://twitter.com/dongatory)
- Built with [Phaser.js 3](https://phaser.io/)

---

**Made with ❤️ and JavaScript**
