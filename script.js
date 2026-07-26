'use strict';

/*
 * Add the public repository URL after creating the GitHub repository.
 * Example:
 * const REPOSITORY_URL =
 *   "https://github.com/FAIZANMUHAMMAD-311/pf-2025-chess-coursework";
 */
const REPOSITORY_URL ="https://github.com/FAIZANMUHAMMAD-311/pf-2025-chess-coursework";

const BOARD_SIZE = 8;
const STORAGE_KEY = "faizan-chess-save-v1";
const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

const INITIAL_BOARD = [
  ["R", "N", "B", "Q", "K", "B", "N", "R"],
  ["P", "P", "P", "P", "P", "P", "P", "P"],
  [".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", ".", ".", ".", ".", ".", "."],
  ["p", "p", "p", "p", "p", "p", "p", "p"],
  ["r", "n", "b", "q", "k", "b", "n", "r"],
];

const PIECE_SYMBOLS = {
  p: "♙",
  n: "♘",
  b: "♗",
  r: "♖",
  q: "♕",
  k: "♔",
  P: "♟",
  N: "♞",
  B: "♝",
  R: "♜",
  Q: "♛",
  K: "♚",
};

const PIECE_NAMES = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
  P: "pawn",
  N: "knight",
  B: "bishop",
  R: "rook",
  Q: "queen",
  K: "king",
};

const KNIGHT_OFFSETS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];

const KING_OFFSETS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
];

const elements = {
  setupForm: document.querySelector("#setup-form"),
  gameMode: document.querySelector("#game-mode"),
  blackPlayerField: document.querySelector("#black-player-field"),
  whitePlayerName: document.querySelector("#white-player-name"),
  blackPlayerName: document.querySelector("#black-player-name"),
  board: document.querySelector("#board"),
  moveMessage: document.querySelector("#move-message"),
  turnPill: document.querySelector("#turn-pill"),
  turnText: document.querySelector("#turn-text"),
  checkText: document.querySelector("#check-text"),
  moveCount: document.querySelector("#move-count"),
  whitePlayerLabel: document.querySelector("#white-player-label"),
  blackPlayerLabel: document.querySelector("#black-player-label"),
  saveButton: document.querySelector("#save-button"),
  loadButton: document.querySelector("#load-button"),
  undoButton: document.querySelector("#undo-button"),
  redoButton: document.querySelector("#redo-button"),
  hintButton: document.querySelector("#hint-button"),
  resetButton: document.querySelector("#reset-button"),
  clearLogButton: document.querySelector("#clear-log-button"),
  gameLog: document.querySelector("#game-log"),
  repositoryButton: document.querySelector("#repository-button"),
  promotionDialog: document.querySelector("#promotion-dialog"),
};

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function defaultFlags() {
  return {
    whiteKingMoved: false,
    blackKingMoved: false,
    whiteRookLeftMoved: false,
    whiteRookRightMoved: false,
    blackRookLeftMoved: false,
    blackRookRightMoved: false,
  };
}

function createState() {
  return {
    board: cloneBoard(INITIAL_BOARD),
    currentPlayer: "W",
    players: {
      W: { name: "White" },
      B: { name: "Computer" },
    },
    gameMode: "computer",
    gameStarted: false,
    gameOver: false,
    botThinking: false,
    selected: null,
    showHints: true,
    flags: defaultFlags(),
    lastMove: null,
    pendingPromotion: null,
    moveNumber: 0,
    status: "Ready",
    message: "Configure the players and start a new game.",
    logs: [],
  };
}

let state = createState();
let history = [];
let historyIndex = -1;
let botTimeout = null;

function snapshotState() {
  return JSON.parse(JSON.stringify(state));
}

function restoreSnapshot(snapshot) {
  state = JSON.parse(JSON.stringify(snapshot));
  state.botThinking = false;
  state.pendingPromotion = null;
  clearBotTimer();
  closePromotionDialog();
  render();
  maybeScheduleComputerTurn();
}

function pushHistory() {
  history = history.slice(0, historyIndex + 1);
  history.push(snapshotState());
  historyIndex = history.length - 1;
}

function clearBotTimer() {
  if (botTimeout) {
    window.clearTimeout(botTimeout);
    botTimeout = null;
  }
}

function addLog(message) {
  state.logs.push(message);
  if (state.logs.length > 80) {
    state.logs.shift();
  }
}

function isInBounds(row, column) {
  return row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE;
}

function isWhitePiece(piece) {
  return piece >= "a" && piece <= "z";
}

function isBlackPiece(piece) {
  return piece >= "A" && piece <= "Z";
}

function pieceBelongsToPlayer(piece, player) {
  return player === "W" ? isWhitePiece(piece) : isBlackPiece(piece);
}

function isOpponentPiece(piece, player) {
  if (piece === ".") {
    return false;
  }

  return !pieceBelongsToPlayer(piece, player);
}

function opponentOf(player) {
  return player === "W" ? "B" : "W";
}

function playerLabel(player) {
  return player === "W" ? state.players.W.name : state.players.B.name;
}

function squareName(row, column) {
  return `${FILES[column]}${8 - row}`;
}

function pathClear(board, sourceRow, sourceColumn, destinationRow, destinationColumn) {
  const rowStep = Math.sign(destinationRow - sourceRow);
  const columnStep = Math.sign(destinationColumn - sourceColumn);

  let row = sourceRow + rowStep;
  let column = sourceColumn + columnStep;

  while (row !== destinationRow || column !== destinationColumn) {
    if (board[row][column] !== ".") {
      return false;
    }

    row += rowStep;
    column += columnStep;
  }

  return true;
}

function findKing(board, player) {
  const king = player === "W" ? "k" : "K";

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      if (board[row][column] === king) {
        return { row, column };
      }
    }
  }

  return null;
}

function pieceAttacksSquare(board, sourceRow, sourceColumn, targetRow, targetColumn) {
  const piece = board[sourceRow][sourceColumn];
  const lowerPiece = piece.toLowerCase();
  const rowDifference = targetRow - sourceRow;
  const columnDifference = targetColumn - sourceColumn;
  const absoluteRow = Math.abs(rowDifference);
  const absoluteColumn = Math.abs(columnDifference);

  if (lowerPiece === "p") {
    const direction = isWhitePiece(piece) ? -1 : 1;
    return rowDifference === direction && absoluteColumn === 1;
  }

  if (lowerPiece === "n") {
    return (
      (absoluteRow === 2 && absoluteColumn === 1) ||
      (absoluteRow === 1 && absoluteColumn === 2)
    );
  }

  if (lowerPiece === "b") {
    return absoluteRow === absoluteColumn &&
      pathClear(board, sourceRow, sourceColumn, targetRow, targetColumn);
  }

  if (lowerPiece === "r") {
    return (sourceRow === targetRow || sourceColumn === targetColumn) &&
      pathClear(board, sourceRow, sourceColumn, targetRow, targetColumn);
  }

  if (lowerPiece === "q") {
    const straight = sourceRow === targetRow || sourceColumn === targetColumn;
    const diagonal = absoluteRow === absoluteColumn;
    return (straight || diagonal) &&
      pathClear(board, sourceRow, sourceColumn, targetRow, targetColumn);
  }

  if (lowerPiece === "k") {
    return absoluteRow <= 1 && absoluteColumn <= 1 &&
      !(absoluteRow === 0 && absoluteColumn === 0);
  }

  return false;
}

function isSquareAttacked(board, row, column, byPlayer) {
  for (let sourceRow = 0; sourceRow < BOARD_SIZE; sourceRow += 1) {
    for (let sourceColumn = 0; sourceColumn < BOARD_SIZE; sourceColumn += 1) {
      const piece = board[sourceRow][sourceColumn];

      if (!pieceBelongsToPlayer(piece, byPlayer)) {
        continue;
      }

      if (pieceAttacksSquare(board, sourceRow, sourceColumn, row, column)) {
        return true;
      }
    }
  }

  return false;
}

function isInCheck(board, player) {
  const king = findKing(board, player);

  if (!king) {
    return true;
  }

  return isSquareAttacked(board, king.row, king.column, opponentOf(player));
}

function getCastlingMove(board, sourceRow, sourceColumn, destinationRow, destinationColumn, player, flags) {
  const homeRow = player === "W" ? 7 : 0;
  const kingPiece = player === "W" ? "k" : "K";
  const rookPiece = player === "W" ? "r" : "R";

  if (
    sourceRow !== homeRow ||
    destinationRow !== homeRow ||
    sourceColumn !== 4 ||
    board[sourceRow][sourceColumn] !== kingPiece ||
    Math.abs(destinationColumn - sourceColumn) !== 2
  ) {
    return null;
  }

  const kingMoved = player === "W"
    ? flags.whiteKingMoved
    : flags.blackKingMoved;

  if (kingMoved || isInCheck(board, player)) {
    return null;
  }

  const kingSide = destinationColumn === 6;
  const queenSide = destinationColumn === 2;

  if (!kingSide && !queenSide) {
    return null;
  }

  const rookColumn = kingSide ? 7 : 0;
  const rookDestinationColumn = kingSide ? 5 : 3;
  const transitColumn = kingSide ? 5 : 3;

  const rookMoved = player === "W"
    ? (kingSide ? flags.whiteRookRightMoved : flags.whiteRookLeftMoved)
    : (kingSide ? flags.blackRookRightMoved : flags.blackRookLeftMoved);

  if (rookMoved || board[homeRow][rookColumn] !== rookPiece) {
    return null;
  }

  const emptyColumns = kingSide ? [5, 6] : [1, 2, 3];

  if (emptyColumns.some((column) => board[homeRow][column] !== ".")) {
    return null;
  }

  if (
    isSquareAttacked(board, homeRow, transitColumn, opponentOf(player)) ||
    isSquareAttacked(board, homeRow, destinationColumn, opponentOf(player))
  ) {
    return null;
  }

  return {
    type: "castle",
    sourceRow,
    sourceColumn,
    destinationRow,
    destinationColumn,
    rookSourceColumn: rookColumn,
    rookDestinationColumn,
    capture: null,
  };
}

function getPseudoMove(board, sourceRow, sourceColumn, destinationRow, destinationColumn, player, flags) {
  if (
    !isInBounds(sourceRow, sourceColumn) ||
    !isInBounds(destinationRow, destinationColumn)
  ) {
    return null;
  }

  const piece = board[sourceRow][sourceColumn];
  const destination = board[destinationRow][destinationColumn];

  if (!pieceBelongsToPlayer(piece, player) || pieceBelongsToPlayer(destination, player)) {
    return null;
  }

  // Kings are never captured directly; checkmate ends the game before that.
  if (destination.toLowerCase() === "k") {
    return null;
  }

  const lowerPiece = piece.toLowerCase();
  const rowDifference = destinationRow - sourceRow;
  const columnDifference = destinationColumn - sourceColumn;
  const absoluteRow = Math.abs(rowDifference);
  const absoluteColumn = Math.abs(columnDifference);
  let valid = false;

  if (lowerPiece === "p") {
    const direction = player === "W" ? -1 : 1;
    const startingRow = player === "W" ? 6 : 1;

    if (
      columnDifference === 0 &&
      rowDifference === direction &&
      destination === "."
    ) {
      valid = true;
    } else if (
      sourceRow === startingRow &&
      columnDifference === 0 &&
      rowDifference === direction * 2 &&
      destination === "." &&
      board[sourceRow + direction][sourceColumn] === "."
    ) {
      valid = true;
    } else if (
      rowDifference === direction &&
      absoluteColumn === 1 &&
      isOpponentPiece(destination, player)
    ) {
      valid = true;
    }
  } else if (lowerPiece === "n") {
    valid =
      (absoluteRow === 2 && absoluteColumn === 1) ||
      (absoluteRow === 1 && absoluteColumn === 2);
  } else if (lowerPiece === "b") {
    valid = absoluteRow === absoluteColumn &&
      pathClear(board, sourceRow, sourceColumn, destinationRow, destinationColumn);
  } else if (lowerPiece === "r") {
    valid = (sourceRow === destinationRow || sourceColumn === destinationColumn) &&
      pathClear(board, sourceRow, sourceColumn, destinationRow, destinationColumn);
  } else if (lowerPiece === "q") {
    const straight = sourceRow === destinationRow || sourceColumn === destinationColumn;
    const diagonal = absoluteRow === absoluteColumn;
    valid = (straight || diagonal) &&
      pathClear(board, sourceRow, sourceColumn, destinationRow, destinationColumn);
  } else if (lowerPiece === "k") {
    valid =
      absoluteRow <= 1 &&
      absoluteColumn <= 1 &&
      !(absoluteRow === 0 && absoluteColumn === 0);

    if (!valid) {
      return getCastlingMove(
        board,
        sourceRow,
        sourceColumn,
        destinationRow,
        destinationColumn,
        player,
        flags,
      );
    }
  }

  if (!valid) {
    return null;
  }

  return {
    type: destination === "." ? "move" : "capture",
    sourceRow,
    sourceColumn,
    destinationRow,
    destinationColumn,
    capture: destination === "." ? null : destination,
  };
}

function applyMoveToBoard(board, move) {
  const nextBoard = cloneBoard(board);
  const piece = nextBoard[move.sourceRow][move.sourceColumn];

  nextBoard[move.destinationRow][move.destinationColumn] = piece;
  nextBoard[move.sourceRow][move.sourceColumn] = ".";

  if (move.type === "castle") {
    nextBoard[move.destinationRow][move.rookDestinationColumn] =
      nextBoard[move.destinationRow][move.rookSourceColumn];
    nextBoard[move.destinationRow][move.rookSourceColumn] = ".";
  }

  return nextBoard;
}

function getLegalMove(board, sourceRow, sourceColumn, destinationRow, destinationColumn, player, flags) {
  const move = getPseudoMove(
    board,
    sourceRow,
    sourceColumn,
    destinationRow,
    destinationColumn,
    player,
    flags,
  );

  if (!move) {
    return null;
  }

  const nextBoard = applyMoveToBoard(board, move);

  if (isInCheck(nextBoard, player)) {
    return null;
  }

  return move;
}

function getLegalMovesForPiece(board, row, column, player, flags) {
  const moves = [];

  for (let destinationRow = 0; destinationRow < BOARD_SIZE; destinationRow += 1) {
    for (let destinationColumn = 0; destinationColumn < BOARD_SIZE; destinationColumn += 1) {
      const move = getLegalMove(
        board,
        row,
        column,
        destinationRow,
        destinationColumn,
        player,
        flags,
      );

      if (move) {
        moves.push(move);
      }
    }
  }

  return moves;
}

function getAllLegalMoves(board, player, flags) {
  const moves = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      if (!pieceBelongsToPlayer(board[row][column], player)) {
        continue;
      }

      moves.push(...getLegalMovesForPiece(board, row, column, player, flags));
    }
  }

  return moves;
}

function updateCastlingFlags(piece, sourceRow, sourceColumn, destinationRow, destinationColumn, capturedPiece) {
  if (piece === "k") state.flags.whiteKingMoved = true;
  if (piece === "K") state.flags.blackKingMoved = true;

  if (piece === "r" && sourceRow === 7 && sourceColumn === 0) {
    state.flags.whiteRookLeftMoved = true;
  }
  if (piece === "r" && sourceRow === 7 && sourceColumn === 7) {
    state.flags.whiteRookRightMoved = true;
  }
  if (piece === "R" && sourceRow === 0 && sourceColumn === 0) {
    state.flags.blackRookLeftMoved = true;
  }
  if (piece === "R" && sourceRow === 0 && sourceColumn === 7) {
    state.flags.blackRookRightMoved = true;
  }

  if (capturedPiece === "r" && destinationRow === 7 && destinationColumn === 0) {
    state.flags.whiteRookLeftMoved = true;
  }
  if (capturedPiece === "r" && destinationRow === 7 && destinationColumn === 7) {
    state.flags.whiteRookRightMoved = true;
  }
  if (capturedPiece === "R" && destinationRow === 0 && destinationColumn === 0) {
    state.flags.blackRookLeftMoved = true;
  }
  if (capturedPiece === "R" && destinationRow === 0 && destinationColumn === 7) {
    state.flags.blackRookRightMoved = true;
  }
}

function moveDescription(piece, move, capturedPiece) {
  const pieceName = PIECE_NAMES[piece];
  const source = squareName(move.sourceRow, move.sourceColumn);
  const destination = squareName(move.destinationRow, move.destinationColumn);

  if (move.type === "castle") {
    return move.destinationColumn === 6 ? "castled kingside" : "castled queenside";
  }

  if (capturedPiece) {
    return `${pieceName} captured ${PIECE_NAMES[capturedPiece]} on ${destination}`;
  }

  return `${pieceName} moved ${source} to ${destination}`;
}

function checkGameStatus() {
  const legalMoves = getAllLegalMoves(state.board, state.currentPlayer, state.flags);
  const checked = isInCheck(state.board, state.currentPlayer);

  if (legalMoves.length === 0) {
    state.gameOver = true;
    state.selected = null;

    if (checked) {
      const winner = opponentOf(state.currentPlayer);
      state.status = "Checkmate";
      state.message = `Checkmate — ${playerLabel(winner)} wins.`;
      addLog(state.message);
    } else {
      state.status = "Stalemate";
      state.message = "Stalemate — the game is a draw.";
      addLog(state.message);
    }

    return;
  }

  if (checked) {
    state.status = "Check";
    state.message = `${playerLabel(state.currentPlayer)} is in check.`;
    addLog(`${playerLabel(state.currentPlayer)} is in check.`);
  } else {
    state.status = "In progress";
    state.message = `${playerLabel(state.currentPlayer)}'s turn.`;
  }
}

function finalizeMove(move, piece, capturedPiece) {
  state.pendingPromotion = null;
  state.selected = null;
  state.lastMove = {
    sourceRow: move.sourceRow,
    sourceColumn: move.sourceColumn,
    destinationRow: move.destinationRow,
    destinationColumn: move.destinationColumn,
  };
  state.moveNumber += 1;

  addLog(`${playerLabel(state.currentPlayer)} ${moveDescription(piece, move, capturedPiece)}.`);

  state.currentPlayer = opponentOf(state.currentPlayer);
  checkGameStatus();
  pushHistory();
  render();
  maybeScheduleComputerTurn();
}

function closePromotionDialog() {
  if (elements.promotionDialog.open) {
    elements.promotionDialog.close();
  }
}

function requestPromotion(move, piece, capturedPiece) {
  state.pendingPromotion = { move, piece, capturedPiece };
  state.message = `${playerLabel(state.currentPlayer)} must choose a promotion piece.`;
  render();

  if (typeof elements.promotionDialog.showModal === "function") {
    elements.promotionDialog.showModal();
  } else {
    promotePawn("q");
  }
}

function promotePawn(choice) {
  if (!state.pendingPromotion) {
    return;
  }

  const { move, piece, capturedPiece } = state.pendingPromotion;
  const normalizedChoice = ["q", "r", "b", "n"].includes(choice) ? choice : "q";
  const promotedPiece = state.currentPlayer === "W"
    ? normalizedChoice
    : normalizedChoice.toUpperCase();

  state.board[move.destinationRow][move.destinationColumn] = promotedPiece;
  addLog(`${playerLabel(state.currentPlayer)} promoted a pawn to ${PIECE_NAMES[promotedPiece]}.`);
  closePromotionDialog();
  finalizeMove(move, piece, capturedPiece);
}

function executeMove(move, options = {}) {
  const piece = state.board[move.sourceRow][move.sourceColumn];
  const capturedPiece =
    state.board[move.destinationRow][move.destinationColumn] === "."
      ? null
      : state.board[move.destinationRow][move.destinationColumn];

  updateCastlingFlags(
    piece,
    move.sourceRow,
    move.sourceColumn,
    move.destinationRow,
    move.destinationColumn,
    capturedPiece,
  );

  state.board = applyMoveToBoard(state.board, move);

  const promotionRow = state.currentPlayer === "W" ? 0 : 7;
  const isPromotion =
    piece.toLowerCase() === "p" &&
    move.destinationRow === promotionRow;

  if (isPromotion) {
    if (options.computerMove) {
      state.board[move.destinationRow][move.destinationColumn] =
        state.currentPlayer === "W" ? "q" : "Q";
      addLog(`${playerLabel(state.currentPlayer)} promoted a pawn to queen.`);
      finalizeMove(move, piece, capturedPiece);
    } else {
      requestPromotion(move, piece, capturedPiece);
    }

    return;
  }

  finalizeMove(move, piece, capturedPiece);
}

function handleCellClick(row, column) {
  if (
    !state.gameStarted ||
    state.gameOver ||
    state.botThinking ||
    state.pendingPromotion ||
    (state.gameMode === "computer" && state.currentPlayer === "B")
  ) {
    return;
  }

  const piece = state.board[row][column];

  if (!state.selected) {
    if (!pieceBelongsToPlayer(piece, state.currentPlayer)) {
      state.message = `Select one of ${playerLabel(state.currentPlayer)}'s pieces.`;
      render();
      return;
    }

    state.selected = { row, column };
    state.message = `${PIECE_NAMES[piece]} selected on ${squareName(row, column)}.`;
    render();
    return;
  }

  if (pieceBelongsToPlayer(piece, state.currentPlayer)) {
    state.selected = { row, column };
    state.message = `${PIECE_NAMES[piece]} selected on ${squareName(row, column)}.`;
    render();
    return;
  }

  const move = getLegalMove(
    state.board,
    state.selected.row,
    state.selected.column,
    row,
    column,
    state.currentPlayer,
    state.flags,
  );

  if (!move) {
    state.message = "That move is not legal.";
    render();
    return;
  }

  executeMove(move);
}

function simulateMoveForSafety(move, player) {
  const nextBoard = applyMoveToBoard(state.board, move);
  return !isSquareAttacked(
    nextBoard,
    move.destinationRow,
    move.destinationColumn,
    opponentOf(player),
  );
}

function chooseComputerMove(player) {
  const moves = getAllLegalMoves(state.board, player, state.flags);

  if (moves.length === 0) {
    return null;
  }

  const safeCapture = moves.find(
    (move) => move.capture && simulateMoveForSafety(move, player),
  );
  if (safeCapture) return safeCapture;

  const capture = moves.find((move) => move.capture);
  if (capture) return capture;

  const castle = moves.find((move) => move.type === "castle");
  if (castle) return castle;

  const forwardMove = moves.find((move) =>
    player === "B"
      ? move.destinationRow >= 4
      : move.destinationRow <= 3,
  );
  if (forwardMove) return forwardMove;

  return moves[Math.floor(Math.random() * moves.length)];
}

function maybeScheduleComputerTurn() {
  clearBotTimer();

  if (
    !state.gameStarted ||
    state.gameOver ||
    state.gameMode !== "computer" ||
    state.currentPlayer !== "B" ||
    state.pendingPromotion
  ) {
    return;
  }

  state.botThinking = true;
  state.message = "Computer is thinking…";
  render();

  botTimeout = window.setTimeout(() => {
    state.botThinking = false;
    const move = chooseComputerMove("B");

    if (!move) {
      checkGameStatus();
      pushHistory();
      render();
      return;
    }

    executeMove(move, { computerMove: true });
  }, 650);
}

function startNewGame(formData) {
  clearBotTimer();
  closePromotionDialog();

  const whiteName = String(formData.get("whitePlayerName") || "").trim() || "White";
  const gameMode = formData.get("gameMode") === "two-player"
    ? "two-player"
    : "computer";
  const blackInput = String(formData.get("blackPlayerName") || "").trim();
  const blackName = gameMode === "computer"
    ? "Computer"
    : blackInput || "Black";

  state = createState();
  state.players.W.name = whiteName;
  state.players.B.name = blackName;
  state.gameMode = gameMode;
  state.gameStarted = true;
  state.status = "In progress";
  state.message = `${whiteName}'s turn.`;
  addLog(`New game started: ${whiteName} vs ${blackName}.`);

  history = [];
  historyIndex = -1;
  pushHistory();
  render();
}

function resetBoard() {
  if (!state.gameStarted) {
    state = createState();
    history = [];
    historyIndex = -1;
    render();
    return;
  }

  const players = JSON.parse(JSON.stringify(state.players));
  const gameMode = state.gameMode;

  state = createState();
  state.players = players;
  state.gameMode = gameMode;
  state.gameStarted = true;
  state.status = "In progress";
  state.message = `${players.W.name}'s turn.`;
  addLog("Board reset to the starting position.");

  history = [];
  historyIndex = -1;
  pushHistory();
  render();
}

function saveGame() {
  if (!state.gameStarted) {
    state.message = "Start a game before saving.";
    render();
    return;
  }

  const payload = {
    state: snapshotState(),
    history,
    historyIndex,
    savedAt: new Date().toISOString(),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  state.message = "Game saved in this browser.";
  addLog("Game saved to browser storage.");
  render();
}

function loadGame() {
  const rawSave = localStorage.getItem(STORAGE_KEY);

  if (!rawSave) {
    state.message = "No saved browser game was found.";
    render();
    return;
  }

  try {
    const payload = JSON.parse(rawSave);

    if (!payload.state || !Array.isArray(payload.state.board)) {
      throw new Error("Invalid save data");
    }

    state = payload.state;
    state.botThinking = false;
    state.pendingPromotion = null;
    history = Array.isArray(payload.history)
      ? payload.history
      : [snapshotState()];
    historyIndex = Number.isInteger(payload.historyIndex)
      ? payload.historyIndex
      : history.length - 1;

    addLog("Saved game loaded from browser storage.");
    render();
    maybeScheduleComputerTurn();
  } catch {
    state.message = "The saved game is invalid and could not be loaded.";
    render();
  }
}

function undoMove() {
  if (historyIndex <= 0 || state.botThinking || state.pendingPromotion) {
    state.message = "No earlier move is available to undo.";
    render();
    return;
  }

  historyIndex -= 1;
  restoreSnapshot(history[historyIndex]);
  state.message = "Move undone.";
  render();
}

function redoMove() {
  if (
    historyIndex >= history.length - 1 ||
    state.botThinking ||
    state.pendingPromotion
  ) {
    state.message = "No later move is available to redo.";
    render();
    return;
  }

  historyIndex += 1;
  restoreSnapshot(history[historyIndex]);
  state.message = "Move redone.";
  render();
}

function legalTargetsForSelection() {
  if (!state.selected || !state.showHints) {
    return [];
  }

  return getLegalMovesForPiece(
    state.board,
    state.selected.row,
    state.selected.column,
    state.currentPlayer,
    state.flags,
  );
}

function renderBoard() {
  elements.board.replaceChildren();

  const legalMoves = legalTargetsForSelection();
  const legalTargetMap = new Map(
    legalMoves.map((move) => [
      `${move.destinationRow}-${move.destinationColumn}`,
      move,
    ]),
  );

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      const piece = state.board[row][column];
      const button = document.createElement("button");
      button.type = "button";
      button.className = `chess-cell ${(row + column) % 2 === 0 ? "light" : "dark"}`;
      button.setAttribute("role", "gridcell");

      const selected =
        state.selected &&
        state.selected.row === row &&
        state.selected.column === column;

      if (selected) {
        button.classList.add("selected");
      }

      const legalMove = legalTargetMap.get(`${row}-${column}`);

      if (legalMove) {
        button.classList.add(legalMove.capture ? "capture" : "legal");
      }

      const isLastMoveSquare =
        state.lastMove &&
        (
          (state.lastMove.sourceRow === row && state.lastMove.sourceColumn === column) ||
          (state.lastMove.destinationRow === row && state.lastMove.destinationColumn === column)
        );

      if (isLastMoveSquare) {
        button.classList.add("last-move");
      }

      if (piece !== ".") {
        const pieceSpan = document.createElement("span");
        pieceSpan.className = `chess-piece ${isWhitePiece(piece) ? "white-piece" : "black-piece"}`;
        pieceSpan.textContent = PIECE_SYMBOLS[piece];
        pieceSpan.setAttribute("aria-hidden", "true");
        button.append(pieceSpan);
      }

      const readablePiece = piece === "."
        ? "empty"
        : `${isWhitePiece(piece) ? "white" : "black"} ${PIECE_NAMES[piece]}`;

      button.setAttribute(
        "aria-label",
        `${squareName(row, column)}, ${readablePiece}${selected ? ", selected" : ""}`,
      );

      button.disabled =
        !state.gameStarted ||
        state.gameOver ||
        state.botThinking ||
        Boolean(state.pendingPromotion) ||
        (state.gameMode === "computer" && state.currentPlayer === "B");

      button.addEventListener("click", () => handleCellClick(row, column));
      elements.board.append(button);
    }
  }
}

function renderLog() {
  elements.gameLog.replaceChildren();

  if (state.logs.length === 0) {
    const item = document.createElement("li");
    item.className = "empty-log";
    item.textContent = "Game activity will appear here.";
    elements.gameLog.append(item);
    return;
  }

  [...state.logs].reverse().forEach((entry) => {
    const item = document.createElement("li");
    item.textContent = entry;
    elements.gameLog.append(item);
  });
}

function render() {
  renderBoard();
  renderLog();

  elements.whitePlayerLabel.textContent = state.players.W.name;
  elements.blackPlayerLabel.textContent = state.players.B.name;
  elements.moveMessage.textContent = state.message;
  elements.turnText.textContent = state.gameStarted && !state.gameOver
    ? playerLabel(state.currentPlayer)
    : "—";
  elements.checkText.textContent = state.status;
  elements.moveCount.textContent = String(state.moveNumber);

  if (!state.gameStarted) {
    elements.turnPill.textContent = "Start a game";
  } else if (state.gameOver) {
    elements.turnPill.textContent = state.status;
  } else if (state.botThinking) {
    elements.turnPill.textContent = "Computer thinking";
  } else {
    elements.turnPill.textContent = `${playerLabel(state.currentPlayer)}'s turn`;
  }

  elements.saveButton.disabled = !state.gameStarted || state.botThinking;
  elements.undoButton.disabled =
    historyIndex <= 0 || state.botThinking || Boolean(state.pendingPromotion);
  elements.redoButton.disabled =
    historyIndex >= history.length - 1 ||
    state.botThinking ||
    Boolean(state.pendingPromotion);
  elements.resetButton.disabled = state.botThinking;
  elements.hintButton.textContent = state.showHints ? "Hints On" : "Hints Off";
  elements.hintButton.setAttribute("aria-pressed", String(state.showHints));

  if (REPOSITORY_URL.trim()) {
    elements.repositoryButton.href = REPOSITORY_URL;
    elements.repositoryButton.hidden = false;
  } else {
    elements.repositoryButton.hidden = true;
  }
}

elements.gameMode.addEventListener("change", () => {
  elements.blackPlayerField.hidden =
    elements.gameMode.value !== "two-player";
});

elements.setupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startNewGame(new FormData(elements.setupForm));
});

elements.saveButton.addEventListener("click", saveGame);
elements.loadButton.addEventListener("click", loadGame);
elements.undoButton.addEventListener("click", undoMove);
elements.redoButton.addEventListener("click", redoMove);
elements.resetButton.addEventListener("click", resetBoard);

elements.hintButton.addEventListener("click", () => {
  state.showHints = !state.showHints;
  render();
});

elements.clearLogButton.addEventListener("click", () => {
  state.logs = [];
  renderLog();
});

elements.promotionDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
});

document.querySelectorAll("[data-promotion]").forEach((button) => {
  button.addEventListener("click", () => {
    promotePawn(button.dataset.promotion);
  });
});

document.querySelectorAll(".site-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".site-nav a").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
  });
});

render();
