const AUDIO_STORAGE_KEY = 'cyberdefenders_audio_v1';

const DEFAULT_AUDIO = {
  sfxVolume: 70,   // 0..100
  musicVolume: 50  // 0..100
};

// Индивидуальный баланс громкости (0..1) и длительности (в секундах) для каждого звука.
// Если какой-то файл покажется громким/тихим или длинным — просто подправь цифры здесь.
const SFX_CONFIG = {
  click:   { file: 'click.mp3',      volume: 0.75, maxDuration: 0.4 },
  select:  { file: 'select.mp3',     volume: 0.75, maxDuration: 0.5 },
  locked:  { file: 'error.mp3',      volume: 0.45, maxDuration: 0.45 },
  warning: { file: 'warning.mp3',    volume: 0.65, maxDuration: 1.4 },
  ideal:   { file: 'ideal.mp3',      volume: 0.85, maxDuration: 1.8 },
  partial: { file: 'partial.mp3',    volume: 0.8,  maxDuration: 1.5 },
  error:   { file: 'error.mp3',      volume: 0.8,  maxDuration: 1.5 },
  skill:   { file: 'skill.mp3',      volume: 0.85, maxDuration: 1.8 },
  levelUp: { file: 'level%20up.mp3', volume: 0.9,  maxDuration: 2.2 },
  victory: { file: 'victory.mp3',    volume: 0.85, maxDuration: null, loop: true },
  defeat:  { file: 'defeat.mp3',     volume: 0.8,  maxDuration: null, loop: true }
};

// Коэффициент для фоновой музыки, чтобы она не перекрикивала эффекты на 100%
const BGM_BALANCE = 0.65;

class SoundManager {
  constructor() {
    this.settings = this.loadSettings();
    this.unlocked = false;
    this.bgm = null;
    this.activeSfx = new Set();

    if (typeof window !== 'undefined') {
      // Фоновая музыка из public/assets/bgm.mp3
      this.bgm = new Audio('./assets/bgm.mp3');
      this.bgm.loop = true;
      this.bgm.preload = 'auto';
      this.bgm.volume = this.getEffectiveMusicVolume();

      // Предзагрузка звуковых эффектов из public/assets/sounds/
      this.preloadSfx();

      // Разблокируем аудио при первом клике/тапе
      const unlock = () => {
        this.unlock();
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }
  }

  preloadSfx() {
    const loadedFiles = new Set();
    Object.values(SFX_CONFIG).forEach(({ file }) => {
      if (loadedFiles.has(file)) return;
      loadedFiles.add(file);
      const audio = new Audio(`./assets/sounds/${file}`);
      audio.preload = 'auto';
    });
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_AUDIO };
      const parsed = JSON.parse(raw);
      return {
        sfxVolume: Number.isFinite(parsed.sfxVolume) ? parsed.sfxVolume : DEFAULT_AUDIO.sfxVolume,
        musicVolume: Number.isFinite(parsed.musicVolume) ? parsed.musicVolume : DEFAULT_AUDIO.musicVolume
      };
    } catch {
      return { ...DEFAULT_AUDIO };
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Игнорируем ограничения приватного режима
    }
  }

  getSettings() {
    return { ...this.settings };
  }

  getEffectiveMusicVolume() {
    return Math.max(0, Math.min(1, (this.settings.musicVolume / 100) * BGM_BALANCE));
  }

  unlock() {
    this.unlocked = true;
    if (this.settings.musicVolume > 0) {
      this.startMusic();
    }
  }

  setSfxVolume(value) {
    this.settings.sfxVolume = Math.max(0, Math.min(100, Number(value) || 0));
    this.saveSettings();
  }

  setMusicVolume(value) {
    this.settings.musicVolume = Math.max(0, Math.min(100, Number(value) || 0));
    this.saveSettings();

    if (this.bgm) {
      this.bgm.volume = this.getEffectiveMusicVolume();
    }

    if (this.settings.musicVolume === 0) {
      this.stopMusic();
    } else if (this.unlocked) {
      this.startMusic();
    }
  }

  startMusic() {
    if (!this.bgm || this.settings.musicVolume <= 0) return;
    this.bgm.volume = this.getEffectiveMusicVolume();
    if (this.bgm.paused) {
      this.bgm.play().catch(() => {});
    }
  }

  stopMusic() {
    if (!this.bgm) return;
    this.bgm.pause();
  }

  // Плавное затухание звука перед остановкой
  fadeOutAndStop(audio, fadeMs = 250) {
    if (!audio || audio.paused) return;
    const startVol = audio.volume;
    const steps = 10;
    const stepTime = fadeMs / steps;
    let currentStep = 0;

    const fadeTimer = setInterval(() => {
      currentStep += 1;
      const nextVol = startVol * (1 - currentStep / steps);
      audio.volume = Math.max(0, nextVol);

      if (currentStep >= steps) {
        clearInterval(fadeTimer);
        audio.pause();
        audio.currentTime = 0;
        this.activeSfx.delete(audio);
      }
    }, stepTime);
  }

  stopAllSfx() {
    this.activeSfx.forEach((audio) => {
      if (audio._stopTimer) clearTimeout(audio._stopTimer);
      audio.pause();
      audio.currentTime = 0;
    });
    this.activeSfx.clear();
  }

  playSfx(name) {
    const masterVol = this.settings.sfxVolume / 100;
    if (masterVol <= 0) return;

    const cfg = SFX_CONFIG[name];
    if (!cfg) return;

    const audio = new Audio(`./assets/sounds/${cfg.file}`);
    audio.volume = Math.max(0, Math.min(1, masterVol * cfg.volume));
    audio.loop = Boolean(cfg.loop);
    this.activeSfx.add(audio);

    audio.addEventListener('ended', () => {
      if (audio._stopTimer) clearTimeout(audio._stopTimer);
      this.activeSfx.delete(audio);
    });

    audio.play().catch(() => {
      this.activeSfx.delete(audio);
    });

    // Если звук длиннее maxDuration — мягко уводим его в тишину
    if (cfg.maxDuration && cfg.maxDuration > 0) {
      const fadeMs = Math.min(280, cfg.maxDuration * 250);
      const delayMs = Math.max(50, cfg.maxDuration * 1000 - fadeMs);
      audio._stopTimer = setTimeout(() => {
        this.fadeOutAndStop(audio, fadeMs);
      }, delayMs);
    }
  }
}

export const soundManager = new SoundManager();