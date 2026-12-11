const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

export function spin() { return Math.floor(Math.random() * 37); }
export function isRed(n) { return RED.has(n); }

/** Renvoie le multiplicateur total (1 = push, 0 = perdu, 2 = x2, etc.). */
export function payout(choice, result) {
  const c = choice.toLowerCase();
  if (c === 'rouge') return isRed(result) ? 2 : 0;
  if (c === 'noir') return result !== 0 && !isRed(result) ? 2 : 0;
  if (c === 'pair') return result !== 0 && result % 2 === 0 ? 2 : 0;
  if (c === 'impair') return result % 2 === 1 ? 2 : 0;
  if (c === '1st') return result >= 1 && result <= 12 ? 3 : 0;
  if (c === '2nd') return result >= 13 && result <= 24 ? 3 : 0;
  if (c === '3rd') return result >= 25 && result <= 36 ? 3 : 0;
  const n = Number(c);
  if (!Number.isNaN(n) && n === result) return 36;
  return 0;
}