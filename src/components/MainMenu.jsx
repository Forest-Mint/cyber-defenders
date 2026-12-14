import { useState } from 'react';
import { FaUserAlt, FaCog, FaExpand, FaLock } from 'react-icons/fa';
import './MainMenu.css';

function MainMenu({ onGoToRoleSelect, onToggleFullscreen }) {
  const [activeModal, setActiveModal] = useState(null); // 'profile', 'settings', 'edit', 'rules', 'leaderboard' или null
  const [selectedMode, setSelectedMode] = useState(null);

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

  const handleCloseModal = (e) => {
    if (e.target.className === 'modal-overlay') {
      setActiveModal(null);
    }
  };

  return (
    <div className="main-menu-layout">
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
      <div className="top-nav">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleFullscreen}
          title="На весь экран"
          aria-label="На весь экран"
        >
          <FaExpand />
        </button>
        <button className="icon-btn" onClick={() => setActiveModal('profile')}>
          <FaUserAlt />
        </button>
        <button className="icon-btn" onClick={() => setActiveModal('settings')}>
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
              className={`mode-wrapper ${selectedMode === mode.id ? 'selected' : ''} ${mode.locked ? 'locked' : ''}`}
              onClick={() => !mode.locked && setSelectedMode(mode.id)}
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

              {/* Подсказка при наведении работает даже для заблокированных режимов */}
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

        {/* Кнопка старта */}
        <div className={`launch-btn-wrapper ${selectedMode ? 'active' : 'disabled'}`}>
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
        <div className="rules-link" onClick={() => setActiveModal('rules')}>
          правила игры
        </div>
      </div>

      {/* ================= МОДАЛЬНЫЕ ОКНА ================= */}
      {activeModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>

          {/* Окно Профиля */}
          {activeModal === 'profile' && (
            <>
              <div className="cyber-modal profile-panel">
                <div className="holo-accent top-left"></div>
                <h2 className="modal-title blue-outline">ПРОФИЛЬ</h2>
                <div className="avatar-placeholder"></div>
                <div className="user-details">
                  <p>ПОЛЬЗОВАТЕЛЬ: <span className="highlight">Player_1</span></p>
                  <p>ЗАВЕДЕНИЕ: <span className="highlight">Школа №123</span></p>
                </div>
                <div className="level-section">
                  <p>УРОВЕНЬ ДОПУСКА: 3</p>
                  <div className="level-bar-bg"><div className="level-bar-fill" style={{ width: '65%' }}></div></div>
                  <p className="exp-text">650 / 1000 EXP</p>
                </div>
                <button
                  className="leaderboard-btn"
                  onClick={() => setActiveModal('leaderboard')}
                >
                  ТАБЛИЦА ЛИДЕРОВ
                </button>
              </div>

              <div className="static-cyber-bar"></div>
            </>
          )}

          {/* Окно Таблицы лидеров (заглушка оффлайн) */}
          {activeModal === 'leaderboard' && (
            <div className="cyber-modal center-modal offline-modal">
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
            <div className="cyber-modal center-modal">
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
            <div className="cyber-modal center-modal">
              <div className="holo-accent top-left"></div>
              <div className="holo-accent bottom-right"></div>
              <h2 className="modal-title blue-outline">НАСТРОЙКИ</h2>
              <button className="edit-profile-btn" onClick={() => setActiveModal('edit')}>
                РЕДАКТИРОВАТЬ ПРОФИЛЬ
              </button>
              <div className="settings-sliders">
                <label>ГРОМКОСТЬ ЗВУКОВ</label>
                <input type="range" min="0" max="100" defaultValue="70" className="cyber-slider" />
                <label>ГРОМКОСТЬ МУЗЫКИ</label>
                <input type="range" min="0" max="100" defaultValue="50" className="cyber-slider" />
              </div>
            </div>
          )}

          {/* Окно Редактирования */}
          {activeModal === 'edit' && (
            <>
              <div className="cyber-modal center-modal">
                <div className="holo-accent top-left"></div>
                <div className="holo-accent bottom-right"></div>
                <h2 className="modal-title blue-outline">РЕДАКТИРОВАТЬ</h2>
                <div className="edit-form">
                  <div className="avatar-placeholder small">СМЕНИТЬ ФОТО</div>
                  <input type="text" placeholder="Новый никнейм" className="cyber-input" />
                  <input type="text" placeholder="Новое заведение" className="cyber-input" />
                  <button className="save-btn" onClick={() => setActiveModal('profile')}>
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