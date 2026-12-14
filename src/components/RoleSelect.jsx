import React, { useState } from 'react';
import { FaLock } from 'react-icons/fa';
import './RoleSelect.css';

export default function RoleSelect({ selectedMode, onBack, onStartGame, onJoinLobby }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [isReady, setIsReady] = useState(false);

  const roles = [
    {
      id: 'programmer',
      sysId: '2718',
      name: 'ПРОГРАММИСТ',
      class: 'НЕТРАННЕР',
      color: '#ffcc00',
      desc: 'Элитный хакер',
      stats: { TIME: 33, MONEY: 33, DATA: 100 },
      abilityName: 'Скан сети',
      abilityDesc: 'Подсматривает следующую карту Угрозы до начала раунда',
      img: './assets/programmer.png',
      locked: false
    },
    {
      id: 'businessman',
      sysId: '3981',
      name: 'БИЗНЕСМЕН',
      class: 'КОРПОРАТ / АНАЛИТИК',
      color: '#ff0055',
      desc: 'Управляет ресурсами и данными',
      stats: { TIME: 33, MONEY: 100, DATA: 33 },
      abilityName: 'Инвестиция',
      abilityDesc: 'Скидывает 1 ресурс "Деньги", чтобы взять 2 новые карты Защиты',
      img: './assets/businessman.png',
      locked: false
    },
    {
      id: 'parent',
      sysId: '8979',
      name: 'РОДИТЕЛЬ',
      class: 'ТЯЖЕЛЫЙ ФАЕРВОЛ',
      color: '#b500ff',
      desc: 'Максимальный уровень контроля',
      stats: { TIME: 66, MONEY: 66, DATA: 33 },
      abilityName: 'Родительский контроль',
      abilityDesc: 'В коопе может один раз отбить Угрозу, направленную на другого',
      img: './assets/parent.png',
      locked: true,
      lockReason: 'ТОЛЬКО В КООПЕ'
    },
    {
      id: 'teacher',
      sysId: '9454',
      name: 'УЧИТЕЛЬ',
      class: 'СИСТЕМНЫЙ АРХИТЕКТОР',
      color: '#00e5ff',
      desc: 'Аналитический склад ума',
      stats: { TIME: 33, MONEY: 66, DATA: 66 },
      abilityName: 'Эксперт',
      abilityDesc: 'При решении задачи «Вопросы и задания» получает х2 очки',
      img: './assets/teacher.png',
      locked: false
    },
    {
      id: 'schoolboy',
      sysId: '8599',
      name: 'ШКОЛЬНИК',
      class: 'АГЕНТ ПРОНИКНОВЕНИЯ',
      color: '#00ff88',
      desc: 'Высокая скорость адаптации',
      stats: { TIME: 100, MONEY: 33, DATA: 33 },
      abilityName: 'Продление дедлайна',
      abilityDesc: 'В соревновательных режимах получает доп. 10 секунд на раздумья',
      img: './assets/schoolboy.png',
      locked: true,
      lockReason: 'ТОЛЬКО В ГОНКЕ'
    }
  ];

  const handleConfirm = () => {
    if (selectedMode === 'training') {
      if (onStartGame) onStartGame(selectedRole);
    } else {
      setIsReady(true);
      if (onJoinLobby) onJoinLobby(selectedRole);
    }
  };

  return (
    <div className="role-select-layout">
      {/* Навигация */}
      <div className="role-header-nav">
        <button className="cyber-back-btn" onClick={onBack}>[ НАЗАД ]</button>
        <div className="role-header-text">
          <h1 className="cyber-title">БАЗА ДАННЫХ ПЕРСОНАЛА</h1>
          <h2 className="cyber-subtitle">
            {selectedMode === 'training' ? 'РЕЖИМ: ОДИНОЧНЫЙ ПРОТОКОЛ' : 'РЕЖИМ: СЕТЕВАЯ СИНХРОНИЗАЦИЯ'}
          </h2>
        </div>
      </div>

      {/* Сетка досье */}
      <div className="dossier-grid">
        {roles.map((role) => (
          <div
            key={role.id}
            className={`dossier-card ${selectedRole === role.id ? 'active' : ''} ${role.locked ? 'locked' : ''} ${isReady && selectedRole !== role.id ? 'disabled' : ''}`}
            onClick={() => !isReady && !role.locked && setSelectedRole(role.id)}
            style={{ '--role-color': role.color }}
          >
            <div className="dossier-id">
              {role.locked ? (
                <span className="dossier-lock-tag"><FaLock /> {role.lockReason}</span>
              ) : (
                `SYS.ID // ${role.sysId}`
              )}
            </div>

            <div className="dossier-image-container">
              <img src={role.img} alt={role.name} className="dossier-img" />
              {role.locked && (
                <div className="role-locked-ribbon">OFFLINE</div>
              )}
              {/* Блок способности работает при наведении даже на заблокированных ролях */}
              <div className="ability-overlay">
                <span className="ability-icon">⚡</span>
                <span className="ability-name">{role.abilityName}</span>
                <p className="ability-desc">{role.abilityDesc}</p>
              </div>
            </div>

            <div className="dossier-info">
              <h3 className="dossier-name">{role.name}</h3>
              <p className="dossier-class">КЛАСС: <span>{role.class}</span></p>
              <p className="dossier-desc-text">{role.desc}</p>

              <div className="dossier-stats">
                <div className="stat-row">
                  <span className="stat-label">TME</span>
                  <div className="stat-bar"><div className="stat-fill" style={{ width: `${role.stats.TIME}%` }}></div></div>
                </div>
                <div className="stat-row">
                  <span className="stat-label">MNY</span>
                  <div className="stat-bar"><div className="stat-fill" style={{ width: `${role.stats.MONEY}%` }}></div></div>
                </div>
                <div className="stat-row">
                  <span className="stat-label">DAT</span>
                  <div className="stat-bar"><div className="stat-fill" style={{ width: `${role.stats.DATA}%` }}></div></div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Панель подтверждения */}
      <div className="role-action-panel">
        <button
          className="cyber-confirm-btn"
          onClick={handleConfirm}
          disabled={!selectedRole || isReady}
        >
          {selectedMode === 'training' ? 'ИНИЦИАЛИЗАЦИЯ' : (isReady ? 'ОЖИДАНИЕ СЕТИ...' : 'ПОДТВЕРДИТЬ ВЫБОР')}
        </button>
      </div>
    </div>
  );
}