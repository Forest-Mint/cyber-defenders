import { useState, useCallback } from 'react';
import LoadingScreen from './components/LoadingScreen';
import MainMenu from './components/MainMenu';
import RoleSelect from './components/RoleSelect';
// Подключаем наши новые экраны
import Lobby from './components/Lobby';
import GameBoard from './components/GameBoard';
import './App.css';

function App() {
  const [currentScreen, setCurrentScreen] = useState('loading');
  
  // Состояние для хранения выбранного режима игры (training, race, security)
  const [selectedMode, setSelectedMode] = useState(null);
  
  // НОВОЕ: Состояние для хранения роли, которую выбрал игрок
  const [playerRole, setPlayerRole] = useState(null);

  const handleLoadingFinish = () => {
    setCurrentScreen('menu');
  };

  // Функция для перехода из меню на выбор роли
  const handleStartGame = (mode) => {
    setSelectedMode(mode); // Запоминаем режим
    setCurrentScreen('role_select');
  };

  // Функция возврата назад в меню
  const handleBackToMenu = () => {
    setSelectedMode(null);
    setCurrentScreen('menu');
  };
  
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const target = document.querySelector('.app-container') || document.documentElement;
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.log('Fullscreen не поддерживается или заблокирован:', err);
    }
  }, []);

  return (
    <div className="app-container">
      {/* Заглушка для вертикального экрана на телефоне */}
      <div className="rotate-device-overlay">
        <div className="rotate-box">
          <div className="rotate-icon">📱 ↻</div>
          <h2>ПОВЕРНИТЕ УСТРОЙСТВО</h2>
          <p>СИСТЕМА «КИБЕРЗАЩИТНИКИ» ТРЕБУЕТ ГОРИЗОНТАЛЬНЫЙ РЕЖИМ</p>
        </div>
      </div>
      
      {currentScreen === 'loading' && (
        <LoadingScreen onFinishLoading={handleLoadingFinish} />
      )}
      
      {currentScreen === 'menu' && (
        <MainMenu
          onGoToRoleSelect={handleStartGame}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* Экран выбора роли с настроенными переходами */}
      {currentScreen === 'role_select' && (
        <RoleSelect 
          selectedMode={selectedMode} 
          onBack={handleBackToMenu} 
          // Прямой переход: Одиночный режим -> Игровая доска
          onStartGame={(role) => {
            setPlayerRole(role);
            setCurrentScreen('game_board');
          }}
          // Сетевой переход: Соревновательный режим -> Лобби
          onJoinLobby={(role) => {
            setPlayerRole(role);
            setCurrentScreen('lobby');
          }}
        />
      )}

      {/* НОВОЕ: Сетевое лобби */}
      {currentScreen === 'lobby' && (
        <Lobby
          // Безопасно передаем роль
          playerRole={playerRole?.name || playerRole} 
          onBack={() => setCurrentScreen('role_select')}
          // После окончания таймера в лобби -> Игровая доска
          onStartGame={() => setCurrentScreen('game_board')} 
        />
      )}

      {/* НОВОЕ: Игровая доска */}
      {currentScreen === 'game_board' && (
        <GameBoard 
          playerRole={playerRole?.name || playerRole} 
          // Если захотите добавить кнопку выхода из игры в меню
          onBack={() => setCurrentScreen('menu')} 
        />
      )}

    </div>
  );
}

export default App;