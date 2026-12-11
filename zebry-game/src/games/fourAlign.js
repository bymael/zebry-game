export const ROWS = 6;
export const COLS = 7;

export function newBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0)); // 0 vide, 1 joueur, 2 bot
}

/** Renvoie la ligne où la pièce tombe, ou -1 si colonne pleine. */
export function drop(board, col, player) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) { board[r][col] = player; return r; }
  }
  return -1;
}

/** Vérifie s'il y a 4 alignés pour `player`. */
export function checkWin(board, player) {
  const dirs = [[0,1],[1,0],[1,1],[1,-1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== player) continue;
      for (const [dr, dc] of dirs) {
        let k = 1;
        while (k < 4) {
          const nr = r + dr * k, nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) break;
          if (board[nr][nc] !== player) break;
          k++;
        }
        if (k === 4) return true;
      }
    }
  }
  return false;
}

export function isFull(board) {
  return board[0].every(v => v !== 0);
}

/** Bot simple : gagne si possible, bloque sinon, sinon joue au centre. */
export function botMove(board) {
  // 1. Gagner
  for (let c = 0; c < COLS; c++) {
    const clone = board.map(r => [...r]);
    if (drop(clone, c, 2) !== -1 && checkWin(clone, 2)) return c;
  }
  // 2. Bloquer
  for (let c = 0; c < COLS; c++) {
    const clone = board.map(r => [...r]);
    if (drop(clone, c, 1) !== -1 && checkWin(clone, 1)) return c;
  }
  // 3. Centre puis alentours
  const order = [3, 2, 4, 1, 5, 0, 6];
  for (const c of order) if (board[0][c] === 0) return c;
  return -1;
}

/** Rendu texte (emoji) pour l'affichage Discord. */
export function render(board) {
  const cell = v => v === 1 ? '🔴' : v === 2 ? '🟡' : '⚫';
  const header = '1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣';
  return [header, ...board.map(row => row.map(cell).join(''))].join('\n');
}