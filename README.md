# 🐦 Flappy Bird

A classic **Flappy Bird** clone built with vanilla JavaScript and HTML5 Canvas.

![Game Preview](https://raw.githubusercontent.com/your-username/flappy-bird/main/preview.gif)

## 🎮 Play Now

[**Play the Game**](https://your-username.github.io/flappy-bird/) *(Deploy to GitHub Pages)*

## ✨ Features

- 🎯 **Classic Gameplay** - Identical mechanics to the original Flappy Bird
- 🖱️ **Multi-Input Support** - Mouse click, Spacebar, and touch screen
- 💾 **High Score** - Persisted with localStorage
- 📱 **Responsive** - Works on desktop and mobile browsers
- 🎨 **Retro Visuals** - Vibrant colors with pixel-art style font
- ⚡ **60 FPS** - Smooth animation with requestAnimationFrame

## 🕹️ Controls

| Input | Action |
|-------|--------|
| 🖱️ Mouse Click | Jump |
| ⌨️ Spacebar | Jump |
| ⌨️ Arrow Up | Jump |
| 📱 Touch/Tap | Jump |

## 🚀 Quick Start

### Option 1: Open Directly
Simply open `index.html` in your browser.

### Option 2: Local Server
```bash
# Using Python
python3 -m http.server 8080

# Using Node.js
npx serve .

# Then open http://localhost:8080
```

## 📁 Project Structure

```
flappy-bird/
├── index.html    # HTML structure & canvas
├── style.css     # Styling & responsive design
└── script.js     # Game logic (~700 lines)
```

## 🔧 Technical Details

### Game Constants

| Constant | Value | Description |
|----------|-------|-------------|
| Gravity | 0.5 | Downward acceleration per frame |
| Jump Velocity | -9 | Upward velocity when jumping |
| Pipe Gap | 160px | Vertical space between pipes |
| Pipe Speed | 3px/frame | Horizontal movement speed |

### Architecture

```
┌─────────────────────────────────────────────┐
│                 Game Loop                   │
│  ┌─────────────┐      ┌─────────────┐      │
│  │   update()  │ ───► │   draw()    │      │
│  └─────────────┘      └─────────────┘      │
└─────────────────────────────────────────────┘
         │                    │
         ▼                    ▼
┌─────────────────┐  ┌─────────────────┐
│  Physics        │  │  Renderer       │
│  - Gravity      │  │  - Background   │
│  - Velocity     │  │  - Bird         │
│  - Collision    │  │  - Pipes        │
└─────────────────┘  └─────────────────┘
```

### Game States

```
START ──(click)──► PLAYING ──(collision)──► GAME_OVER
  ▲                                              │
  └──────────────────(click)─────────────────────┘
```

## 🎨 Customization

### Adjust Difficulty

Edit constants in `script.js`:

```javascript
const GRAVITY = 0.5;           // Higher = harder
const JUMP_VELOCITY = -9;      // Lower = higher jumps
const PIPE_GAP = 160;          // Smaller = harder
const PIPE_SPEED = 3;          // Higher = harder
const PIPE_SPAWN_INTERVAL = 90; // Lower = more pipes
```

### Change Colors

Modify the `COLORS` object in `script.js`:

```javascript
const COLORS = {
    bird: '#F7DC6F',
    pipeBody: '#27AE60',
    // ... more colors
};
```

## 📦 Deploy to GitHub Pages

1. Push to GitHub:
   ```bash
   git push origin main
   ```

2. Go to repository **Settings** → **Pages**

3. Select **Source**: `Deploy from a branch`

4. Select **Branch**: `main` → `/ (root)`

5. Click **Save**

Your game will be live at `https://your-username.github.io/flappy-bird/`

## 📝 License

MIT License - feel free to use, modify, and distribute.

## 🙏 Credits

- Original game concept by [Dong Nguyen](https://twitter.com/dongatory)
- Font: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38

---

**Made with ❤️ and JavaScript**
