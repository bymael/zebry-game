const RANKS = ['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const SUITS = ['♠','♥','♦','♣'];

export function newDeck() {
  const d = [];
  for (const s of SUITS) for (const r of RANKS) d.push({ r, s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

/** Évalue 5 cartes → score comparable. Plus grand = meilleur. */
export function evaluate5(cards) {
  const vals = cards.map(c => RANKS.indexOf(c.r) + 2).sort((a, b) => b - a);
  const isFlush = cards.every(c => c.s === cards[0].s);
  const uniq = [...new Set(vals)];
  const isStraight = uniq.length === 5 && (uniq[0] - uniq[4] === 4 || (uniq[0] === 14 && uniq[1] === 5));

  const counts = {};
  for (const v of vals) counts[v] = (counts[v] || 0) + 1;
  const groups = Object.entries(counts).map(([v, n]) => [Number(v), n]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  // Catégories : 8=quinte flush, 7=carré, 6=full, 5=couleur, 4=quinte, 3=brelan, 2=deux paires, 1=paire, 0=hauteur
  if (isFlush && isStraight) return [8, ...vals];
  if (groups[0][1] === 4) return [7, groups[0][0], groups[1][0]];
  if (groups[0][1] === 3 && groups[1][1] === 2) return [6, groups[0][0], groups[1][0]];
  if (isFlush) return [5, ...vals];
  if (isStraight) return [4, ...vals];
  if (groups[0][1] === 3) return [3, groups[0][0], ...groups.slice(1).map(g => g[0])];
  if (groups[0][1] === 2 && groups[1][1] === 2) return [2, groups[0][0], groups[1][0], groups[2][0]];
  if (groups[0][1] === 2) return [1, groups[0][0], ...groups.slice(1).map(g => g[0])];
  return [0, ...vals];
}

/** Compare deux scores → 1 si a gagne, -1 si b gagne, 0 égalité. */
export function compare(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

/** Meilleure main de 5 cartes parmi 7. */
export function best5(cards) {
  let best = null;
  const n = cards.length;
  for (let a = 0; a < n; a++)
  for (let b = a + 1; b < n; b++)
  for (let c = b + 1; c < n; c++)
  for (let d = c + 1; d < n; d++)
  for (let e = d + 1; e < n; e++) {
    const hand = [cards[a], cards[b], cards[c], cards[d], cards[e]];
    const score = evaluate5(hand);
    if (!best || compare(score, best.score) > 0) best = { score, hand };
  }
  return best;
}

export const HAND_NAMES = ['Hauteur','Paire','Deux paires','Brelan','Quinte','Couleur','Full','Carré','Quinte flush'];
export function handName(score) { return HAND_NAMES[score[0]]; }