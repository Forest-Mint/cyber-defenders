import React, { useState } from 'react';
import './RoleSelect.css';

export default function RoleSelect({ selectedMode, onBack, onStartGame, onJoinLobby }) {
    const [selectedRole, setSelectedRole] = useState(null);
    const [isReady, setIsReady] = useState(false);

  // Возвращаем классы и описания, а статы переводим в ресурсы!
  const roles = [
    {
      id: 'programmer',
      name: 'ПРОГРАММИСТ',
      class: 'НЕТРАННЕР',
      color: '#ffcc00',
      desc: 'Элитный хакер',
      stats: { TIME: 33, MONEY: 33, DATA: 100 }, // Бонус +2 Данных
      abilityName: 'Скан сети',
      abilityDesc: 'Подсматривает следующую карту Угрозы до начала раунда',
      img: './assets/programmer.png'
    },
    {
      id: 'businessman',
      name: 'БИЗНЕСМЕН',
      class: 'КОРПОРАТ / АНАЛИТИК',
      color: '#ff0055',
      desc: 'Управляет ресурсами и данными',
      stats: { TIME: 33, MONEY: 100, DATA: 33 }, // Бонус +2 Денег
      abilityName: 'Инвестиция',
      abilityDesc: 'Скидывает 1 ресурс "Деньги", чтобы взять 2 новые карты Защиты',
      img: './assets/businessman.png'
    },
    {
      id: 'parent',
      name: 'РОДИТЕЛЬ',
      class: 'ТЯЖЕЛЫЙ ФАЕРВОЛ',
      color: '#b500ff',
      desc: 'Максимальный уровень контроля',
      stats: { TIME: 66, MONEY: 66, DATA: 33 }, // Бонус +1 Деньги, +1 Время
      abilityName: 'Родительский контроль',
      abilityDesc: 'В коопе может один раз отбить Угрозу, направленную на другого',
      img: './assets/parent.png'
    },
    {
      id: 'teacher',
      name: 'УЧИТЕЛЬ',
      class: 'СИСТЕМНЫЙ АРХИТЕКТОР',
      color: '#00e5ff',
      desc: 'Аналитический склад ума',
      stats: { TIME: 33, MONEY: 66, DATA: 66 }, // Бонус +1 Деньги, +1 Данные
      abilityName: 'Эксперт',
      abilityDesc: 'При решении задачи «Вопросы и задания» получает х2 очки',
      img: './assets/teacher.png'
    },
    {
      id: 'schoolboy',
      name: 'ШКОЛЬНИК',
      class: 'АГЕНТ ПРОНИКНОВЕНИЯ',
      color: '#00ff88',
      desc: 'Высокая скорость адаптации',
      stats: { TIME: 100, MONEY: 33, DATA: 33 }, // Бонус +2 Времени
      abilityName: 'Продление дедлайна',
      abilityDesc: 'В соревновательных режимах получает доп. 10 секунд на раздумья',
      img: './assets/schoolboy.png'
    }
  ];

  const handleConfirm = () => {
    if (selectedMode === 'training') {
      // Одиночный протокол: мгновенная инициализация игрового поля
      if (onStartGame) onStartGame(selectedRole);
    } else {
      // Сетевая игра: блокируем кнопку и переходим в лобби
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
            className={`dossier-card ${selectedRole === role.id ? 'active' : ''} ${isReady && selectedRole !== role.id ? 'disabled' : ''}`}
            onClick={() => !isReady && setSelectedRole(role.id)}
            style={{ '--role-color': role.color }}
          >
            <div className="dossier-id">SYS.ID // {Math.floor(Math.random() * 9000) + 1000}</div>
            
            <div className="dossier-image-container">
              {<img src={role.img} alt={role.name} className="dossier-img" />}
              {/* Скрытый блок способности, появляющийся при наведении */}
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
              
              {/* Новые шкалы ресурсов */}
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