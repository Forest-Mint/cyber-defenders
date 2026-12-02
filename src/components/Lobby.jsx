import React, { useState, useEffect } from 'react';
import './Lobby.css';

// Расширенный словарь цветов (поддерживает и русские названия, и английские ID)
const ROLE_COLORS = {
    // Русские названия
    'ПРОГРАММИСТ': '#ffd700', 
    'БИЗНЕСМЕН': '#ff003c',   
    'РОДИТЕЛЬ': '#b500ff',    
    'УЧИТЕЛЬ': '#00e5ff',     
    'ШКОЛЬНИК': '#00ff88',    
    
    // Английские ключи (на случай, если передается ID)
    'programmer': '#ffd700',
    'businessman': '#ff003c',
    'parent': '#b500ff',
    'teacher': '#00e5ff',
    'schoolboy': '#00ff88',
  };
// Словарь для перевода системных ID в красивые русские названия
const ROLE_TRANSLATIONS = {
    'programmer': 'ПРОГРАММИСТ',
    'businessman': 'БИЗНЕСМЕН',
    'parent': 'РОДИТЕЛЬ',
    'teacher': 'УЧИТЕЛЬ',
    'schoolboy': 'ШКОЛЬНИК'
  };
export default function Lobby({ playerRole, onBack, onStartGame }) {
  const [logs, setLogs] = useState(['INIT // NETWORK_SYNC_PROTOCOL']);
  
  // Состояние игроков (динамическое)
  const [players, setPlayers] = useState([
    { id: 1, name: 'YOU (LOCAL_HOST)', role: playerRole || 'ПРОГРАММИСТ', status: 'READY', isMe: true },
    { id: 2, name: 'USER_8492', role: 'БИЗНЕСМЕН', status: 'READY', isMe: false },
    { id: 3, name: 'GHOST_IN_WIRE', role: 'ШКОЛЬНИК', status: 'CONNECTING...', isMe: false },
    { id: 4, name: 'NO SIGNAL', role: null, status: 'WAITING', isMe: false },
  ]);

  const [countdown, setCountdown] = useState(null);

  // Имитация подключения сети
  useEffect(() => {
    const t1 = setTimeout(() => setLogs(l => [...l, 'AUTH // USER_8492 CONNECTED']), 1000);
    
    // Игрок 3 подключается
    const t2 = setTimeout(() => {
      setPlayers(prev => prev.map(p => p.id === 3 ? { ...p, status: 'READY' } : p));
      setLogs(l => [...l, 'SYNC // GHOST_IN_WIRE IS READY']);
    }, 3000);

    // Игрок 4 находится и подключается
    const t3 = setTimeout(() => {
      setPlayers(prev => prev.map(p => p.id === 4 ? { ...p, name: 'NEON_SAMURAI', role: 'РОДИТЕЛЬ', status: 'READY' } : p));
      setLogs(l => [...l, 'SYNC // NEON_SAMURAI CONNECTED. ALL NODES SECURED.']);
    }, 5500);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  // Логика запуска таймера, когда все слоты READY
  useEffect(() => {
    const allReady = players.every(p => p.status === 'READY');
    if (allReady && countdown === null) {
      setCountdown(5); // Начинаем отсчет с 5 секунд
    }
  }, [players, countdown]);

  // Сам таймер
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const timerId = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timerId);
    } else if (countdown === 0) {
      // Когда таймер дошел до 0 — запускаем игру!
      if (onStartGame) onStartGame(playerRole);
    }
  }, [countdown, onStartGame, playerRole]);

  // Вычисляем процент готовности для нижней панели
  const readyCount = players.filter(p => p.status === 'READY').length;
  const syncPercent = Math.floor((readyCount / players.length) * 100);

  return (
    <div className="lobby-layout">
      {/* Навигация */}
      <div className="lobby-header-nav">
        <button className="cyber-back-btn" onClick={onBack} disabled={countdown !== null}>[ ОТМЕНА ]</button>
        <div className="lobby-header-text">
          <h1 className="cyber-title">УСТАНОВКА СОЕДИНЕНИЯ</h1>
          <h2 className="cyber-subtitle">ОЖИДАНИЕ СЕТЕВЫХ УЗЛОВ...</h2>
        </div>
      </div>

      <div className="lobby-content">
        {/* ЛЕВАЯ ПАНЕЛЬ: Терминал */}
        <div className="terminal-panel">
          <div className="terminal-header">NETWORK.LOG //</div>
          <div className="terminal-window">
            {logs.map((log, index) => (
              <div key={index} className="terminal-line">
                <span className="terminal-timestamp">[{new Date().toLocaleTimeString()}]</span> {log}
              </div>
            ))}
            <div className="terminal-cursor">_</div>
          </div>
        </div>

{/* ПРАВАЯ ПАНЕЛЬ: Слоты игроков */}
<div className="players-grid">
          {players.map((player) => {
            // Безопасно переводим роль в верхний регистр для ключей цветов
            const safeRoleName = player.role ? player.role.toUpperCase() : '';
            const slotColor = ROLE_COLORS[safeRoleName] || ROLE_COLORS[player.role] || '#555';
            
            // МАГИЯ ПЕРЕВОДА: Ищем русский перевод по id (приводим к нижнему регистру для страховки). 
            // Если перевода нет — просто выводим капсом то, что пришло.
            const rawRoleKey = player.role ? player.role.toLowerCase() : '';
            const displayRole = ROLE_TRANSLATIONS[rawRoleKey] || safeRoleName;

            return (
              <div 
                key={player.id} 
                style={{ '--slot-color': slotColor }}
                className={`player-slot ${player.isMe ? 'is-me' : ''} ${player.status === 'READY' ? 'is-ready' : ''} ${!player.role ? 'is-empty' : ''}`}
              >
                <div className="slot-id">NODE // 0{player.id}</div>
                <div className="slot-info">
                  <h3 className="player-name">{player.name}</h3>
                  {/* Выводим красивое, переведенное название роли */}
                  {player.role && <p className="player-role">КЛАСС: {displayRole}</p>}
                </div>
                <div className="slot-status">{player.status}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Панель запуска с таймером */}
      <div className="lobby-action-panel">
        <div className="sync-status">СИНХРОНИЗАЦИЯ: {syncPercent}%</div>
        
        {countdown === null ? (
          <button className="cyber-start-btn" disabled>
            ОЖИДАНИЕ ИГРОКОВ <span className="blink">_</span>
          </button>
        ) : (
          <button className="cyber-start-btn active">
            ЗАПУСК ПРОТОКОЛА: 00:0{countdown}
          </button>
        )}
      </div>
    </div>
  );
}