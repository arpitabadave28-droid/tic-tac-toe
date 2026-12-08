const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const cells = Array.from(document.querySelectorAll(".cell"));
const statusEl = document.getElementById("status");
const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");
const labelOEl = document.getElementById("label-o");
const modeBtns = Array.from(document.querySelectorAll(".mode-btn"));
const newRoundBtn = document.getElementById("new-round-btn");
const resetScoreBtn = document.getElementById("reset-score-btn");

const state = {
  board: Array(9).fill(null),
  currentPlayer: "X",
  mode: "pvp", // "pvp" | "ai"
  gameOver: false,
  aiThinking: false,
  scores: { X: 0, O: 0, draw: 0 },
};

let aiTimeoutId = null;

function findWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function isBoardFull(board) {
  return board.every((cell) => cell !== null);
}

function minimax(board, depth, isMaximizing) {
  const result = findWinner(board);
  if (result) {
    return result.winner === "O" ? 10 - depth : depth - 10;
  }
  if (isBoardFull(board)) {
    return 0;
  }

  let bestScore = isMaximizing ? -Infinity : Infinity;
  const mark = isMaximizing ? "O" : "X";

  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = mark;
    const score = minimax(board, depth + 1, !isMaximizing);
    board[i] = null;
    bestScore = isMaximizing
      ? Math.max(bestScore, score)
      : Math.min(bestScore, score);
  }
  return bestScore;
}

function pickBestMove(board) {
  let bestScore = -Infinity;
  let bestMove = -1;

  for (let i = 0; i < 9; i++) {
    if (board[i] !== null) continue;
    board[i] = "O";
    const score = minimax(board, 0, false);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

function render(winLine = null) {
  cells.forEach((cell, idx) => {
    const val = state.board[idx];
    cell.textContent = val ?? "";
    cell.className = "cell";
    if (val) cell.classList.add(val.toLowerCase());
    if (winLine && winLine.includes(idx)) cell.classList.add("win");
    cell.disabled = state.gameOver || state.aiThinking || val !== null;
  });

  scoreXEl.textContent = state.scores.X;
  scoreOEl.textContent = state.scores.O;
  scoreDrawEl.textContent = state.scores.draw;
  labelOEl.textContent = state.mode === "ai" ? "AI (O)" : "Player O";
}

function applyMove(index) {
  if (state.gameOver || state.board[index] !== null) return;

  state.board[index] = state.currentPlayer;
  const win = findWinner(state.board);

  if (win) {
    state.gameOver = true;
    state.scores[win.winner] += 1;
    const winnerLabel =
      state.mode === "ai" && win.winner === "O"
        ? "AI (O)"
        : `Player ${win.winner}`;
    statusEl.textContent = `${winnerLabel} wins!`;
    render(win.line);
    return;
  }

  if (isBoardFull(state.board)) {
    state.gameOver = true;
    state.scores.draw += 1;
    statusEl.textContent = "It's a draw!";
    render();
    return;
  }

  state.currentPlayer = state.currentPlayer === "X" ? "O" : "X";

  if (state.mode === "ai" && state.currentPlayer === "O") {
    state.aiThinking = true;
    statusEl.textContent = "AI is thinking...";
    render();
    aiTimeoutId = setTimeout(() => {
      state.aiThinking = false;
      const move = pickBestMove(state.board);
      if (move !== -1) applyMove(move);
    }, 220);
    return;
  }

  statusEl.textContent =
    state.mode === "ai" ? "Your turn (X)" : `Player ${state.currentPlayer}'s turn`;
  render();
}

function startNewRound() {
  if (aiTimeoutId !== null) {
    clearTimeout(aiTimeoutId);
    aiTimeoutId = null;
  }
  state.board = Array(9).fill(null);
  state.currentPlayer = "X";
  state.gameOver = false;
  state.aiThinking = false;
  statusEl.textContent = state.mode === "ai" ? "Your turn (X)" : "Player X's turn";
  render();
}

function resetScores() {
  state.scores = { X: 0, O: 0, draw: 0 };
  startNewRound();
}

function setMode(nextMode) {
  if (state.mode === nextMode) return;
  state.mode = nextMode;
  modeBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === nextMode);
  });
  resetScores();
}

cells.forEach((cell) => {
  cell.addEventListener("click", () => {
    if (state.aiThinking) return;
    applyMove(Number(cell.dataset.index));
  });
});

modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

newRoundBtn.addEventListener("click", startNewRound);
resetScoreBtn.addEventListener("click", resetScores);

render();
