import { CustomHashTable } from "./CustomHashTable.js";

/**
 * Set backed by the project's custom hash table.
 * Membership checks and updates are O(1) on average.
 */
export class CustomSet {
  constructor(values = []) {
    this.table = new CustomHashTable();
    for (const value of values) this.add(value);
  }

  /** Adds a value if absent. @param {string|number} value @returns {CustomSet} */
  add(value) {
    this.table.set(value, true);
    return this;
  }

  /** Checks membership in expected O(1) time. @param {string|number} value @returns {boolean} */
  has(value) {
    return this.table.has(value);
  }

  /** Removes a value if present. @param {string|number} value @returns {boolean} */
  delete(value) {
    return this.table.delete(value);
  }

  get size() {
    return this.table.size;
  }

  /** Iterates over set members. @yields {string|number} */
  *values() {
    for (const [key] of this.table.entries()) yield key;
  }

  /** Returns a copy of the members as an array. */
  toArray() {
    return [...this.table.entries()].map(([key]) => key);
  }

  /** Allows the set to be consumed by `for...of`. */
  [Symbol.iterator]() {
    return this.toArray()[Symbol.iterator]();
  }
}
