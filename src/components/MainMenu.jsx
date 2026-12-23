import { useState, useRef } from 'react';
import { FaUserAlt, FaCog, FaExpand, FaLock, FaTrophy, FaCamera, FaCheckCircle } from 'react-icons/fa';
import {
  ACHIEVEMENTS_DB,
  loadProfile,
  getLevelInfo,
  updateProfileDetails,
  compressAvatarFile,
  resetProgress
} from '../utils/profileStorage';
import './MainMenu.css';
import { soundManager } from '../utils/soundManager';
function MainMenu({ onGoToRoleSelect, onToggleFullscreen }) {
  const [activeModal, setActiveModal] = useState(null); // 'profile', 'settings', 'edit', 'rules', 'leaderboard', 'achievements'
  const [selectedMode, setSelectedMode] = useState(null);
  const [inspectedModeId, setInspectedModeId] = useState(null);

  // Локальный профиль игрока
  const [profile, setProfile] = useState(() => loadProfile());
  const [editNickname, setEditNickname] = useState(profile.nickname);
  const [editSchool, setEditSchool] = useState(profile.school);
  const [editAvatar, setEditAvatar] = useState(profile.avatar);
  const fileInputRef = useRef(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetMessage, setResetMessage] = useState(false);
  const [sfxVolume, setSfxVolume] = useState(() => soundManager.getSettings().sfxVolume);
  const [musicVolume, setMusicVolume] = useState(() => soundManager.getSettings().musicVolume);

  const handleSfxChange = (e) => {
    const val = Number(e.target.value);
    setSfxVolume(val);
    soundManager.setSfxVolume(val);
  };

  const handleMusicChange = (e) => {
    const val = Number(e.target.value);
    setMusicVolume(val);
    soundManager.setMusicVolume(val);
  };
  
  const handleConfirmReset = () => {
    const updated = resetProgress();
    setProfile(updated);
    setConfirmReset(false);
    setResetMessage(true);
    setTimeout(() => setResetMessage(false), 2500);
  };

  const levelInfo = getLevelInfo(profile.xp);

  const gameModes = [
    {
      id: 'training',
      name: 'ТРЕНИРОВКА',
      desc: 'Одиночный. Игрок сражается против системы. Идеально для изучения основ.',
      locked: false
    },
    {
      id: 'racing',
      name: 'КИБЕР-ГОНКА',
      desc: 'Соревновательный. Все против всех. Проверка на скорость реакции и знание терминов.',
      locked: true,
      lockLabel: 'OFFLINE // В РАЗРАБОТКЕ'
    },
    {
      id: 'coop',
      name: 'СЛУЖБА БЕЗОПАСНОСТИ',
      desc: 'Кооперативный. Игроки (2-4) объединяются, чтобы защитить центральный сервер.',
      locked: true,
      lockLabel: 'OFFLINE // В РАЗРАБОТКЕ'
    }
  ];

  const inspectedMode = gameModes.find((m) => m.id === inspectedModeId);

  const openProfileModal = () => {
    setProfile(loadProfile());
    setActiveModal('profile');
  };

  const openEditModal = () => {
    const fresh = loadProfile();
    setProfile(fresh);
    setEditNickname(fresh.nickname);
    setEditSchool(fresh.school);
    setEditAvatar(fresh.avatar);
    setActiveModal('edit');
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setEditAvatar(compressed);
    } catch {
      // Если файл не картинка — просто игнорируем
    }
    e.target.value = '';
  };

  const handleSaveProfile = () => {
    const updated = updateProfileDetails({
      nickname: editNickname,
      school: editSchool,
      avatar: editAvatar
    });
    setProfile(updated);
    setActiveModal('profile');
  };

  const handleCloseModal = (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      setActiveModal(null);
      setConfirmReset(false);
    }
  };

  return (
    <div className={`main-menu-layout ${activeModal ? 'modal-open' : ''}`} onClick={() => setInspectedModeId(null)}>
      {/* ================= БОКОВЫЕ КИБЕР-ДЕКОРАЦИИ ================= */}
      <div className="cyber-side-decor left-decor">
        <div className="decor-line"></div>
        <div className="decor-text">SYS.CTRL // 89.04</div>
        <div className="decor-bar"></div>
      </div>

      <div className="cyber-side-decor right-decor">
        <div className="decor-bar-dashed"></div>
        <div className="decor-text">SEC_PROTOCOL_V.7</div>
        <div className="decor-line"></div>
      </div>

      {/* Верхняя панель с иконками */}
      <div className="top-nav" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleFullscreen}
          title="На весь экран"
          aria-label="На весь экран"
        >
          <FaExpand />
        </button>
        <button className="icon-btn" onClick={openProfileModal} title="Профиль">
          <FaUserAlt />
        </button>
        <button className="icon-btn" onClick={() => setActiveModal('settings')} title="Настройки">
          <FaCog />
        </button>
      </div>

      {/* Центральная часть */}
      <div className="main-content">
        <div className="title-group">
          <h1 className="game-title">КИБЕРЗАЩИТНИКИ</h1>
          <p
            className="game-slogan"
            data-text="Будущее начинается с безопасного настоящего"
          >
            Будущее начинается с безопасного настоящего
          </p>
        </div>

        {/* Выбор режимов */}
        <div className="modes-container">
          {gameModes.map((mode, index) => (
            <div
              key={mode.id}
              className={`mode-wrapper ${selectedMode === mode.id ? 'selected' : ''} ${inspectedModeId === mode.id ? 'inspected' : ''} ${mode.locked ? 'locked' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setInspectedModeId((prev) => (prev === mode.id ? null : mode.id));
                if (!mode.locked) setSelectedMode(mode.id);
              }}
            >
              <div className="cyber-tech-line"></div>
              <div className="cyber-tech-dots"></div>
              <div className="cyber-mode-num">
                {mode.locked ? 'OFFLINE // LOCKED' : `SYS.M-0${index + 1}`}
              </div>

              <button type="button" className="mode-btn" aria-disabled={mode.locked}>
                <span className="mode-btn-text">{mode.name}</span>
                {mode.locked && <FaLock className="mode-lock-icon" />}
              </button>

              {/* Подсказка при наведении (для ПК) */}
              <div className="mode-tooltip">
                {mode.desc}
                {mode.locked && (
                  <div className="tooltip-lock-note">
                    {mode.lockLabel} (требуется сервер)
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Описание выбранного/нажатого режима (только для телефона) */}
        {inspectedMode && (
          <div
            className={`mobile-mode-info ${inspectedMode.locked ? 'is-locked' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="mobile-mode-info-title">{inspectedMode.name}:</span>{' '}
            <span>{inspectedMode.desc}</span>
            {inspectedMode.locked && (
              <span className="mobile-mode-info-lock"> • {inspectedMode.lockLabel}</span>
            )}
          </div>
        )}

        {/* Кнопка старта */}
        <div
          className={`launch-btn-wrapper ${selectedMode ? 'active' : 'disabled'}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="launch-tech-top">
            {selectedMode ? 'SEQ_01 // SYSTEM_READY' : 'STATUS // STANDBY'}
          </div>

          <button
            className="cyber-launch-btn"
            disabled={!selectedMode}
            onClick={() => onGoToRoleSelect(selectedMode)}
          >
            <span className="bracket bracket-left">[</span>
            <span className="btn-text">НАЧАТЬ ИГРУ</span>
            <span className="bracket bracket-right">]</span>
          </button>

          <div className="launch-tech-bottom">
            {selectedMode ? 'AWAITING_USER_INPUT...' : 'SELECT_MODE_TO_INITIATE'}
          </div>
        </div>

        {/* Ссылка на правила */}
        <div
          className="rules-link"
          onClick={(e) => {
            e.stopPropagation();
            setActiveModal('rules');
          }}
        >
          правила игры
        </div>
      </div>

      {/* ================= МОДАЛЬНЫЕ ОКНА ================= */}
      {activeModal && (
        <div className={`modal-overlay ${activeModal === 'edit' ? 'edit-overlay' : ''}`} onClick={handleCloseModal}>

          {/* Окно Профиля */}
          {activeModal === 'profile' && (
            <>
              <div className="cyber-modal profile-panel" onClick={(e) => e.stopPropagation()}>
                <div className="holo-accent top-left"></div>
                <h2 className="modal-title blue-outline">ПРОФИЛЬ</h2>

                <div className="avatar-placeholder profile-avatar-box">
                  {profile.avatar ? (
                    <img src={profile.avatar} alt={profile.nickname} className="profile-avatar-img" />
                  ) : (
                    <FaUserAlt className="avatar-fallback-icon" />
                  )}
                </div>

                <div className="user-details">
                  <p>ПОЛЬЗОВАТЕЛЬ: <span className="highlight">{profile.nickname}</span></p>
                  <p>ЗАВЕДЕНИЕ: <span className="highlight">{profile.school}</span></p>
                </div>

                <div className="profile-mini-stats">
                  <div className="mini-stat-box">
                    <span>ИГР</span>
                    <b>{profile.gamesPlayed}</b>
                  </div>
                  <div className="mini-stat-box">
                    <span>ПОБЕД</span>
                    <b>{profile.wins}</b>
                  </div>
                  <div className="mini-stat-box">
                    <span>РЕКОРД</span>
                    <b>{profile.bestScore}</b>
                  </div>
                </div>

                <div className="level-section">
                  <p>УРОВЕНЬ ДОПУСКА: {levelInfo.level}</p>
                  <div className="level-bar-bg">
                    <div className="level-bar-fill" style={{ width: `${levelInfo.percent}%` }}></div>
                  </div>
                  <p className="exp-text">{levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} EXP</p>
                </div>

                <div className="profile-actions-group">
                  <button
                    className="achievements-btn"
                    onClick={() => setActiveModal('achievements')}
                  >
                    <FaTrophy /> ДОСТИЖЕНИЯ ({profile.unlockedAchievements.length}/{ACHIEVEMENTS_DB.length})
                  </button>
                  <button
                    className="leaderboard-btn"
                    onClick={() => setActiveModal('leaderboard')}
                  >
                    ТАБЛИЦА ЛИДЕРОВ
                  </button>
                </div>
              </div>

              <div className="static-cyber-bar"></div>
            </>
          )}

          {/* Окно Достижений */}
          {activeModal === 'achievements' && (
            <div className="cyber-modal center-modal achievements-modal" onClick={(e) => e.stopPropagation()}>
              <div className="holo-accent top-left"></div>
              <div className="holo-accent bottom-right"></div>
              <h2 className="modal-title blue-outline">
                ДОСТИЖЕНИЯ ({profile.unlockedAchievements.length}/{ACHIEVEMENTS_DB.length})
              </h2>

              <div className="achievements-list">
                {ACHIEVEMENTS_DB.map((ach) => {
                  const unlocked = profile.unlockedAchievements.includes(ach.id);
                  return (
                    <div key={ach.id} className={`achievement-item ${unlocked ? 'unlocked' : 'locked'}`}>
                      <div className="achievement-icon">
                        {unlocked ? <FaCheckCircle /> : <FaLock />}
                      </div>
                      <div className="achievement-info">
                        <div className="achievement-title">{ach.title}</div>
                        <div className="achievement-desc">{ach.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button className="save-btn achievements-back-btn" onClick={() => setActiveModal('profile')}>
                ВЕРНУТЬСЯ В ПРОФИЛЬ
              </button>
            </div>
          )}

          {/* Окно Таблицы лидеров (заглушка оффлайн) */}
          {activeModal === 'leaderboard' && (
            <div className="cyber-modal center-modal offline-modal" onClick={(e) => e.stopPropagation()}>
              <div className="holo-accent top-left"></div>
              <div className="holo-accent bottom-right"></div>
              <h2 className="modal-title blue-outline">ТАБЛИЦА ЛИДЕРОВ</h2>
              <div className="offline-box">
                <FaLock className="offline-icon" />
                <div className="offline-code">ERR_NO_UPLINK // OFFLINE MODE</div>
                <p className="offline-desc">
                  Онлайн-сервер пока не подключён — глобальный рейтинг временно недоступен.
                  Ваш личный прогресс и достижения сохраняются локально в браузере.
                </p>
                <button
                  className="save-btn"
                  onClick={() => setActiveModal('profile')}
                >
                  ВЕРНУТЬСЯ В ПРОФИЛЬ
                </button>
              </div>
            </div>
          )}

          {/* Окно Правил */}
          {activeModal === 'rules' && (
            <div className="cyber-modal center-modal" onClick={(e) => e.stopPropagation()}>
              <div className="holo-accent top-left"></div>
              <div className="holo-accent bottom-right"></div>
              <h2 className="modal-title blue-outline">ПРАВИЛА</h2>
              <div className="rules-content">
                <h3>ТРЕНИРОВКА</h3>
                <p>Одиночный режим против системы. Изучайте угрозы и подбирайте к ним правильные карты защиты.</p>
                <h3>КИБЕР-ГОНКА</h3>
                <p>Все против всех. Кто быстрее правильно ответит на вопросы и нейтрализует угрозы — тот получает больше очков.</p>
                <h3>СЛУЖБА БЕЗОПАСНОСТИ</h3>
                <p>Кооперативный режим. Команда из 2-4 игроков должна удержать здоровье системы выше 0 в течение 6 раундов.</p>
              </div>
            </div>
          )}

          {/* Окно Настроек */}
          {activeModal === 'settings' && (
            <div className="cyber-modal center-modal" onClick={(e) => e.stopPropagation()}>
              <div className="holo-accent top-left"></div>
              <div className="holo-accent bottom-right"></div>
              <h2 className="modal-title blue-outline">НАСТРОЙКИ</h2>
              <button className="edit-profile-btn" onClick={openEditModal}>
                РЕДАКТИРОВАТЬ ПРОФИЛЬ
              </button>
              <div className="settings-sliders">
                <label>ГРОМКОСТЬ ЗВУКОВ: {sfxVolume}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sfxVolume}
                  onChange={handleSfxChange}
                  onPointerUp={() => soundManager.playSfx('click')}
                  className="cyber-slider"
                />
                <label>ГРОМКОСТЬ МУЗЫКИ: {musicVolume}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={musicVolume}
                  onChange={handleMusicChange}
                  className="cyber-slider"
                />
              </div>

              <div className="reset-progress-section">
                {resetMessage ? (
                  <div className="reset-done-msg">ПРОГРЕСС И ДОСТИЖЕНИЯ СБРОШЕНЫ</div>
                ) : !confirmReset ? (
                  <button
                    type="button"
                    className="reset-progress-btn"
                    onClick={() => setConfirmReset(true)}
                  >
                    СБРОСИТЬ ПРОГРЕСС
                  </button>
                ) : (
                  <div className="reset-confirm-box">
                    <span className="reset-confirm-text">Обнулить уровень и все достижения?</span>
                    <div className="reset-confirm-actions">
                      <button type="button" className="reset-confirm-yes" onClick={handleConfirmReset}>
                        ДА, СБРОСИТЬ
                      </button>
                      <button type="button" className="reset-confirm-no" onClick={() => setConfirmReset(false)}>
                        ОТМЕНА
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Окно Редактирования */}
          {activeModal === 'edit' && (
            <>
              <div className="cyber-modal center-modal edit-modal" onClick={(e) => e.stopPropagation()}>
                <div className="holo-accent top-left"></div>
                <div className="holo-accent bottom-right"></div>
                <h2 className="modal-title blue-outline">РЕДАКТИРОВАТЬ</h2>
                <div className="edit-form">
                  <div className="avatar-edit-row">
                    <div
                      className="avatar-placeholder small avatar-upload-trigger"
                      onClick={() => fileInputRef.current?.click()}
                      title="Нажмите, чтобы загрузить фото"
                    >
                      {editAvatar ? (
                        <img src={editAvatar} alt="Аватар" className="profile-avatar-img" />
                      ) : (
                        <span className="avatar-upload-hint">
                          <FaCamera /> ФОТО
                        </span>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      style={{ display: 'none' }}
                    />
                    {editAvatar && (
                      <button
                        type="button"
                        className="remove-avatar-btn"
                        onClick={() => setEditAvatar(null)}
                      >
                        УДАЛИТЬ ФОТО
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    placeholder="Новый никнейм"
                    className="cyber-input"
                    value={editNickname}
                    onChange={(e) => setEditNickname(e.target.value)}
                    maxLength={24}
                  />
                  <input
                    type="text"
                    placeholder="Учебное заведение"
                    className="cyber-input"
                    value={editSchool}
                    onChange={(e) => setEditSchool(e.target.value)}
                    maxLength={40}
                  />
                  <button className="save-btn" onClick={handleSaveProfile}>
                    СОХРАНИТЬ ИЗМЕНЕНИЯ
                  </button>
                </div>
              </div>
              <div className="solid-bar bar-center-left"></div>
              <div className="solid-bar bar-center-right"></div>
            </>
          )}

        </div>
      )}
    </div>
  );
}

export default MainMenu;