import './App.css';

function App() {
  return (
    <div className="popup-container">
      <div className="logo">🔍</div>
      <h1>Blinq Inspector</h1>
      <p className="description">
        A floating, draggable inspector panel for React and HTML elements
      </p>

      <div className="info-box">
        <div className="info-title">✨ How to use:</div>
        <ol className="steps">
          <li>Look for the <strong>blue floating button</strong> on the page</li>
          <li>Or press <kbd>Cmd/Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>I</kbd></li>
          <li>Click "Pick Element" to inspect any element</li>
        </ol>
      </div>

      <div className="features">
        <div className="feature">
          <span className="icon">⚛️</span>
          <span>React components</span>
        </div>
        <div className="feature">
          <span className="icon">🎨</span>
          <span>CSS styles</span>
        </div>
        <div className="feature">
          <span className="icon">🖱️</span>
          <span>Draggable panel</span>
        </div>
      </div>
    </div>
  );
}

export default App;
