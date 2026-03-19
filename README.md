# 👑 Chor Ki Khoj

A real-time multiplayer royal guessing game. 4–6 players, secret roles, and one question: **who is the CHOR?**

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in multiple browser tabs to test.

## How to Play

| Role | Emoji | Goal |
|------|-------|------|
| RAJA | 👑 | Lead the round. Earn 1000 pts if Mantri guesses right |
| MANTRI | 🧙 | Find the CHOR! Earn 500 pts for a correct guess |
| CHOR | 🦹 | Stay hidden. Earn 100 pts if Mantri guesses wrong |
| SIPAHI | 💂 | Watch silently (no scoring role) |
| SENAPATI | ⚔️ | 5-player only — observer role |
| DURBAAN | 🛡️ | 6-player only — observer role |

## Features

- **4–6 players** per game
- **Private rooms** with 6-character invite codes + shareable URLs
- **Configurable** rounds (3–20) and guess timer (15–180 seconds)
- **Real-time chat** for all players
- **Voice chat** via WebRTC (peer-to-peer, no server relay)
- **Avatars** — pick an emoji, set a name (saved in localStorage, no accounts)
- **Save/resume** games across sessions
- **Responsive** — works on mobile and desktop

## Development

```bash
# Start both server (port 3001) and client (port 5173)
npm run dev

# Type check
npm run type-check

# Production build
npm run build
npm run start   # serves on port 3001
```

## Architecture

Monolithic TypeScript app:
- **Backend**: Express + Socket.io (Node.js)
- **Frontend**: React 18 + Vite + Tailwind CSS
- **Real-time**: Socket.io rooms for game state, WebRTC for voice
- **State**: In-memory on server, React Context on client, localStorage for profiles

```
src/
├── shared/types.ts        # All shared TypeScript types
├── server/
│   ├── index.ts           # Express + Socket.io server
│   └── gameManager.ts     # Game logic and state
└── client/
    ├── context/GameContext.tsx  # Global state
    ├── hooks/                   # useTimer, useVoiceChat
    ├── utils/localStorage.ts    # Persistence helpers
    └── components/              # All UI components
```
# chor-ki-khoj
