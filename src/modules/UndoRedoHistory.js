/**
 * TPT Building Designer - Undo / Redo History System
 * Phase 20: Transactional State Management
 * 
 * Complete state tracking, transaction management,
 * history stack handling, snapshot management and state reversion
 */

class UndoRedoHistory {
  constructor(maxHistoryLength = 100) {
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistoryLength = maxHistoryLength;
    this.activeTransaction = null;
    this.subscribers = [];
    this.isRestoring = false;
    this.currentStateId = 0;
  }

  /**
   * Create a state snapshot and add to history
   */
  saveState(state, description = '') {
    if (this.isRestoring) return;
    
    if (this.activeTransaction) {
      this.activeTransaction.changes.push({ state, description });
      return;
    }

    const snapshot = {
      id: ++this.currentStateId,
      timestamp: Date.now(),
      state: JSON.parse(JSON.stringify(state)),
      description
    };

    this.undoStack.push(snapshot);
    this.redoStack = [];

    if (this.undoStack.length > this.maxHistoryLength) {
      this.undoStack.shift();
    }

    this.notifySubscribers();
  }

  /**
   * Start a transaction group for multiple changes
   */
  startTransaction(description) {
    this.activeTransaction = {
      description,
      startTime: Date.now(),
      changes: []
    };
  }

  /**
   * Commit transaction as single history entry
   */
  commitTransaction() {
    if (!this.activeTransaction) return;

    if (this.activeTransaction.changes.length > 0) {
      const finalState = this.activeTransaction.changes[this.activeTransaction.changes.length - 1].state;
      
      const snapshot = {
        id: ++this.currentStateId,
        timestamp: Date.now(),
        state: JSON.parse(JSON.stringify(finalState)),
        description: this.activeTransaction.description,
        changeCount: this.activeTransaction.changes.length
      };

      this.undoStack.push(snapshot);
      this.redoStack = [];

      if (this.undoStack.length > this.maxHistoryLength) {
        this.undoStack.shift();
      }
    }

    this.activeTransaction = null;
    this.notifySubscribers();
  }

  /**
   * Cancel active transaction
   */
  rollbackTransaction() {
    if (!this.activeTransaction) return null;
    
    const changes = this.activeTransaction.changes;
    this.activeTransaction = null;
    
    return changes;
  }

  /**
   * Perform undo operation
   */
  undo() {
    if (!this.canUndo()) return null;

    this.isRestoring = true;
    const snapshot = this.undoStack.pop();
    this.redoStack.push(snapshot);
    
    this.notifySubscribers();
    this.isRestoring = false;

    return JSON.parse(JSON.stringify(snapshot.state));
  }

  /**
   * Perform redo operation
   */
  redo() {
    if (!this.canRedo()) return null;

    this.isRestoring = true;
    const snapshot = this.redoStack.pop();
    this.undoStack.push(snapshot);
    
    this.notifySubscribers();
    this.isRestoring = false;

    return JSON.parse(JSON.stringify(snapshot.state));
  }

  canUndo() {
    return this.undoStack.length > 0 && !this.isRestoring;
  }

  canRedo() {
    return this.redoStack.length > 0 && !this.isRestoring;
  }

  getUndoDescription() {
    return this.canUndo() ? this.undoStack[this.undoStack.length - 1].description : null;
  }

  getRedoDescription() {
    return this.canRedo() ? this.redoStack[this.redoStack.length - 1].description : null;
  }

  /**
   * Jump to specific history point
   */
  goToState(stateId) {
    const undoIndex = this.undoStack.findIndex(s => s.id === stateId);
    const redoIndex = this.redoStack.findIndex(s => s.id === stateId);

    if (undoIndex !== -1) {
      const steps = this.undoStack.length - undoIndex - 1;
      for (let i = 0; i < steps; i++) {
        this.redoStack.push(this.undoStack.pop());
      }
    } else if (redoIndex !== -1) {
      const steps = this.redoStack.length - redoIndex;
      for (let i = 0; i < steps; i++) {
        this.undoStack.push(this.redoStack.pop());
      }
    }

    this.notifySubscribers();
    return this.getCurrentState();
  }

  getCurrentState() {
    return this.undoStack.length > 0 
      ? JSON.parse(JSON.stringify(this.undoStack[this.undoStack.length - 1].state)) 
      : null;
  }

  getHistory() {
    return [
      ...this.undoStack.map(s => ({ ...s, type: 'undo' })),
      ...[...this.redoStack].reverse().map(s => ({ ...s, type: 'redo' }))
    ];
  }

  clearHistory() {
    this.undoStack = [];
    this.redoStack = [];
    this.activeTransaction = null;
    this.currentStateId = 0;
    this.notifySubscribers();
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notifySubscribers() {
    const status = this.getStatus();
    this.subscribers.forEach(callback => callback(status));
  }

  getStatus() {
    return {
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length,
      maxHistory: this.maxHistoryLength,
      undoDescription: this.getUndoDescription(),
      redoDescription: this.getRedoDescription(),
      hasActiveTransaction: this.activeTransaction !== null,
      currentStateId: this.currentStateId
    };
  }

  /**
   * Create a wrapper for automatic transaction handling
   */
  async withTransaction(description, operation) {
    this.startTransaction(description);
    try {
      const result = await operation();
      this.commitTransaction();
      return result;
    } catch (error) {
      this.rollbackTransaction();
      throw error;
    }
  }
}

export default UndoRedoHistory;