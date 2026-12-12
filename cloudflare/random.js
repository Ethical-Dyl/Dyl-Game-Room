// The local games only use randomBytes(n).toString('hex') and randomInt(min?, max).
export function randomBytes(count) {
  const bytes = crypto.getRandomValues(new Uint8Array(count));
  return {toString: () => Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')};
}

export function randomInt(min, max) {
  if (max === undefined) { max = min; min = 0; }
  const range = max - min, bound = 2 ** 32 - (2 ** 32 % range);
  const sample = new Uint32Array(1);
  do { crypto.getRandomValues(sample); } while (sample[0] >= bound);
  return min + sample[0] % range;
}
