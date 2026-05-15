// Undo/Redo history stack
export class History {
  constructor(maxSize = 50) {
    this.stack = [];
    this.cursor = -1;
    this.maxSize = maxSize;
  }

  push(state) {
    // Drop redo future
    this.stack = this.stack.slice(0, this.cursor + 1);
    this.stack.push(JSON.stringify(state));
    if (this.stack.length > this.maxSize) {
      this.stack.shift();
    }
    this.cursor = this.stack.length - 1;
  }

  undo() {
    if (!this.canUndo()) return null;
    this.cursor--;
    return JSON.parse(this.stack[this.cursor]);
  }

  redo() {
    if (!this.canRedo()) return null;
    this.cursor++;
    return JSON.parse(this.stack[this.cursor]);
  }

  canUndo() { return this.cursor > 0; }
  canRedo() { return this.cursor < this.stack.length - 1; }

  clear() {
    this.stack = [];
    this.cursor = -1;
  }
}
