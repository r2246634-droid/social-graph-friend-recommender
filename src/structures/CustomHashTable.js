/**
 * Hash table with separate chaining and automatic resizing.
 * Expected lookup, insertion, and removal time is O(1).
 */
export class CustomHashTable {
  constructor(initialCapacity = 16) {
    this.buckets = Array.from({ length: Math.max(4, initialCapacity) }, () => []);
    this.count = 0;
  }

  /** @param {string|number} key */
  hash(key) {
    const text = String(key);
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % this.buckets.length;
  }

  /**
   * Inserts a key or replaces its value; resizes after crossing 75% load.
   * @param {string|number} key
   * @param {*} value
   * @returns {CustomHashTable}
   */
  set(key, value) {
    const bucket = this.buckets[this.hash(key)];
    const entry = bucket.find((item) => item.key === key);
    if (entry) {
      entry.value = value;
      return this;
    }
    bucket.push({ key, value });
    this.count += 1;
    if (this.count / this.buckets.length > 0.75) this.resize(this.buckets.length * 2);
    return this;
  }

  /** @param {string|number} key @returns {*} Stored value, or undefined. */
  get(key) {
    const entry = this.buckets[this.hash(key)].find((item) => item.key === key);
    return entry ? entry.value : undefined;
  }

  /** @param {string|number} key @returns {boolean} */
  has(key) {
    return this.buckets[this.hash(key)].some((entry) => entry.key === key);
  }

  /** @param {string|number} key @returns {boolean} Whether a key was removed. */
  delete(key) {
    const bucket = this.buckets[this.hash(key)];
    const index = bucket.findIndex((entry) => entry.key === key);
    if (index < 0) return false;
    bucket.splice(index, 1);
    this.count -= 1;
    return true;
  }

  get size() {
    return this.count;
  }

  /** Iterates over stored key/value pairs. @yields {[string|number, *]} */
  *entries() {
    for (const bucket of this.buckets) {
      for (const entry of bucket) yield [entry.key, entry.value];
    }
  }

  /** Iterates over stored values. @yields {*} */
  *values() {
    for (const [, value] of this.entries()) yield value;
  }

  /** Rebuilds the buckets at a new capacity without losing entries. */
  resize(capacity) {
    const previous = [...this.entries()];
    this.buckets = Array.from({ length: capacity }, () => []);
    this.count = 0;
    for (const [key, value] of previous) this.set(key, value);
  }
}
