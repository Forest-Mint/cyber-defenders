import { useEffect } from 'react';
import './LoadingScreen.css';

function LoadingScreen({ onFinishLoading }) {
  // Этот хук (useEffect) автоматически запустит таймер при открытии экрана
  useEffect(() => {
    // Ждем 3 секунды (3000 миллисекунд), затем вызываем функцию перехода
    const timer = setTimeout(() => {
      onFinishLoading();
    }, 3000);
    
    // Очищаем таймер, если компонент закроется раньше времени
    return () => clearTimeout(timer);
  }, [onFinishLoading]);

  return (
    <div className="loading-container">
      <div className="cyber-terminal">
        <p className="system-text">INITIALIZING...</p>
        <h1 className="glitch-title">КИБЕРЗАЩИТНИКИ</h1>
        <p className="system-text blink">Установка защищенного соединения_</p>
        
        <div className="loading-bar-container">
          <div className="loading-bar-fill"></div>
        </div>
      </div>
    </div>
  );
}

export default LoadingScreen;