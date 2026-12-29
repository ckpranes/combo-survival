const STORAGE_KEY = 'comboSurvivalSaveData';

/**
 * Persists high score, best combo, and completed levels in localStorage.
 */
export class SaveSystem {
  constructor() {
    this.data = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          highScore: Number(parsed.highScore) || 0,
          bestCombo: Number(parsed.bestCombo) || 0,
          completedLevels: Array.isArray(parsed.completedLevels)
            ? parsed.completedLevels
            : [],
        };
      }
    } catch {
      // Fallback to default save state if storage is unavailable
    }

    return {
      highScore: Number(localStorage.getItem('comboSurvivalHighScore') || 0),
      bestCombo: 0,
      completedLevels: [],
    };
  }

  _persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      localStorage.setItem('comboSurvivalHighScore', String(this.data.highScore));
    } catch {
      // Ignore storage quota errors
    }
  }

  /**
   * Records a finished run and updates bests / completed levels.
   * @param {{ score: number, bestCombo: number, completedLevelId?: string | null }} result
   * @returns {boolean} True if a new high score or best combo was set
   */
  recordRun({ score, bestCombo, completedLevelId = null }) {
    let isNewRecord = false;

    if (score > this.data.highScore) {
      this.data.highScore = score;
      isNewRecord = true;
    }
    if (bestCombo > this.data.bestCombo) {
      this.data.bestCombo = bestCombo;
      isNewRecord = true;
    }
    if (completedLevelId && !this.data.completedLevels.includes(completedLevelId)) {
      this.data.completedLevels.push(completedLevelId);
    }

    this._persist();
    return isNewRecord;
  }

  getHighScore() {
    return this.data.highScore;
  }

  getBestCombo() {
    return this.data.bestCombo;
  }

  getCompletedLevels() {
    return [...this.data.completedLevels];
  }
}
