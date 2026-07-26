# Chess — C++ and Web Recreation

A chess coursework project originally developed in C++ and recreated as a playable browser experience using HTML, CSS, and Vanilla JavaScript.

## Live Links

- **Live Demo:** https://pf-2025-chess-coursework.vercel.app
- **GitHub Repository:** https://github.com/FAIZANMUHAMMAD-311/pf-2025-chess-coursework

## Project Overview

- **Original language:** C++
- **Course:** Programming Fundamentals
- **Year:** 2025
- **Browser version:** HTML, CSS, and Vanilla JavaScript
- **Deployment:** Vercel

## Features

- Standard 8×8 chess board
- Legal pawn, knight, bishop, rook, queen, and king movement
- Friendly-piece and path validation
- Check detection
- Prevention of moves that expose the king
- Checkmate and stalemate
- Kingside and queenside castling
- Pawn promotion
- Player vs Player mode
- Player vs Computer mode
- Legal-move hints
- Save and load using browser storage
- Undo and redo
- Responsive interface

The project intentionally does not add chess rules that were not implemented in the original coursework, such as en passant, repetition draws, or insufficient-material detection.

## Repository Structure

```text
pf-2025-chess-coursework/
├── cpp/
│   ├── Chess.cpp
│   ├── chess_save.txt
│   └── README.md
├── docs/
│   └── feature-parity.md
├── index.html
├── styles.css
├── script.js
├── vercel.json
├── .gitignore
└── README.md
```

## Run the Web Version Locally

No dependencies or build tools are required.

Open `index.html` directly in a modern browser, or run:

```bash
npx serve .
```

Then open the local URL printed in the terminal.

## Compile the Original C++ Version

The original implementation includes `windows.h` and is intended for Windows.

```powershell
g++ .\cpp\Chess.cpp -o .\Chess.exe
.\Chess.exe
```

## Save-Game Behavior

The original C++ application stores history in `chess_save.txt`.

The browser recreation stores the current game state and move history in `localStorage` on the current browser and device.

## Academic integrity note

The original C++ file is preserved in the `cpp` folder. The web version is a separate interface recreation that translates the same rules and game state into browser-based interaction.

## Author

**Faizan Muhammad**
