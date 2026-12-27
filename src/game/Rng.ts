export class Rng {
  private state: number

  constructor(seed = 123456789) {
    this.state = seed >>> 0 || 1
  }

  next(): number {
    let x = this.state
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.state = x >>> 0
    return this.state / 0xffffffff
  }

  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length) % arr.length]
  }
}
