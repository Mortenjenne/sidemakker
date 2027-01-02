/** The metres to write along a wall: every whole one, and where it ends. The length is in centimetres. */
export function metresAlong(length: number) {
  const whole = Array.from({ length: Math.floor(length / 100) + 1 }, (_, i) => i * 100);
  // One so near the end would be written on top of it.
  const marks = [...whole.filter((at) => length - at >= 50), length];
  return marks.map((at) => ({ metres: at / 100, share: at / length, isLast: at === length }));
}
