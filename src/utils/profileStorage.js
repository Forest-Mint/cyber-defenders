const STORAGE_KEY = 'cyberdefenders_profile_v1';
export const XP_PER_LEVEL = 500;

export const ACHIEVEMENTS_DB = [
  {
    id: 'first_win',
    title: 'ПЕРВЫЙ РУБЕЖ',
    desc: 'Одержать первую победу в режиме «Тренировка»'
  },
  {
    id: 'flawless',
    title: 'НЕПРОБИВАЕМЫЙ ФАЕРВОЛ',
    desc: 'Победить без единой ошибки за всю партию'
  },
  {
    id: 'ideal_master',
    title: 'ТОЧНЫЙ РАСЧЁТ',
    desc: 'Выполнить минимум 4 идеальные защиты за одну игру'
  },
  {
    id: 'quiz_master',
    title: 'КИБЕР-ЭРУДИТ',
    desc: 'Правильно решить минимум 2 «Задачи» за одну партию'
  },
  {
    id: 'high_score',
    title: 'ЭЛИТНЫЙ АГЕНТ',
    desc: 'Набрать 1000 или более итоговых очков за партию'
  },
  {
    id: 'survivor',
    title: 'НА ВОЛОСКЕ',
    desc: 'Одержать победу, когда осталось 3 HP или меньше'
  },
  {
    id: 'resource_hoarder',
    title: 'СТРАТЕГИЧЕСКИЙ ЗАПАС',
    desc: 'Закончить победную партию с 6+ единицами ресурсов'
  },
  {
    id: 'veteran',
    title: 'ВЕТЕРАН СЕТИ',
    desc: 'Сыграть 5 полных партий'
  },
  {
    id: 'level_5',
    title: 'ДОПУСК УРОВНЯ 5',
    desc: 'Достичь 5-го уровня допуска'
  }
];

export const DEFAULT_PROFILE = {
  nickname: 'Agent_01',
  school: 'Школа №123',
  avatar: null,
  xp: 0,
  gamesPlayed: 0,
  wins: 0,
  bestScore: 0,
  unlockedAchievements: []
};

export function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : []
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Не удалось сохранить профиль в localStorage:', err);
  }
  return profile;
}

export function getLevelInfo(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const percent = Math.min(100, Math.round((currentLevelXp / XP_PER_LEVEL) * 100));
  return {
    level,
    currentLevelXp,
    nextLevelXp: XP_PER_LEVEL,
    percent
  };
}

export function updateProfileDetails({ nickname, school, avatar }) {
  const current = loadProfile();
  const updated = {
    ...current,
    nickname: nickname?.trim() ? nickname.trim().slice(0, 24) : current.nickname,
    school: school?.trim() ? school.trim().slice(0, 40) : current.school,
    avatar: avatar !== undefined ? avatar : current.avatar
  };
  return saveProfile(updated);
}

export function recordGameResult({ victory, totalScore, health, totalResources, stats }) {
  const current = loadProfile();
  const prevLevel = getLevelInfo(current.xp).level;

  const earnedXp = victory
    ? Math.max(150, Math.round(totalScore * 0.6))
    : Math.max(40, Math.round(totalScore * 0.3));

  const nextXp = current.xp + earnedXp;
  const nextLevel = getLevelInfo(nextXp).level;
  const nextGamesPlayed = current.gamesPlayed + 1;
  const nextWins = current.wins + (victory ? 1 : 0);
  const nextBestScore = Math.max(current.bestScore, totalScore);

  const unlockedSet = new Set(current.unlockedAchievements);
  const newlyUnlocked = [];

  const checkAndUnlock = (id, condition) => {
    if (condition && !unlockedSet.has(id)) {
      unlockedSet.add(id);
      const ach = ACHIEVEMENTS_DB.find((a) => a.id === id);
      if (ach) newlyUnlocked.push(ach);
    }
  };

  checkAndUnlock('first_win', victory);
  checkAndUnlock('flawless', victory && stats.errors === 0);
  checkAndUnlock('ideal_master', stats.ideal >= 4);
  checkAndUnlock('quiz_master', stats.quiz >= 2);
  checkAndUnlock('high_score', totalScore >= 1000);
  checkAndUnlock('survivor', victory && health <= 3);
  checkAndUnlock('resource_hoarder', victory && totalResources >= 6);
  checkAndUnlock('veteran', nextGamesPlayed >= 5);
  checkAndUnlock('level_5', nextLevel >= 5);

  const updatedProfile = saveProfile({
    ...current,
    xp: nextXp,
    gamesPlayed: nextGamesPlayed,
    wins: nextWins,
    bestScore: nextBestScore,
    unlockedAchievements: Array.from(unlockedSet)
  });

  return {
    profile: updatedProfile,
    earnedXp,
    leveledUp: nextLevel > prevLevel,
    newLevel: nextLevel,
    newlyUnlocked
  };
}

// Сжатие загруженной аватарки до 200x200 JPEG для лёгкого хранения в localStorage
export function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Ошибка чтения файла'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Файл не является изображением'));
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Кроп по центру в квадрат
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function resetProgress() {
  const current = loadProfile();
  const updated = {
    ...current,
    xp: 0,
    gamesPlayed: 0,
    wins: 0,
    bestScore: 0,
    unlockedAchievements: []
  };
  return saveProfile(updated);
}