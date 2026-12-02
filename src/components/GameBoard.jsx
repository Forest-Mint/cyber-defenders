import React, { useState, useEffect } from 'react';
import './GameBoard.css';

// БАЗА ДАННЫХ УГРОЗ (С индивидуальными картинками)
const THREATS_DB = [
  { id: 'virus', title: 'ВИРУСЫ И ВПО', desc: 'Обнаружен вредоносный код. Попытка заражения системных файлов', power: 'ВЫСОКАЯ', bgImg: 'virus_bg.png' },
  { id: 'ddos', title: 'DDoS-АТАКА', desc: 'Критическая перегрузка серверов мусорным трафиком. Возможен отказ в обслуживании', power: 'КРИТ //', bgImg: 'ddos_bg.png' },
  { id: 'phishing', title: 'ФИШИНГ', desc: 'Перехват учетных данных через поддельный сайт или фишинговое письмо', power: 'СРЕДНЯЯ', bgImg: 'phishing_bg.png' },
  { id: 'sql', title: 'SQL-ИНЪЕКЦИЯ', desc: 'Несанкционированный запрос к базе данных. Угроза компрометации таблиц', power: 'ВЫСОКАЯ', bgImg: 'sql_bg.png' },
  { id: 'xss', title: 'XSS-АТАКА', desc: 'Межсайтовый скриптинг. Внедрение вредоносного кода в веб-страницы', power: 'СРЕДНЯЯ', bgImg: 'xss_bg.png' },
  { id: 'social', title: 'СОЦ. ИНЖЕНЕРИЯ', desc: 'Психологическая манипуляция сотрудником для получения конфиденциального доступа', power: 'ВЫСОКАЯ', bgImg: 'social_bg.png' },
  { id: 'mitm', title: 'ПЕРЕХВАТ ТРАФИКА', desc: 'Атака MitM через открытый Wi-Fi. Пакеты данных перехватываются', power: 'СРЕДНЯЯ', bgImg: 'mitm_bg.png' },
  { id: 'bruteforce', title: 'БРУТФОРС', desc: 'Автоматизированный перебор паролей к учетной записи администратора', power: 'ВЫСОКАЯ', bgImg: 'brute_bg.png' },
  { id: 'leak', title: 'УТЕЧКА ДАННЫХ', desc: 'Попытка инсайдера скопировать корпоративные базы данных на внешний носитель', power: 'КРИТ //', bgImg: 'leak_bg.png' },
  { id: 'theft', title: 'КРАЖА УСТРОЙСТВА', desc: 'Утерян рабочий ноутбук. Есть риск физического извлечения зашифрованных данных', power: 'КРИТ //', bgImg: 'theft_bg.png' }
];

// БАЗА СТАРТОВЫХ КАРТ ЗАЩИТЫ
const DEFENSE_DB = [
  { id: 'def_1', title: 'АНТИВИРУС', desc: 'Блокирует и удаляет зловредный код до его внедрения', bgImg: 'def_antivirus.png' },
  { id: 'def_2', title: 'БРАНДМАУЭР', desc: 'Сетевой экран, отсекающий лавину мусорных запросов', bgImg: 'def_firewall.png' },
  { id: 'def_3', title: '2FA-АВТОРИЗАЦИЯ', desc: 'Защита вторым фактором при краже основного пароля', bgImg: 'def_2fa.png' },
  { id: 'def_4', title: 'ШИФРОВАНИЕ', desc: 'Делает украденную базу данных полностью нечитаемой', bgImg: 'def_crypto.png' },
  { id: 'def_5', title: 'ОБНОВЛЕНИЕ ПО', desc: 'Закрывает уязвимости и "дыры" в старом коде системы', bgImg: 'def_update.png' },
  { id: 'def_6', title: 'РЕЗЕРВНАЯ КОПИЯ', desc: 'Откат поврежденной системы к чистой копии файлов', bgImg: 'def_backup.png' },
  { id: 'def_7', title: 'VPN-СОЕДИНЕНИЕ', desc: 'Создает защищенный туннель, скрывая ваши данные', bgImg: 'def_vpn.png' },
  { id: 'def_8', title: 'МЕНЕДЖЕР ПАРОЛЕЙ', desc: 'Генерирует сверхсложные пароли, исключая подбор', bgImg: 'def_passmanager.png' },
  { id: 'def_9', title: 'УПРАВЛЕНИЕ ДОСТУПОМ', desc: 'Ограничивает права и отзывает доступ у инсайдеров', bgImg: 'def_access.png' },
  { id: 'def_10', title: 'УДАЛЕННАЯ ОЧИСТКА', desc: 'Дистанционное форматирование украденного диска', bgImg: 'def_wipe.png' }
];
// Для старта берем первые 4 карты из базы
const INITIAL_HAND = DEFENSE_DB.slice(0, 4);

export default function GameBoard({ playerRole }) {
  const [health, setHealth] = useState(10);
  const [round, setRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(60);

  // Состояния для угроз
  const [threatStatus, setThreatStatus] = useState('scan');
  const [currentThreat, setCurrentThreat] = useState(THREATS_DB[0]); // По умолчанию первая

  // Таймер
  useEffect(() => {
    if (timeLeft > 0) {
      const timerId = setTimeout(() => setTimeLeft(t => t - 1), 1000);
      return () => clearTimeout(timerId);
    }
  }, [timeLeft]);

  // Плавный старт игры и выбор случайной угрозы
  useEffect(() => {
    // Выбираем случайную угрозу из базы при старте раунда
    const randomThreat = THREATS_DB[Math.floor(Math.random() * THREATS_DB.length)];
    setCurrentThreat(randomThreat);

    // Цепочка анимаций
    const scanTimer = setTimeout(() => setThreatStatus('warning'), 2000);
    const revealTimer = setTimeout(() => setThreatStatus('revealed'), 5000);
    
    return () => { clearTimeout(scanTimer); clearTimeout(revealTimer); };
  }, []);

  const healthPercent = (health / 10) * 100;

  return (
    <div className="game-board-layout">
      {/* ================= 1. ВЕРХНИЙ БЛОК (HUD) ================= */}
      <header className="hud-header">
        
        {/* Левая часть: Аватар и Здоровье */}
        <div className="hud-top-left">
          <div className="player-avatar-box">
            <img
              src={`./assets/${playerRole.toLowerCase()}.png`}
              alt={playerRole}
              className="avatar-img"
            />
            <span className="avatar-role-text">{playerRole}</span>
          </div>
          
          <div className="health-section" style={{ '--health-percent': `${healthPercent}%` }}>
            <div className="health-header-row">
              <div className="health-label">SYS.HEALTH //</div>
              <div className="health-status">{health > 3 ? 'STABLE' : 'CRITICAL'}</div>
            </div>
            
            <div className="cyber-health-panel" onClick={() => setHealth(h => h > 0 ? h - 1 : 10)}>
              <div className="health-heart-box">♥</div>
              <div className="health-blocks-track">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className={`tech-health-block ${i < health ? 'filled' : 'empty'}`}></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ================= ЦЕНТРАЛЬНАЯ ЧАСТЬ: Минималистичный счетчик ================= */}
        <div className="hud-top-center">
          <div className="cyber-round-minimal">
            {/* Тонкие верхняя и нижняя границы создаются через CSS */}
            
            <div className="minimal-header">
              <span className="minimal-label">SYS.PHASE</span>
              <span className="minimal-status">ACTIVE</span>
            </div>
            
            <div className="minimal-values">
              <span className="min-current">0{round}</span>
              <span className="min-divider">//</span>
              <span className="min-total">06</span>
            </div>
            
            {/* Изящная шкала прогресса (тонкие линии) */}
            <div className="minimal-progress-track">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`min-round-dot ${i < round ? 'active' : ''}`}></div>
              ))}
            </div>
          </div>
        </div>

        {/* Правая часть: Кибер-таймер */}
        <div className="hud-top-right">
          <div className="cyber-timer-wrapper">
            <div className="timer-header">
              <span className="timer-label">SYS.TIMER //</span>
              <span className="timer-value">00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</span>
            </div>
            <div className="cyber-timer-track">
              <div className="cyber-timer-fill" style={{ width: `${(timeLeft / 60) * 100}%` }}></div>
              <div className="cyber-timer-grid"></div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= 2. ЦЕНТРАЛЬНАЯ ЧАСТЬ (ПОЛЕ БОЯ) ================= */}
      <main className="battlefield">
        
        {/* Стопка сброса (слева) */}
        <div className="discard-pile">
          <div className="discard-bg"></div>
          <span className="discard-label">СБРОС</span>
        </div>

        {/* Игровая зона (центр) */}
        <div className="center-cards-area">
          <div className="threat-container">
            
            {/* СТАДИЯ 1: Сканирование */}
            {threatStatus === 'scan' && (
              <div className="scan-trigger">
                <div className="scanner-line"></div>
                <h2 className="scan-text">СКАНИРОВАНИЕ СЕТИ...</h2>
              </div>
            )}

           {/* СТАДИЯ 2: Острый неоновый треугольник по вашему референсу */}
           {threatStatus === 'warning' && (
              <div className="warning-trigger">
                <div className="cyber-triangle-wrapper pulse-neon">
                  <svg viewBox="0 0 100 100" className="cyber-triangle-neon">
                    {/* Острый внешний контур (без скруглений) */}
                    <polygon 
                      points="50,10 90,85 10,85" 
                      fill="none" 
                      stroke="#E34234" 
                      strokeWidth="4" 
                      strokeLinejoin="miter" 
                    />
                    
                    {/* Строгий прямоугольный восклицательный знак */}
                    <rect x="47.5" y="30" width="5" height="30" fill="#E34234" />
                    <rect x="47.5" y="70" width="5" height="5" fill="#E34234" />
                  </svg>
                </div>
                <h2 className="warning-text-neon">ВНИМАНИЕ</h2>
              </div>
            )}
            
            {/* СТАДИЯ 3: Динамическая Карта Угрозы */}
            {threatStatus === 'revealed' && (
              <div className="threat-card">
              <div className="threat-overlay">
                <div className="threat-header">SYS.THREAT //</div>
                <div className="threat-title">{currentThreat.title}</div>
                {/* Иллюстрация угрозы по центру */}
                <div
                  className="threat-card-image"
                  style={{ backgroundImage: `url('./assets/${currentThreat.bgImg}')` }}
                ></div>

                <div className="threat-desc">{currentThreat.desc}</div>
                <div className="threat-footer">
                  СИЛА: <span className="threat-power">{currentThreat.power}</span>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Спасательный круг (справа) */}
        <div className="lifebuoy-container">
          <button className="cyber-lifebuoy-btn" title="События и Задачи">
            <span className="lifebuoy-symbol">?</span>
          </button>
          <div className="lifebuoy-label">ЗАДАЧА</div>
        </div>
      </main>

      {/* ================= 3. НИЖНИЙ БЛОК (РУКА ИГРОКА) ================= */}
      <footer className="hud-footer">
        
        {/* Левая часть: Кнопки действий */}
        <div className="action-panel">
          <button className="cyber-action-btn">
            <span className="btn-glitch-text">СБРОС РЕСУРСА</span>
          </button>
          <button className="cyber-action-btn">
            <span className="btn-glitch-text">ПАС / РЕМОНТ</span>
          </button>
          
          {/* Акцентная кнопка уникального навыка персонажа */}
          <button className="cyber-skill-btn" title="Применить навык роли">
            <svg viewBox="0 0 24 24" className="skill-icon">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#00e5ff" />
            </svg>
            <span className="skill-label">НАВЫК</span>
          </button>
        </div>

        {/* Правая часть: Веер карт защиты */}
        <div className="player-hand-container">
          {INITIAL_HAND.map((card, index) => (
            <div key={card.id} className={`defense-card card-pos-${index + 1}`}>
              <div className="def-card-inner">
                {/* Верхняя техническая панель карты */}
                <div className="def-card-header">
                  <span className="def-type">SYS.DEF //</span>
                  <span className="def-id">0{index + 1}</span>
                </div>
                
                {/* Название */}
                <h3 className="def-card-title">{card.title}</h3>
                
                {/* ИЛЛЮСТРАЦИЯ КАРТЫ */}
                <div 
                  className="def-card-image-placeholder"
                  style={{ backgroundImage: `url('./assets/${card.bgImg}')` }}
                ></div>
                
                {/* Описание */}
                <div className="def-card-desc">{card.desc}</div>
              </div>
            </div>
          ))}
        </div>

      </footer>

    </div>
  );
}