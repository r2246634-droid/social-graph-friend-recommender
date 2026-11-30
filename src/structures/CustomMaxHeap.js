/**
 * Comparator-driven binary max heap.
 * The comparator must return a positive number when the first value has
 * higher priority. Push and pop both take O(log n).
 */
export class CustomMaxHeap {
  constructor(compare = (left, right) => left - right) {
    this.items = [];
    this.compare = compare;
  }

  get size() {
    return this.items.length;
  }

  /** Returns the highest-priority item without removing it. */
  peek() {
    return this.items[0];
  }

  /** Adds an item and restores the heap invariant. @param {*} value */
  push(value) {
    this.items.push(value);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[index], this.items[parent]) <= 0) break;
      [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
      index = parent;
    }
  }

  /** Removes and returns the highest-priority item. */
  pop() {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  /** Restores the heap invariant downwards from a given index. */
  siftDown(start) {
    let index = start;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      let highest = index;
      if (left < this.items.length && this.compare(this.items[left], this.items[highest]) > 0) highest = left;
      if (right < this.items.length && this.compare(this.items[right], this.items[highest]) > 0) highest = right;
      if (highest === index) return;
      [this.items[index], this.items[highest]] = [this.items[highest], this.items[index]];
      index = highest;
    }
  }
}
