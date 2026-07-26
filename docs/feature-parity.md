# C++ to browser feature parity

| Original C++ feature | Browser implementation |
|---|---|
| `char board[8][8]` | Nested JavaScript board arrays |
| Console board | Clickable visual chess board |
| Lowercase white / uppercase black | Unicode white and black chess pieces |
| Piece move validators | Browser legal-move engine |
| `pathClear` | Sliding-piece path validation |
| `leavesKingInCheck` | Simulated-move king-safety validation |
| `isCheck` | Square-attack and king-check detection |
| Checkmate / stalemate | Legal-move scan after every move |
| Castling flags | Saved castling-right state |
| Pawn promotion | Promotion dialog |
| Hint mode | Highlighted legal destinations |
| Human vs AI | Capture-first browser AI |
| History arrays | Snapshot-based history |
| Undo / redo | Undo and Redo controls |
| `chess_save.txt` | Preserved original file plus browser `localStorage` |
| Console messages | Visible status and game log |

## Deliberate browser adaptations

- Input uses piece and destination clicks instead of numeric row/column prompts.
- Browser saves remain on the current device.
- The computer promotes to a queen automatically, matching the most practical default.
- The browser version preserves the coursework scope and does not add en passant.
