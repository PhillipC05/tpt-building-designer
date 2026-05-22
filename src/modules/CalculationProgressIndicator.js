/**
 * TPT Building Designer - Calculation Progress Indication UI
 * Phase 19: User Feedback System
 * 
 * Progress tracking, calculation stages, status reporting,
 * real-time updates and visual feedback management
 */

class CalculationProgressIndicator {
  constructor() {
    this.activeCalculations = new Map();
    this.subscribers = [];
    this.totalCompleted = 0;
    this.totalFailed = 0;
  }

  startCalculation(id, name, totalStages = 1) {
    const calculation = {
      id,
      name,
      startTime: Date.now(),
      currentStage: 0,
      totalStages,
      progress: 0,
      status: 'RUNNING',
      messages: [],
      completed: false
    };
    
    this.activeCalculations.set(id, calculation);
    this.notifySubscribers();
    return id;
  }

  updateProgress(id, currentStage, message = '') {
    const calculation = this.activeCalculations.get(id);
    if (!calculation) return;

    calculation.currentStage = currentStage;
    calculation.progress = Math.round((currentStage / calculation.totalStages) * 100);
    
    if (message) {
      calculation.messages.push({
        timestamp: Date.now(),
        text: message
      });
    }

    this.notifySubscribers();
  }

  completeCalculation(id, result = {}) {
    const calculation = this.activeCalculations.get(id);
    if (!calculation) return;

    calculation.endTime = Date.now();
    calculation.duration = calculation.endTime - calculation.startTime;
    calculation.status = 'COMPLETED';
    calculation.progress = 100;
    calculation.result = result;
    calculation.completed = true;

    this.totalCompleted++;
    this.notifySubscribers();

    setTimeout(() => this.activeCalculations.delete(id), 5000);
  }

  failCalculation(id, error) {
    const calculation = this.activeCalculations.get(id);
    if (!calculation) return;

    calculation.endTime = Date.now();
    calculation.duration = calculation.endTime - calculation.startTime;
    calculation.status = 'FAILED';
    calculation.error = error;
    calculation.completed = true;

    this.totalFailed++;
    this.notifySubscribers();

    setTimeout(() => this.activeCalculations.delete(id), 10000);
  }

  getCalculationStatus(id) {
    return this.activeCalculations.get(id);
  }

  getAllActiveCalculations() {
    return Array.from(this.activeCalculations.values())
      .filter(c => !c.completed);
  }

  getRecentHistory(limit = 10) {
    return Array.from(this.activeCalculations.values())
      .filter(c => c.completed)
      .slice(-limit);
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notifySubscribers() {
    const status = this.getStatusSummary();
    this.subscribers.forEach(callback => callback(status));
  }

  getStatusSummary() {
    const active = this.getAllActiveCalculations();
    
    return {
      activeCount: active.length,
      totalCompleted: this.totalCompleted,
      totalFailed: this.totalFailed,
      calculations: Array.from(this.activeCalculations.values()),
      systemBusy: active.length > 0,
      overallProgress: active.length > 0 
        ? Math.round(active.reduce((sum, c) => sum + c.progress, 0) / active.length)
        : 100
    };
  }

  formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}min`;
  }

  renderConsoleStatus() {
    const status = this.getStatusSummary();
    
    if (status.activeCount === 0) {
      console.log('✅ System idle - No active calculations');
      return;
    }

    console.log(`\n🔄 ACTIVE CALCULATIONS: ${status.activeCount}`);
    console.log('═══════════════════════════════════════');
    
    status.calculations.forEach(calc => {
      const barLength = 20;
      const filled = Math.round((calc.progress / 100) * barLength);
      const bar = '█'.repeat(filled) + '░'.repeat(barLength - filled);
      
      console.log(` [${bar}] ${calc.progress}% | ${calc.name}`);
      
      if (calc.messages.length > 0) {
        const lastMessage = calc.messages[calc.messages.length - 1];
        console.log(`        └─ ${lastMessage.text}`);
      }
    });
    
    console.log(`\n Overall progress: ${status.overallProgress}%`);
  }

  async runWithProgress(name, stages, taskFunction) {
    const id = Math.random().toString(36).substr(2, 9);
    this.startCalculation(id, name, stages.length);
    
    try {
      const results = [];
      
      for (let i = 0; i < stages.length; i++) {
        this.updateProgress(id, i + 1, stages[i]);
        results.push(await taskFunction(i, stages[i]));
      }
      
      this.completeCalculation(id, { results });
      return results;
    } catch (error) {
      this.failCalculation(id, error.message);
      throw error;
    }
  }
}

export default CalculationProgressIndicator;