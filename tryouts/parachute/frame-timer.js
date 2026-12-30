/** Keeps the time of every picture and tells how smooth it was. All answers are pictures per second. */
export class FrameTimer {
  constructor() {
    this.times = [];
  }

  add(milliseconds) {
    this.times.push(milliseconds);
  }

  /** The last half second or so. */
  now() {
    return this.#rate(this.times.slice(-30));
  }

  /** The slowest twentieth of all pictures. That is what the eye sees as jerks. */
  slowest() {
    const slow = this.times.toSorted((a, b) => b - a).slice(0, Math.ceil(this.times.length / 20));
    return this.#rate(slow);
  }

  result() {
    return { average: this.#rate(this.times), slow: this.slowest() };
  }

  #rate(times) {
    const sum = times.reduce((total, time) => total + time, 0);
    return sum > 0 ? Math.round((times.length * 1000) / sum) : 0;
  }
}
