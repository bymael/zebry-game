export function generateGrid(size = 5, bombs = 5) {
  const grid = Array.from({ length: size }, () => Array(size).fill(0));
  let placed = 0;
  while (placed < bombs) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (grid[r][c] === 0) { grid[r][c] = 1; placed++; }
  }
  return grid;
}