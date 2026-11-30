/**
 * Array-backed FIFO queue with amortized O(1) enqueue and dequeue.
 */
export class CustomQueue {
  constructor() {
    this.items = [];
    this.head = 0;
  }

  /** Appends an item to the back of the queue. @param {*} value */
  enqueue(value) {
    this.items.push(value);
  }

  /** Removes and returns the oldest item, or undefined when empty. */
  dequeue() {
    if (this.isEmpty()) return undefined;
    const value = this.items[this.head];
    this.head += 1;
    if (this.head > 64 && this.head * 2 >= this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return value;
  }

  /** Returns whether the queue contains no pending items. */
  isEmpty() {
    return this.head >= this.items.length;
  }

  get size() {
    return this.items.length - this.head;
  }
}
