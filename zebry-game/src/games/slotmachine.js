export function spin(pack) {
  return [0,1,2].map(() => pack[Math.floor(Math.random() * pack.length)]);
}
export function isWin(reel) {
  return reel[0] === reel[1] && reel[1] === reel[2];
}