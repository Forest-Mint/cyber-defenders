import React, { useState, useEffect, useCallback, useRef } from 'react';
import { THREATS_DB, DEFENSE_DB, QUESTIONS_DB, ROLE_RESOURCES, shuffleArray } from '../data/gameData';
import { recordGameResult } from '../utils/profileStorage';
import './GameBoard.css';
import { soundManager } from '../utils/soundManager';
  
const TOTAL_ROUNDS = 6;
const MAX_HEALTH = 10;
const ROUND_TIME = 60;
const RESOURCE_LABELS = { time: 'TME', money: 'MNY', data: 'DAT' };
const TUTORIAL_SEEN_KEY = 'cyberdefenders_tutorial_seen_v1';

const TUTORIAL_STEPS = [
  {
    code: 'BRIEFING 01 // ЗАДАЧА МИССИИ',
    title: 'ДОБРО ПОЖАЛОВАТЬ В СИСТЕМУ',
    text: 'Впереди 6 волн кибератак. Ваша цель — удержать здоровье системы (SYS.HEALTH) выше нуля и набрать максимум очков.',
    items: [
      { badge: 'ИДЕАЛЬНАЯ КАРТА', badgeClass: 'ideal', desc: '+100 очков и +1 случайный ресурс.' },
      { badge: 'ЧАСТИЧНАЯ ЗАЩИТА', badgeClass: 'partial', desc: '+50 очков — угроза смягчена без потерь.' },
      { badge: 'ОШИБКА / ТАЙМЕР', badgeClass: 'error', desc: '-1 HP к здоровью системы.' }
    ]
  },
  {
    code: 'BRIEFING 02 // РЕСУРСЫ В HUD',
    title: 'ЧТО ТАКОЕ TME, MNY И DAT',
    text: 'Под полосой здоровья расположены ваши ресурсы. На них можно нажимать прямо во время хода — каждый даёт свой бонус:',
    items: [
      { badge: 'TME • ВРЕМЯ', badgeClass: 'time', desc: 'Добавляет +20 секунд к таймеру текущего раунда.' },
      { badge: 'MNY • ДЕНЬГИ', badgeClass: 'money', desc: 'Экстренный ремонт: +1 HP без пропуска хода.' },
      { badge: 'DAT • ДАННЫЕ', badgeClass: 'data', desc: 'Дешифровка: подсвечивает подходящую карту в руке.' }
    ],
    note: 'Ресурсы пополняются за идеальную защиту, «Задачу» и ремонт. В конце победы каждый оставшийся ресурс даёт +20 очков.'
  },
  {
    code: 'BRIEFING 03 // ПАНЕЛЬ ДЕЙСТВИЙ',
    title: 'ЕСЛИ НЕТ НУЖНОЙ КАРТЫ',
    text: 'Когда в руке не оказалось подходящей защиты, используйте тактические инструменты по краям стола:',
    items: [
      { badge: 'ЗАДАЧА (?)', badgeClass: 'ideal', desc: 'Спасательный круг: верный ответ даёт +150 очков и +1 DAT.' },
      { badge: 'СБРОС РЕСУРСА', badgeClass: 'info', desc: 'Тратит 1 ресурс и выдаёт 4 новые карты защиты.' },
      { badge: 'ПАС / РЕМОНТ', badgeClass: 'info', desc: 'Пропуск раунда: восстанавливает +1 HP и +1 ресурс.' },
      { badge: 'НАВЫК РОЛИ', badgeClass: 'data', desc: 'Уникальная способность персонажа (1 раз за партию).' }
    ]
  },
  {
    code: 'BRIEFING 04 // ГОТОВНОСТЬ',
    title: 'УПРАВЛЕНИЕ И ЗАПУСК',
    text: 'На компьютере карта разыгрывается одним кликом. На телефоне: первый тап поднимает карту, чтобы спокойно прочитать текст, второй тап — разыгрывает её.',
    items: [],
    note: 'Этот инструктаж всегда можно открыть повторно кнопкой «? ИНСТРУКТАЖ» в правом верхнем углу экрана.'
  }
];

export default function GameBoard({ playerRole = 'PROGRAMMER', onBack }) {
  const roleKey = playerRole.toLowerCase();

  const [health, setHealth] = useState(MAX_HEALTH);
  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME);
  const getInitialResources = () => ({ ...(ROLE_RESOURCES[roleKey] || { time: 1, money: 1, data: 1 }) });
  const [resources, setResources] = useState(getInitialResources);

  // Очередь из 6 уникальных угроз на всю партию
  const [threatQueue, setThreatQueue] = useState(() => shuffleArray(THREATS_DB).slice(0, TOTAL_ROUNDS));
  const [threatStatus, setThreatStatus] = useState('scan'); // 'scan' | 'warning' | 'revealed'

  // Рука игрока (4 уникальные карты) и стопка сброса
  const [hand, setHand] = useState(() => shuffleArray(DEFENSE_DB).slice(0, 4));
  const [discardPile, setDiscardPile] = useState([]);

  // Подсветка карты после клика по DAT (дешифровка) и выбор карты на телефоне (2-тап)
  const [hintInfo, setHintInfo] = useState(null); // { id: string, level: 'ideal' | 'partial' } | null
  const [selectedCardId, setSelectedCardId] = useState(null);

  // Викторина «Спасательный круг»
  const [usedQuestionIds, setUsedQuestionIds] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswerIdx, setQuizAnswerIdx] = useState(null);

  // Уведомление результата хода и навыки
  const [feedback, setFeedback] = useState(null);
  const [skillUsed, setSkillUsed] = useState(false);
  const [doubleQuizActive, setDoubleQuizActive] = useState(false);

  // Вводный инструктаж и подтверждение выхода в меню
  const [showTutorial, setShowTutorial] = useState(() => {
    try {
      return !localStorage.getItem(TUTORIAL_SEEN_KEY);
    } catch {
      return true;
    }
  });
  const [tutorialStep, setTutorialStep] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Статистика, финал и награда за партию (XP + достижения)
  const [stats, setStats] = useState({ ideal: 0, partial: 0, quiz: 0, errors: 0 });
  const [gameOver, setGameOver] = useState(null); // null | 'victory' | 'defeat'
  const [matchReward, setMatchReward] = useState(null);
  const rewardRecordedRef = useRef(false);

  const currentThreat = threatQueue[round - 1] || THREATS_DB[0];
  const isActionLocked =
    threatStatus !== 'revealed' ||
    Boolean(activeQuiz) ||
    Boolean(feedback) ||
    Boolean(gameOver) ||
    showTutorial ||
    showExitConfirm;
  const isMobileTwoTap = () => window.matchMedia('(hover: none), (max-height: 500px)').matches;

  const healthPercent = (health / MAX_HEALTH) * 100;
  const totalResources = resources.time + resources.money + resources.data;
  const healthBonus = gameOver === 'victory' ? health * 20 : 0;
  const resourcesBonus = gameOver === 'victory' ? totalResources * 20 : 0;
  const totalScore = score + healthBonus + resourcesBonus;
  const lastDiscarded = discardPile[discardPile.length - 1];

  const handleCloseTutorial = () => {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // Игнорируем ограничения приватного режима
    }
    setShowTutorial(false);
    setTutorialStep(0);
  };

  const handleOpenTutorial = () => {
    setSelectedCardId(null);
    setTutorialStep(0);
    setShowTutorial(true);
  };

  // Сохраняем результат партии, начисляем XP и открываем достижения (ровно 1 раз за игру)
  // Сохраняем результат партии, начисляем XP и открываем достижения (ровно 1 раз за игру)
  useEffect(() => {
    if (!gameOver || rewardRecordedRef.current) return;
    rewardRecordedRef.current = true;

    const reward = recordGameResult({
      victory: gameOver === 'victory',
      totalScore,
      health,
      totalResources,
      stats
    });
    setMatchReward(reward);

    soundManager.stopMusic();
    soundManager.playSfx(gameOver === 'victory' ? 'victory' : 'defeat');

    if (reward.leveledUp || reward.newlyUnlocked.length > 0) {
      setTimeout(() => {
        soundManager.playSfx('levelUp');
      }, 1100);
    }
  }, [gameOver, totalScore, health, totalResources, stats]);

  // Начисление +1 ресурса ('random' | 'lowest' | 'time' | 'money' | 'data')
  const grantResource = (mode = 'random') => {
    let key = mode;
    if (mode === 'random') {
      const keys = ['time', 'money', 'data'];
      key = keys[Math.floor(Math.random() * keys.length)];
    } else if (mode === 'lowest') {
      const entries = [
        { k: 'time', v: resources.time },
        { k: 'money', v: resources.money },
        { k: 'data', v: resources.data }
      ];
      entries.sort((a, b) => a.v - b.v);
      key = entries[0].k;
    }
    setResources((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    return RESOURCE_LABELS[key];
  };

  // Переход к следующему раунду или завершение игры
  const advanceRound = useCallback((nextHealth) => {
    setHintInfo(null);
    setSelectedCardId(null);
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

  // Анимация появления угрозы в начале каждого раунда (ждёт закрытия вводного инструктажа)
  useEffect(() => {
    if (gameOver || showTutorial) return;
    if (threatStatus === 'revealed') return;
    setThreatStatus('scan');
    const scanTimer = setTimeout(() => {
      setThreatStatus('warning');
      soundManager.playSfx('warning');
    }, 1200);
    const revealTimer = setTimeout(() => setThreatStatus('revealed'), 2600);
    return () => {
      clearTimeout(scanTimer);
      clearTimeout(revealTimer);
    };
  }, [round, gameOver, showTutorial]);

  // Таймер раунда (автоматически ставится на паузу при открытии инструктажа или окна выхода)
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

  // Заменить сыгранную карту на новую уникальную
  const replaceCardInHand = (playedCard) => {
    setDiscardPile((prev) => [...prev, playedCard]);
    setHand((prevHand) => {
      const remaining = prevHand.filter((c) => c.id !== playedCard.id);
      if (remaining.length >= 4) {
        return remaining;
      }
      const remainingIds = new Set(remaining.map((c) => c.id));
      const pool = DEFENSE_DB.filter((c) => !remainingIds.has(c.id) && c.id !== playedCard.id);
      const nextCard = pool[Math.floor(Math.random() * pool.length)] || DEFENSE_DB[0];
      return [...remaining, nextCard];
    });
  };

  // 1. РОЗЫГРЫШ КАРТЫ ЗАЩИТЫ ИЗ ВЕЕРА
  const handlePlayCard = (card) => {
    if (isActionLocked) return;

    if (isMobileTwoTap() && selectedCardId !== card.id) {
      soundManager.playSfx('click');
      setSelectedCardId(card.id);
      return;
    }

    setSelectedCardId(null);
    setHintInfo(null);
    replaceCardInHand(card);

    if (card.id === currentThreat.ideal) {
      soundManager.playSfx('ideal');
      const gained = grantResource('random');
      setScore((s) => s + 100);
      setStats((s) => ({ ...s, ideal: s.ideal + 1 }));
      showFeedbackAndContinue(
        {
          type: 'ideal',
          title: `ИДЕАЛЬНАЯ ЗАЩИТА // +100 • +1 ${gained}`,
          text: currentThreat.idealText
        },
        health,
        true
      );
    } else if (card.id === currentThreat.partial) {
      soundManager.playSfx('partial');
      setScore((s) => s + 50);
      setStats((s) => ({ ...s, partial: s.partial + 1 }));
      showFeedbackAndContinue(
        { type: 'partial', title: 'ЧАСТИЧНАЯ ЗАЩИТА // +50', text: currentThreat.partialText },
        health,
        true
      );
    } else {
      soundManager.playSfx('error');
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
    soundManager.playSfx('click');
    if (isActionLocked) return;
    setSelectedCardId(null);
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
        soundManager.playSfx('ideal');
        const gained = grantResource('data');
        setDoubleQuizActive(false);
        setScore((s) => s + reward);
        setStats((s) => ({ ...s, quiz: s.quiz + 1 }));
        showFeedbackAndContinue(
          {
            type: 'ideal',
            title: `ЗАДАЧА РЕШЕНА // +${reward} • +1 ${gained}`,
            text: 'Угроза нейтрализована за счёт знаний кибербезопасности!'
          },
          health,
          true
        );
      } else {
        soundManager.playSfx('error');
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

  // 3. КЛИКАБЕЛЬНЫЕ БОНУСЫ РЕСУРСОВ (TME / MNY / DAT)
  const handleUseResource = (type) => {
    soundManager.playSfx('select');
    if (isActionLocked || resources[type] < 1) return;
    setSelectedCardId(null);

    if (type === 'time') {
      setResources((prev) => ({ ...prev, time: prev.time - 1 }));
      setTimeLeft((t) => t + 20);
      showFeedbackAndContinue(
        { type: 'info', title: 'БОНУС ВРЕМЕНИ // -1 TME', text: 'К таймеру текущего раунда добавлено +20 секунд.' },
        health,
        false
      );
    } else if (type === 'money') {
      if (health >= MAX_HEALTH) {
        showFeedbackAndContinue(
          { type: 'info', title: 'ЗДОРОВЬЕ НА МАКСИМУМЕ', text: 'Ремонт не требуется — ресурс MNY сохранён.' },
          health,
          false
        );
        return;
      }
      const nextHealth = Math.min(MAX_HEALTH, health + 1);
      setResources((prev) => ({ ...prev, money: prev.money - 1 }));
      setHealth(nextHealth);
      showFeedbackAndContinue(
        { type: 'ideal', title: 'ЭКСТРЕННЫЙ РЕМОНТ // -1 MNY', text: 'Восстановлено +1 HP без пропуска раунда.' },
        nextHealth,
        false
      );
    } else if (type === 'data') {
      if (hintInfo) {
        showFeedbackAndContinue(
          { type: 'info', title: 'ДЕШИФРОВКА АКТИВНА', text: 'Подходящая карта в руке уже подсвечена.' },
          health,
          false
        );
        return;
      }
      setResources((prev) => ({ ...prev, data: prev.data - 1 }));
      const idealInHand = hand.find((c) => c.id === currentThreat.ideal);
      const partialInHand = hand.find((c) => c.id === currentThreat.partial);

      if (idealInHand) {
        setHintInfo({ id: idealInHand.id, level: 'ideal' });
        showFeedbackAndContinue(
          { type: 'ideal', title: 'ДЕШИФРОВКА // -1 DAT', text: `Найдена идеальная защита: «${idealInHand.title}»!` },
          health,
          false
        );
      } else if (partialInHand) {
        setHintInfo({ id: partialInHand.id, level: 'partial' });
        showFeedbackAndContinue(
          { type: 'partial', title: 'ДЕШИФРОВКА // -1 DAT', text: `Идеальной карты нет, но подойдёт «${partialInHand.title}» (+50).` },
          health,
          false
        );
      } else {
        showFeedbackAndContinue(
          { type: 'error', title: 'ДЕШИФРОВКА // -1 DAT', text: 'В руке нет подходящей карты. Используйте «Сброс ресурса» или «Задачу».' },
          health,
          false
        );
      }
    }
  };

  // 4. СБРОС РЕСУРСА
  const handleResetHand = () => {
    soundManager.playSfx('select');
    if (isActionLocked) return;
    setSelectedCardId(null);

    const entries = [
      { key: 'time', label: 'TME', val: resources.time },
      { key: 'money', label: 'MNY', val: resources.money },
      { key: 'data', label: 'DAT', val: resources.data }
    ];
    entries.sort((a, b) => b.val - a.val);
    const chosen = entries[0];

    if (chosen.val < 1) {
      showFeedbackAndContinue(
        { type: 'error', title: 'НЕТ РЕСУРСОВ', text: 'Запас TME, MNY и DAT исчерпан — сброс невозможен.' },
        health,
        false
      );
      return;
    }

    setResources((prev) => ({ ...prev, [chosen.key]: prev[chosen.key] - 1 }));
    setHintInfo(null);
    setDiscardPile((prev) => [...prev, ...hand]);
    setHand(shuffleArray(DEFENSE_DB).slice(0, 4));
    showFeedbackAndContinue(
      { type: 'info', title: `СБРОС РЕСУРСА // -1 ${chosen.label}`, text: 'В руку загружены 4 новые карты Защиты.' },
      health,
      false
    );
  };

  // 5. ПАС / РЕМОНТ
  const handlePassRepair = () => {
    soundManager.playSfx('select');
    if (isActionLocked) return;
    setSelectedCardId(null);
    const nextHealth = Math.min(MAX_HEALTH, health + 1);
    const gained = grantResource('lowest');
    setHealth(nextHealth);
    showFeedbackAndContinue(
      {
        type: 'info',
        title: `РЕМОНТ СИСТЕМЫ // +1 HP • +1 ${gained}`,
        text: 'Вы пропустили раунд, восстановили целостность и пополнили ресурсы.'
      },
      nextHealth,
      true
    );
  };

  // 6. УНИКАЛЬНЫЙ НАВЫК ПЕРСОНАЖА
  const handleUseSkill = () => {
    soundManager.playSfx('skill');
    if (isActionLocked || skillUsed) return;
    setSelectedCardId(null);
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
      if (resources.money < 1) {
        setSkillUsed(false);
        showFeedbackAndContinue(
          { type: 'error', title: 'НЕТ РЕСУРСА MNY', text: 'Недостаточно ресурса «Деньги» для инвестиции.' },
          health,
          false
        );
        return;
      }

      setResources((prev) => ({ ...prev, money: prev.money - 1 }));
      setHand((prevHand) => {
        const currentIds = new Set(prevHand.map((c) => c.id));
        const pool = shuffleArray(DEFENSE_DB.filter((c) => !currentIds.has(c.id)));
        const extraCards = pool.slice(0, 2);
        return [...prevHand, ...extraCards];
      });

      showFeedbackAndContinue(
        {
          type: 'ideal',
          title: 'НАВЫК: ИНВЕСТИЦИЯ // -1 MNY',
          text: 'В вашу руку добавлены 2 новые карты Защиты!'
        },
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
    soundManager.stopAllSfx();
    soundManager.startMusic();
    rewardRecordedRef.current = false;
    setMatchReward(null);
    setHealth(MAX_HEALTH);
    setRound(1);
    setScore(0);
    setTimeLeft(ROUND_TIME);
    setThreatQueue(shuffleArray(THREATS_DB).slice(0, TOTAL_ROUNDS));
    setHand(shuffleArray(DEFENSE_DB).slice(0, 4));
    setDiscardPile([]);
    setHintInfo(null);
    setSelectedCardId(null);
    setUsedQuestionIds([]);
    setActiveQuiz(null);
    setFeedback(null);
    setSkillUsed(false);
    setDoubleQuizActive(false);
    setStats({ ideal: 0, partial: 0, quiz: 0, errors: 0 });
    setGameOver(null);
    setThreatStatus('scan');
    setResources(getInitialResources());
  };

  const activeTutorial = TUTORIAL_STEPS[tutorialStep];

  return (
    <div className="game-board-layout">
      {/* ================= 1. ВЕРХНИЙ БЛОК (HUD) ================= */}
      <header className="hud-header" onClick={() => setSelectedCardId(null)}>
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

            <div className="resources-hud-bar" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="res-chip res-time"
                onClick={() => handleUseResource('time')}
                disabled={isActionLocked || resources.time < 1}
                title="Потратить 1 TME: +20 сек к таймеру раунда"
              >
                TME <b>{resources.time}</b>
              </button>
              <button
                type="button"
                className="res-chip res-money"
                onClick={() => handleUseResource('money')}
                disabled={isActionLocked || resources.money < 1}
                title="Потратить 1 MNY: +1 HP без пропуска хода"
              >
                MNY <b>{resources.money}</b>
              </button>
              <button
                type="button"
                className="res-chip res-data"
                onClick={() => handleUseResource('data')}
                disabled={isActionLocked || resources.data < 1}
                title="Потратить 1 DAT: подсветить подходящую карту в руке"
              >
                DAT <b>{resources.data}</b>
              </button>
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
          <div className="hud-utility-btns" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="hud-util-btn"
              onClick={handleOpenTutorial}
              title="Открыть инструктаж (пауза)"
            >
              ? ИНСТРУКТАЖ
            </button>
            {onBack && (
              <button
                type="button"
                className="hud-util-btn exit"
                onClick={() => {
                  setSelectedCardId(null);
                  setShowExitConfirm(true);
                }}
                title="Выйти в главное меню"
              >
                ✕ ВЫХОД
              </button>
            )}
          </div>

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
      <main className="battlefield" onClick={() => setSelectedCardId(null)}>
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

        <div className="lifebuoy-container" onClick={(e) => e.stopPropagation()}>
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
          <button
            className="cyber-action-btn"
            onClick={handleResetHand}
            disabled={isActionLocked || totalResources < 1}
            title="Потратить 1 ресурс и обновить 4 карты в руке"
          >
            <span className="btn-glitch-text">СБРОС РЕСУРСА</span>
          </button>
          <button
            className="cyber-action-btn"
            onClick={handlePassRepair}
            disabled={isActionLocked}
            title="Пропустить раунд: +1 HP и +1 ресурс"
          >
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

        <div className={`player-hand-container ${hand.length > 4 ? 'hand-expanded' : ''}`}>
          {hand.map((card, index) => (
            <div
              key={card.id}
              className={`defense-card card-pos-${index + 1} ${hintInfo?.id === card.id ? `hint-${hintInfo.level}` : ''} ${selectedCardId === card.id ? 'card-selected' : ''}`}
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

      {/* ================= ВВОДНЫЙ ИНСТРУКТАЖ (КАТ-СЦЕНА) ================= */}
      {showTutorial && activeTutorial && (
        <div className="game-modal-overlay">
          <div className="tutorial-modal">
            <div className="modal-holo-accent top-left"></div>
            <div className="modal-holo-accent bottom-right"></div>

            <div className="tutorial-top-row">
              <span className="tutorial-code">{activeTutorial.code}</span>
              <button
                type="button"
                className="tutorial-skip-btn"
                onClick={handleCloseTutorial}
              >
                ПРОПУСТИТЬ ✕
              </button>
            </div>

            <h2 className="tutorial-title">{activeTutorial.title}</h2>
            <p className="tutorial-text">{activeTutorial.text}</p>

            {activeTutorial.items.length > 0 && (
              <div className="tutorial-items">
                {activeTutorial.items.map((item, idx) => (
                  <div key={idx} className="tutorial-item-row">
                    <span className={`tutorial-badge ${item.badgeClass}`}>{item.badge}</span>
                    <span className="tutorial-item-desc">{item.desc}</span>
                  </div>
                ))}
              </div>
            )}

            {activeTutorial.note && (
              <div className="tutorial-note">{activeTutorial.note}</div>
            )}

            <div className="tutorial-footer">
              <div className="tutorial-dots">
                {TUTORIAL_STEPS.map((_, idx) => (
                  <span
                    key={idx}
                    className={`tutorial-dot ${idx === tutorialStep ? 'active' : ''}`}
                    onClick={() => setTutorialStep(idx)}
                  ></span>
                ))}
              </div>

              <div className="tutorial-nav-btns">
                {tutorialStep > 0 && (
                  <button
                    type="button"
                    className="endgame-btn"
                    onClick={() => setTutorialStep((s) => s - 1)}
                  >
                    НАЗАД
                  </button>
                )}
                {tutorialStep < TUTORIAL_STEPS.length - 1 ? (
                  <button
                    type="button"
                    className="endgame-btn primary"
                    onClick={() => setTutorialStep((s) => s + 1)}
                  >
                    ДАЛЕЕ →
                  </button>
                ) : (
                  <button
                    type="button"
                    className="endgame-btn primary"
                    onClick={handleCloseTutorial}
                  >
                    [ В БОЙ ]
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= ПОДТВЕРЖДЕНИЕ ВЫХОДА ИЗ ИГРЫ ================= */}
      {showExitConfirm && (
        <div className="game-modal-overlay" onClick={() => setShowExitConfirm(false)}>
          <div className="exit-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-holo-accent top-left"></div>
            <div className="modal-holo-accent bottom-right"></div>

            <div className="endgame-badge">SYS.PAUSE // ВЫХОД</div>
            <h2 className="exit-confirm-title">ПРЕРВАТЬ МИССИЮ?</h2>
            <p className="exit-confirm-text">
              Прогресс текущей партии, очки и опыт за этот матч не сохранятся.
            </p>

            <div className="endgame-actions">
              <button
                type="button"
                className="endgame-btn primary"
                onClick={() => setShowExitConfirm(false)}
              >
                ПРОДОЛЖИТЬ
              </button>
              <button
                type="button"
                className="endgame-btn danger"
                onClick={() => {
                  setShowExitConfirm(false);
                  if (onBack) onBack();
                }}
              >
                В МЕНЮ
              </button>
            </div>
          </div>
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
              <div className="stat-row">
                <span>Бонус за ресурсы ({totalResources} × 20)</span>
                <span className="stat-val bonus">+{resourcesBonus}</span>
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

            {matchReward && (
              <div className="endgame-rewards">
                <div className="reward-xp-row">
                  <span className="reward-xp-badge">+{matchReward.earnedXp} EXP</span>
                  {matchReward.leveledUp && (
                    <span className="reward-lvl-badge">УРОВЕНЬ {matchReward.newLevel}!</span>
                  )}
                </div>
                {matchReward.newlyUnlocked.length > 0 && (
                  <div className="reward-ach-list">
                    <div className="reward-ach-header">НОВЫЕ ДОСТИЖЕНИЯ:</div>
                    <div className="reward-ach-chips">
                      {matchReward.newlyUnlocked.map((ach) => (
                        <span key={ach.id} className="reward-ach-chip">★ {ach.title}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="endgame-actions">
              <button className="endgame-btn primary" onClick={handleRestart}>
                [ ИГРАТЬ СНОВА ]
              </button>
              {onBack && (
                <button
                  className="endgame-btn"
                  onClick={() => {
                    soundManager.stopAllSfx();
                    soundManager.startMusic();
                    onBack();
                  }}
                >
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