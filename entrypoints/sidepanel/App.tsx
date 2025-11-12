import { useState, useEffect } from 'react';
import './App.css';

interface ElementInfo {
  tagName: string;
  id: string;
  className: string;
  isReact: boolean;
  componentName?: string;
  props?: Record<string, any>;
  state?: any;
  styles: Record<string, string>;
  attributes: Array<{ name: string; value: string }>;
  textContent?: string;
}

function App() {
  const [elementInfo, setElementInfo] = useState<ElementInfo | null>(null);
  const [isPickerActive, setIsPickerActive] = useState(false);

  useEffect(() => {
    // Listen for element selection messages
    const handleMessage = (message: any) => {
      if (message.type === 'ELEMENT_SELECTED') {
        setElementInfo(message.data);
        setIsPickerActive(false);
      }
    };

    browser.runtime.onMessage.addListener(handleMessage);

    return () => {
      browser.runtime.onMessage.removeListener(handleMessage);
    };
  }, []);

  const togglePicker = async () => {
    const newState = !isPickerActive;
    setIsPickerActive(newState);

    // Send message to content script
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab.id) {
      browser.tabs.sendMessage(tab.id, {
        type: 'TOGGLE_PICKER',
        active: newState
      });
    }
  };

  return (
    <div className="inspector-container">
      <div className="header">
        <h1>Blinq Inspector</h1>
        <button
          className={`picker-button ${isPickerActive ? 'active' : ''}`}
          onClick={togglePicker}
        >
          {isPickerActive ? '⏸ Stop Picking' : '🎯 Pick Element'}
        </button>
      </div>

      {!elementInfo && (
        <div className="empty-state">
          <p>Click "Pick Element" and select an element on the page to inspect it.</p>
        </div>
      )}

      {elementInfo && (
        <div className={`element-info ${elementInfo.isReact ? 'is-react' : 'is-html'}`}>
          {/* Element Type Badge */}
          <div className="type-banner">
            {elementInfo.isReact ? (
              <div className="banner react-banner">
                <div className="banner-icon">⚛️</div>
                <div className="banner-content">
                  <div className="banner-title">React Component Detected</div>
                  <div className="banner-subtitle">
                    {elementInfo.componentName || 'Component'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="banner html-banner">
                <div className="banner-icon">🏷️</div>
                <div className="banner-content">
                  <div className="banner-title">HTML Element</div>
                  <div className="banner-subtitle">Standard DOM element</div>
                </div>
              </div>
            )}
          </div>

          {/* Element Header */}
          <div className="section">
            <h2>Element</h2>
            <div className="info-row">
              <span className="label">Tag:</span>
              <code>&lt;{elementInfo.tagName}&gt;</code>
            </div>
            {elementInfo.id && (
              <div className="info-row">
                <span className="label">ID:</span>
                <code>#{elementInfo.id}</code>
              </div>
            )}
            {elementInfo.className && (
              <div className="info-row">
                <span className="label">Class:</span>
                <code>{elementInfo.className}</code>
              </div>
            )}
          </div>

          {/* React Component Info */}
          {elementInfo.isReact && (
            <div className="section react-section">
              <h2>⚛️ React Details</h2>
              <div className="react-detected-note">
                ✓ React Fiber detected on this element
              </div>
              {elementInfo.componentName && (
                <div className="info-row">
                  <span className="label">Component:</span>
                  <code>{elementInfo.componentName}</code>
                </div>
              )}

              {elementInfo.props && Object.keys(elementInfo.props).length > 0 && (
                <div className="subsection">
                  <h3>Props</h3>
                  <pre className="code-block">
                    {JSON.stringify(elementInfo.props, null, 2)}
                  </pre>
                </div>
              )}

              {elementInfo.state && (
                <div className="subsection">
                  <h3>State</h3>
                  <pre className="code-block">
                    {JSON.stringify(elementInfo.state, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Styles */}
          <div className="section">
            <h2>🎨 Computed Styles</h2>
            <div className="styles-grid">
              {Object.entries(elementInfo.styles).map(([key, value]) => (
                <div key={key} className="style-row">
                  <span className="style-key">{key}:</span>
                  <span className="style-value">{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Attributes */}
          {elementInfo.attributes.length > 0 && (
            <div className="section">
              <h2>📋 Attributes</h2>
              {elementInfo.attributes.map((attr, index) => (
                <div key={index} className="info-row">
                  <span className="label">{attr.name}:</span>
                  <code>{attr.value}</code>
                </div>
              ))}
            </div>
          )}

          {/* Text Content */}
          {elementInfo.textContent && (
            <div className="section">
              <h2>📝 Text Content</h2>
              <p className="text-content">{elementInfo.textContent}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
