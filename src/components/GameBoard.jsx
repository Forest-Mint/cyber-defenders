import React, { useState, useEffect, useCallback } from 'react';
import { THREATS_DB, DEFENSE_DB, QUESTIONS_DB, shuffleArray } from '../data/gameData';
import './GameBoard.css';

const TOTAL_ROUNDS = 6;
const MAX_HEALTH = 10;
const ROUND_TIME = 60;

export default function GameBoard({ playerRole = 'PROGRAMMER', onBack }) {
  const roleKey = playerRole.toLowerCase();

  const [health, setHealth] = useState(MAX_HEALTH);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);

  // Очередь из 6 уникальных угроз на всю партию
  const [threatQueue, setThreatQueue] = useState(() => shuffleArray(THREATS_DB).slice(0, TOTAL_ROUNDS));
  const [threatStatus, setThreatStatus] = useState('scan'); // 'scan' | 'warning' | 'revealed'

  // Рука игрока (4 уникальные карты) и стопка сброса
  const [hand, setHand] = useState(() => shuffleArray(DEFENSE_DB).slice(0, 4));
  const [discardPile, setDiscardPile] = useState([]);

  // Викторина «Спасательный круг»
  const [usedQuestionIds, setUsedQuestionIds] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswerIdx, setQuizAnswerIdx] = useState(null);

  // Уведомление результата хода и навыки
  const [feedback, setFeedback] = useState(null); // { type: 'ideal'|'partial'|'error'|'info', title, text }
  const [skillUsed, setSkillUsed] = useState(false);
  const [doubleQuizActive, setDoubleQuizActive] = useState(false);

  // Статистика и статус партии
  const [stats, setStats] = useState({ ideal: 0, partial: 0, quiz: 0, errors: 0 });
  const [gameOver, setGameOver] = useState(null); // null | 'victory' | 'defeat'

  const currentThreat = threatQueue[round - 1] || THREATS_DB[0];
  const isActionLocked = threatStatus !== 'revealed' || Boolean(activeQuiz) || Boolean(feedback) || Boolean(gameOver);

  // Переход к следующему раунду или завершение игры
  const advanceRound = useCallback((nextHealth) => {
    if (nextHealth <= 0) {
      setGameOver('defeat');
      return;
    }
    if (round >= TOTAL_ROUNDS) {
      setGameOver('victory');
      return;
    }
    setRound((r) => r + 1);
    setTimeLeft(ROUND_TIME);
    setThreatStatus('scan');
  }, [round]);

  // Показ короткого уведомления и переход дальше
  const showFeedbackAndContinue = useCallback((fb, nextHealth, shouldAdvance = true) => {
    setFeedback(fb);
    setTimeout(() => {
      setFeedback(null);
      if (shouldAdvance) {
        advanceRound(nextHealth);
      }
    }, 2000);
  }, [advanceRound]);

  // Анимация появления угрозы в начале каждого раунда
  useEffect(() => {
    if (gameOver) return;
    setThreatStatus('scan');
    const scanTimer = setTimeout(() => setThreatStatus('warning'), 1200);
    const revealTimer = setTimeout(() => setThreatStatus('revealed'), 2600);
    return () => {
      clearTimeout(scanTimer);
      clearTimeout(revealTimer);
    };
  }, [round, gameOver]);

  // Таймер раунда (идёт только когда угроза открыта и нет паузы/викторины)
  useEffect(() => {
    if (isActionLocked) return;

    if (timeLeft <= 0) {
      const nextHealth = Math.max(0, health - 1);
      setHealth(nextHealth);
      setStats((s) => ({ ...s, errors: s.errors + 1 }));
      showFeedbackAndContinue(
        {
          type: 'error',
          title: 'ВРЕМЯ ВЫШЛО // -1 HP',
          text: 'Угроза не была нейтрализована вовремя.'
        },
        nextHealth,
        true
      );
      return;
    }

    const timerId = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timerId);
  }, [timeLeft, isActionLocked, health, showFeedbackAndContinue]);

  // Вспомогательная функция: заменить сыгранную карту на новую уникальную
  const replaceCardInHand = (playedCard) => {
    setDiscardPile((prev) => [...prev, playedCard]);
    setHand((prevHand) => {
      const remaining = prevHand.filter((c) => c.id !== playedCard.id);
      const remainingIds = new Set(remaining.map((c) => c.id));
      const pool = DEFENSE_DB.filter((c) => !remainingIds.has(c.id) && c.id !== playedCard.id);
      const nextCard = pool[Math.floor(Math.random() * pool.length)] || DEFENSE_DB[0];
      return [...remaining, nextCard];
    });
  };

  // 1. РОЗЫГРЫШ КАРТЫ ЗАЩИТЫ ИЗ ВЕЕРА
  const handlePlayCard = (card) => {
    if (isActionLocked) return;

    replaceCardInHand(card);

    if (card.id === currentThreat.ideal) {
      setScore((s) => s + 100);
      setStats((s) => ({ ...s, ideal: s.ideal + 1 }));
      showFeedbackAndContinue(
        { type: 'ideal', title: 'ИДЕАЛЬНАЯ ЗАЩИТА // +100', text: currentThreat.idealText },
        health,
        true
      );
    } else if (card.id === currentThreat.partial) {
      setScore((s) => s + 50);
      setStats((s) => ({ ...s, partial: s.partial + 1 }));
      showFeedbackAndContinue(
        { type: 'partial', title: 'ЧАСТИЧНАЯ ЗАЩИТА // +50', text: currentThreat.partialText },
        health,
        true
      );
    } else {
      const nextHealth = Math.max(0, health - 1);
      setHealth(nextHealth);
      setStats((s) => ({ ...s, errors: s.errors + 1 }));
      showFeedbackAndContinue(
        {
          type: 'error',
          title: 'ОШИБКА ЗАЩИТЫ // -1 HP',
          text: `Карта «${card.title}» не подходит против «${currentThreat.title}».`
        },
        nextHealth,
        true
      );
    }
  };

  // 2. СПАСАТЕЛЬНЫЙ КРУГ («ЗАДАЧА»)
  const handleOpenQuiz = () => {
    if (isActionLocked) return;
    let available = QUESTIONS_DB.filter((q) => !usedQuestionIds.includes(q.id));
    if (available.length === 0) {
      available = QUESTIONS_DB;
      setUsedQuestionIds([]);
    }
    const picked = available[Math.floor(Math.random() * available.length)];
    setUsedQuestionIds((prev) => [...prev, picked.id]);
    setQuizAnswerIdx(null);
    setActiveQuiz(picked);
  };

  const handleAnswerQuiz = (optionIdx) => {
    if (!activeQuiz || quizAnswerIdx !== null) return;
    setQuizAnswerIdx(optionIdx);

    const isCorrect = optionIdx === activeQuiz.correct;
    const reward = doubleQuizActive ? 300 : 150;

    setTimeout(() => {
      setActiveQuiz(null);
      setQuizAnswerIdx(null);

      if (isCorrect) {
        setDoubleQuizActive(false);
        setScore((s) => s + reward);
        setStats((s) => ({ ...s, quiz: s.quiz + 1 }));
        showFeedbackAndContinue(
          {
            type: 'ideal',
            title: `ЗАДАЧА РЕШЕНА // +${reward}`,
            text: 'Угроза нейтрализована за счёт знаний кибербезопасности!'
          },
          health,
          true
        );
      } else {
        const nextHealth = Math.max(0, health - 1);
        setHealth(nextHealth);
        setStats((s) => ({ ...s, errors: s.errors + 1 }));
        showFeedbackAndContinue(
          {
            type: 'error',
            title: 'НЕВЕРНЫЙ ОТВЕТ // -1 HP',
            text: `Правильный вариант: ${activeQuiz.options[activeQuiz.correct]}`
          },
          nextHealth,
          true
        );
      }
    }, 1000);
  };

  // 3. СБРОС РЕСУРСА (-1 HP, полная замена 4 карт в руке)
  const handleResetHand = () => {
    if (isActionLocked) return;
    if (health <= 1) {
      showFeedbackAndContinue(
        { type: 'error', title: 'НЕДОСТАТОЧНО HP', text: 'Слишком низкое здоровье для сброса ресурса.' },
        health,
        false
      );
      return;
    }
    const nextHealth = health - 1;
    setHealth(nextHealth);
    setDiscardPile((prev) => [...prev, ...hand]);
    setHand(shuffleArray(DEFENSE_DB).slice(0, 4));
    showFeedbackAndContinue(
      { type: 'info', title: 'РУКА ОБНОВЛЕНА // -1 HP', text: 'Загружены 4 новые карты защиты.' },
      nextHealth,
      false
    );
  };

  // 4. ПАС / РЕМОНТ (+1 HP, пропуск раунда)
  const handlePassRepair = () => {
    if (isActionLocked) return;
    const nextHealth = Math.min(MAX_HEALTH, health + 1);
    setHealth(nextHealth);
    showFeedbackAndContinue(
      { type: 'info', title: 'РЕМОНТ СИСТЕМЫ // +1 HP', text: 'Вы пропустили раунд и восстановили целостность.' },
      nextHealth,
      true
    );
  };

  // 5. УНИКАЛЬНЫЙ НАВЫК ПЕРСОНАЖА (1 раз за партию)
  const handleUseSkill = () => {
    if (isActionLocked || skillUsed) return;
    setSkillUsed(true);

    if (roleKey.includes('program') || roleKey.includes('програм')) {
      const nextThreat = threatQueue[round];
      showFeedbackAndContinue(
        {
          type: 'info',
          title: 'НАВЫК: СКАН СЕТИ',
          text: nextThreat
            ? `В следующем раунде атакует: ${nextThreat.title}`
            : 'Это финальный раунд — следующих угроз нет.'
        },
        health,
        false
      );
    } else if (roleKey.includes('business') || roleKey.includes('бизнес')) {
      const idealCard = DEFENSE_DB.find((c) => c.id === currentThreat.ideal);
      const others = shuffleArray(DEFENSE_DB.filter((c) => c.id !== idealCard.id)).slice(0, 3);
      setHand(shuffleArray([idealCard, ...others]));
      showFeedbackAndContinue(
        { type: 'ideal', title: 'НАВЫК: ИНВЕСТИЦИЯ', text: 'В вашу руку доставлена идеальная карта защиты!' },
        health,
        false
      );
    } else if (roleKey.includes('parent') || roleKey.includes('родит')) {
      setScore((s) => s + 100);
      showFeedbackAndContinue(
        { type: 'ideal', title: 'НАВЫК: РОДИТЕЛЬСКИЙ КОНТРОЛЬ // +100', text: 'Текущая угроза мгновенно заблокирована!' },
        health,
        true
      );
    } else if (roleKey.includes('teach') || roleKey.includes('учител')) {
      setDoubleQuizActive(true);
      showFeedbackAndContinue(
        { type: 'info', title: 'НАВЫК: ЭКСПЕРТ', text: 'Следующая решённая «ЗАДАЧА» принесёт 300 очков вместо 150!' },
        health,
        false
      );
    } else {
      setTimeLeft((t) => t + 15);
      showFeedbackAndContinue(
        { type: 'info', title: 'НАВЫК: ПРОДЛЕНИЕ ДЕДЛАЙНА', text: 'К таймеру раунда добавлено +15 секунд!' },
        health,
        false
      );
    }
  };

  // Рестарт партии
  const handleRestart = () => {
    setHealth(MAX_HEALTH);
    setRound(1);
    setScore(0);
    setTimeLeft(ROUND_TIME);
    setThreatQueue(shuffleArray(THREATS_DB).slice(0, TOTAL_ROUNDS));
    setHand(shuffleArray(DEFENSE_DB).slice(0, 4));
    setDiscardPile([]);
    setUsedQuestionIds([]);
    setActiveQuiz(null);
    setFeedback(null);
    setSkillUsed(false);
    setDoubleQuizActive(false);
    setStats({ ideal: 0, partial: 0, quiz: 0, errors: 0 });
    setGameOver(null);
    setThreatStatus('scan');
  };

  const healthPercent = (health / MAX_HEALTH) * 100;
  const healthBonus = gameOver === 'victory' ? health * 20 : 0;
  const totalScore = score + healthBonus;
  const lastDiscarded = discardPile[discardPile.length - 1];

  return (
    <div className="game-board-layout">
      {/* ================= 1. ВЕРХНИЙ БЛОК (HUD) ================= */}
      <header className="hud-header">
        <div className="hud-top-left">
          <div className="player-avatar-box">
            <img
              src={`./assets/${roleKey}.png`}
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

            <div className="cyber-health-panel">
              <div className="health-heart-box">♥</div>
              <div className="health-blocks-track">
                {[...Array(MAX_HEALTH)].map((_, i) => (
                  <div key={i} className={`tech-health-block ${i < health ? 'filled' : 'empty'}`}></div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="hud-top-center">
          <div className="cyber-round-minimal">
            <div className="minimal-header">
              <span className="minimal-label">SYS.PHASE</span>
              <span className="minimal-status">SCORE: {score}</span>
            </div>

            <div className="minimal-values">
              <span className="min-current">0{round}</span>
              <span className="min-divider">//</span>
              <span className="min-total">0{TOTAL_ROUNDS}</span>
            </div>

            <div className="minimal-progress-track">
              {[...Array(TOTAL_ROUNDS)].map((_, i) => (
                <div key={i} className={`min-round-dot ${i < round ? 'active' : ''}`}></div>
              ))}
            </div>
          </div>
        </div>

        <div className="hud-top-right">
          <div className="cyber-timer-wrapper">
            <div className="timer-header">
              <span className="timer-label">SYS.TIMER //</span>
              <span className="timer-value">00:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}</span>
            </div>
            <div className="cyber-timer-track">
              <div className="cyber-timer-fill" style={{ width: `${Math.min(100, (timeLeft / ROUND_TIME) * 100)}%` }}></div>
              <div className="cyber-timer-grid"></div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= 2. ЦЕНТРАЛЬНАЯ ЧАСТЬ (ПОЛЕ БОЯ) ================= */}
      <main className="battlefield">
        <div className="discard-pile">
          <div
            className="discard-bg"
            style={lastDiscarded ? { backgroundImage: `url('./assets/${lastDiscarded.bgImg}')`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.65 } : undefined}
          >
            {discardPile.length > 0 && <span className="discard-count">{discardPile.length}</span>}
          </div>
          <span className="discard-label">СБРОС</span>
        </div>

        <div className="center-cards-area">
          <div className="threat-container">
            {threatStatus === 'scan' && (
              <div className="scan-trigger">
                <div className="scanner-line"></div>
                <h2 className="scan-text">СКАНИРОВАНИЕ СЕТИ...</h2>
              </div>
            )}

            {threatStatus === 'warning' && (
              <div className="warning-trigger">
                <div className="cyber-triangle-wrapper pulse-neon">
                  <svg viewBox="0 0 100 100" className="cyber-triangle-neon">
                    <polygon
                      points="50,10 90,85 10,85"
                      fill="none"
                      stroke="#E34234"
                      strokeWidth="4"
                      strokeLinejoin="miter"
                    />
                    <rect x="47.5" y="30" width="5" height="30" fill="#E34234" />
                    <rect x="47.5" y="70" width="5" height="5" fill="#E34234" />
                  </svg>
                </div>
                <h2 className="warning-text-neon">ВНИМАНИЕ</h2>
              </div>
            )}

            {threatStatus === 'revealed' && (
              <div className="threat-card">
                <div className="threat-overlay">
                  <div className="threat-header">SYS.THREAT //</div>
                  <div className="threat-title">{currentThreat.title}</div>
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

        <div className="lifebuoy-container">
          <button
            className="cyber-lifebuoy-btn"
            title="Спасательный круг: решить задачу"
            onClick={handleOpenQuiz}
            disabled={isActionLocked}
          >
            <span className="lifebuoy-symbol">?</span>
          </button>
          <div className="lifebuoy-label">ЗАДАЧА</div>
        </div>
      </main>

      {/* ================= 3. НИЖНИЙ БЛОК (РУКА ИГРОКА) ================= */}
      <footer className="hud-footer">
        <div className="action-panel">
          <button className="cyber-action-btn" onClick={handleResetHand} disabled={isActionLocked}>
            <span className="btn-glitch-text">СБРОС РЕСУРСА</span>
          </button>
          <button className="cyber-action-btn" onClick={handlePassRepair} disabled={isActionLocked}>
            <span className="btn-glitch-text">ПАС / РЕМОНТ</span>
          </button>

          <button
            className={`cyber-skill-btn ${skillUsed ? 'used' : ''}`}
            title="Применить навык роли (1 раз за игру)"
            onClick={handleUseSkill}
            disabled={isActionLocked || skillUsed}
          >
            <svg viewBox="0 0 24 24" className="skill-icon">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#00e5ff" />
            </svg>
            <span className="skill-label">{skillUsed ? 'ИСПОЛЬЗОВАН' : 'НАВЫК'}</span>
          </button>
        </div>

        <div className="player-hand-container">
          {hand.map((card, index) => (
            <div
              key={card.id}
              className={`defense-card card-pos-${index + 1}`}
              onClick={() => handlePlayCard(card)}
            >
              <div className="def-card-inner">
                <div className="def-card-header">
                  <span className="def-type">SYS.DEF //</span>
                  <span className="def-id">0{index + 1}</span>
                </div>
                <h3 className="def-card-title">{card.title}</h3>
                <div
                  className="def-card-image-placeholder"
                  style={{ backgroundImage: `url('./assets/${card.bgImg}')` }}
                ></div>
                <div className="def-card-desc">{card.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </footer>

      {/* ================= ВСПЛЫВАЮЩЕЕ УВЕДОМЛЕНИЕ ХОДА ================= */}
      {feedback && (
        <div className={`cyber-feedback-toast ${feedback.type}`}>
          <div className="feedback-title">{feedback.title}</div>
          <div className="feedback-text">{feedback.text}</div>
        </div>
      )}

     {/* ================= ПАНЕЛЬ «СПАСАТЕЛЬНЫЙ КРУГ» ПОВЕРХ КНОПКИ ЗАДАЧИ ================= */}
     {activeQuiz && (
        <div className="quiz-overlay-right">
          <div className="quiz-modal">
            <div className="modal-holo-accent top-left"></div>
            <div className="modal-holo-accent bottom-right"></div>
            <div className="quiz-badge">
              СПАСАТЕЛЬНЫЙ КРУГ // {activeQuiz.type}
              {doubleQuizActive ? ' • x2 ОЧКОВ' : ''}
            </div>
            <h3 className="quiz-question">{activeQuiz.question}</h3>
            <div className="quiz-options">
              {activeQuiz.options.map((opt, idx) => {
                const letters = ['А', 'Б', 'В'];
                let stateClass = '';
                if (quizAnswerIdx !== null) {
                  if (idx === activeQuiz.correct) stateClass = 'correct';
                  else if (idx === quizAnswerIdx) stateClass = 'wrong';
                }
                return (
                  <button
                    key={idx}
                    className={`quiz-option-btn ${stateClass}`}
                    onClick={() => handleAnswerQuiz(idx)}
                    disabled={quizAnswerIdx !== null}
                  >
                    <span className="quiz-letter">{letters[idx]})</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= ФИНАЛЬНЫЙ ЭКРАН (ПОБЕДА / СБОЙ) ================= */}
      {gameOver && (
        <div className="game-modal-overlay">
          <div className={`endgame-modal ${gameOver}`}>
            <div className="modal-holo-accent top-left"></div>
            <div className="modal-holo-accent bottom-right"></div>

            <div className="endgame-badge">
              {gameOver === 'victory' ? 'SYS.STATUS // SECURED' : 'SYS.ERROR // CRITICAL FAILURE'}
            </div>
            <h2 className="endgame-title">
              {gameOver === 'victory' ? 'СИСТЕМА ЗАЩИЩЕНА' : 'КРИТИЧЕСКИЙ СБОЙ'}
            </h2>

            <div className="endgame-stats">
              <div className="stat-row">
                <span>Очки за раунды</span>
                <span className="stat-val">{score}</span>
              </div>
              <div className="stat-row">
                <span>Бонус за здоровье ({health} × 20)</span>
                <span className="stat-val bonus">+{healthBonus}</span>
              </div>
              <div className="stat-row total">
                <span>ИТОГОВЫЙ СЧЁТ</span>
                <span>{totalScore}</span>
              </div>
              <div className="stat-sub">
                <span>Идеальных: <b>{stats.ideal}</b></span>
                <span>Частичных: <b>{stats.partial}</b></span>
                <span>Задач: <b>{stats.quiz}</b></span>
                <span>Ошибок: <b>{stats.errors}</b></span>
              </div>
            </div>

            <div className="endgame-actions">
              <button className="endgame-btn primary" onClick={handleRestart}>
                [ ИГРАТЬ СНОВА ]
              </button>
              {onBack && (
                <button className="endgame-btn" onClick={onBack}>
                  В ГЛАВНОЕ МЕНЮ
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}