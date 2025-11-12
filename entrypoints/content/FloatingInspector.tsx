import { useState, useRef, useEffect } from 'react';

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

interface Position {
  x: number;
  y: number;
}

export default function FloatingInspector() {
  const [isVisible, setIsVisible] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFullPanel, setShowFullPanel] = useState(false);
  const [isPickerActive, setIsPickerActive] = useState(false);
  const [elementInfo, setElementInfo] = useState<ElementInfo | null>(null);
  const [searchText, setSearchText] = useState('');
  const [position, setPosition] = useState<Position>({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const hoveredElementRef = useRef<HTMLElement | null>(null);

  // Create overlay element
  const createOverlay = () => {
    const div = document.createElement('div');
    div.id = 'blinq-picker-overlay';
    div.style.cssText = `
      position: absolute;
      pointer-events: none;
      border: 2px solid #4A90E2;
      background: rgba(74, 144, 226, 0.1);
      z-index: 2147483646;
      transition: all 0.1s ease;
      border-radius: 4px;
    `;
    document.body.appendChild(div);
    return div;
  };

  // React detection
  const getReactInfo = (element: HTMLElement) => {
    const fiberKey = Object.keys(element).find(
      key => key.startsWith('__reactFiber') ||
             key.startsWith('__reactInternalInstance')
    );

    if (fiberKey) {
      const fiber = (element as any)[fiberKey];
      return {
        isReact: true,
        componentName: fiber?.type?.name || fiber?.elementType?.name || 'Unknown Component',
        props: fiber?.memoizedProps || {},
        state: fiber?.memoizedState || null,
      };
    }

    const propsKey = Object.keys(element).find(key =>
      key.startsWith('__reactProps')
    );

    if (propsKey) {
      return {
        isReact: true,
        componentName: 'React Component',
        props: (element as any)[propsKey] || {},
        state: null
      };
    }

    return { isReact: false };
  };

  // Get computed styles
  const getElementStyles = (element: HTMLElement) => {
    const computed = window.getComputedStyle(element);
    const styles: Record<string, string> = {};

    const importantProps = [
      'display', 'position', 'width', 'height',
      'margin', 'padding', 'border',
      'background-color', 'color', 'font-size', 'font-family',
      'flex-direction', 'justify-content', 'align-items',
    ];

    importantProps.forEach(prop => {
      const value = computed.getPropertyValue(prop);
      if (value) styles[prop] = value;
    });

    return styles;
  };

  // Get element info
  const getElementInfo = (element: HTMLElement): ElementInfo => {
    const reactInfo = getReactInfo(element);
    const styles = getElementStyles(element);

    return {
      tagName: element.tagName.toLowerCase(),
      id: element.id,
      className: element.className,
      ...reactInfo,
      styles,
      attributes: Array.from(element.attributes).map(attr => ({
        name: attr.name,
        value: attr.value
      })),
      textContent: element.textContent?.trim().substring(0, 100)
    };
  };

  // Mouse move handler
  const handleMouseMove = (e: MouseEvent) => {
    if (!isPickerActive) return;

    const target = e.target as HTMLElement;
    if (!target || target.closest('#blinq-floating-panel')) return;

    hoveredElementRef.current = target;

    if (overlayRef.current) {
      const rect = target.getBoundingClientRect();
      overlayRef.current.style.top = `${rect.top + window.scrollY}px`;
      overlayRef.current.style.left = `${rect.left + window.scrollX}px`;
      overlayRef.current.style.width = `${rect.width}px`;
      overlayRef.current.style.height = `${rect.height}px`;
    }
  };

  // Click handler
  const handleClick = (e: MouseEvent) => {
    if (!isPickerActive || !hoveredElementRef.current) return;

    const target = e.target as HTMLElement;
    if (target.closest('#blinq-floating-panel')) return;

    e.preventDefault();
    e.stopPropagation();

    const info = getElementInfo(hoveredElementRef.current);
    setElementInfo(info);
    setIsPickerActive(false);
    setShowFullPanel(true); // Show full panel with results
  };

  // Toggle picker
  const togglePicker = () => {
    setIsPickerActive(!isPickerActive);
  };

  // Picker effect
  useEffect(() => {
    if (isPickerActive) {
      if (!overlayRef.current) {
        overlayRef.current = createOverlay();
      }
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('click', handleClick, true);
      document.body.style.cursor = 'crosshair';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleClick, true);
      document.body.style.cursor = '';
      if (overlayRef.current) {
        overlayRef.current.remove();
        overlayRef.current = null;
      }
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('click', handleClick, true);
      document.body.style.cursor = '';
      if (overlayRef.current) {
        overlayRef.current.remove();
        overlayRef.current = null;
      }
    };
  }, [isPickerActive]);

  // Dragging handlers
  const handleMouseDownOnHeader = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;

    setIsDragging(true);
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
  };

  useEffect(() => {
    const handleMouseMoveWhileDragging = (e: MouseEvent) => {
      if (!isDragging) return;

      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMoveWhileDragging);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMoveWhileDragging);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  // Listen for keyboard shortcut (Cmd/Ctrl + Shift + I)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'i') {
        e.preventDefault();
        if (!isVisible) {
          setIsVisible(true);
        } else {
          setIsExpanded(!isExpanded);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isExpanded]);

  // Compact collapsed state - just show when not visible
  if (!isVisible) {
    return null;
  }

  return (
    <div
      id="blinq-floating-panel"
      ref={panelRef}
      style={{
        position: 'fixed',
        top: `${position.y}px`,
        left: `${position.x}px`,
        width: showFullPanel ? '420px' : (isExpanded ? '340px' : 'auto'),
        maxHeight: showFullPanel ? '640px' : 'auto',
        background: 'linear-gradient(to bottom, #1a1d2e 0%, #16182a 100%)',
        borderRadius: (!isExpanded && !showFullPanel) ? '50%' : '20px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05)',
        zIndex: 2147483647,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        overflow: 'hidden',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: isDragging ? 'grabbing' : 'default',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* State 1: Ultra Minimal Icon */}
      {!isExpanded && !showFullPanel ? (
        <button
          onClick={() => setIsExpanded(true)}
          onMouseDown={handleMouseDownOnHeader}
          style={{
            width: '44px',
            height: '44px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: isDragging ? 'grabbing' : 'pointer',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            userSelect: 'none',
            backdropFilter: 'blur(10px)',
          }}
          onMouseEnter={(e) => {
            if (!isDragging) {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.4)';
              e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.3)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
          }}
        >
          {/* Simple clean icon - crosshair/target style */}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Outer ring */}
            <circle cx="12" cy="12" r="9" stroke="url(#iconGradient)" strokeWidth="2" opacity="0.6"/>
            {/* Inner crosshair */}
            <circle cx="12" cy="12" r="3" fill="url(#iconGradient)" opacity="0.9"/>
            {/* Top line */}
            <line x1="12" y1="3" x2="12" y2="7" stroke="url(#iconGradient)" strokeWidth="2" strokeLinecap="round" opacity="0.8"/>
            {/* Bottom line */}
            <line x1="12" y1="17" x2="12" y2="21" stroke="url(#iconGradient)" strokeWidth="2" strokeLinecap="round" opacity="0.8"/>
            {/* Left line */}
            <line x1="3" y1="12" x2="7" y2="12" stroke="url(#iconGradient)" strokeWidth="2" strokeLinecap="round" opacity="0.8"/>
            {/* Right line */}
            <line x1="17" y1="12" x2="21" y2="12" stroke="url(#iconGradient)" strokeWidth="2" strokeLinecap="round" opacity="0.8"/>
            <defs>
              <linearGradient id="iconGradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
          </svg>
        </button>
      ) : null}

      {/* State 2: Expanded Options Menu */}
      {isExpanded && !showFullPanel ? (
        <div>
          {/* Header */}
          <div
            onMouseDown={handleMouseDownOnHeader}
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: isDragging ? 'grabbing' : 'grab',
              userSelect: 'none',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="8" stroke="#818cf8" strokeWidth="2.5" opacity="0.7"/>
                  <circle cx="12" cy="12" r="2.5" fill="#818cf8" opacity="0.9"/>
                </svg>
              </div>
              <span style={{ fontWeight: 600, fontSize: '14px', color: '#e2e8f0', letterSpacing: '0.5px' }}>
                Blinq
              </span>
            </div>
            <button
              onClick={() => {
                setIsExpanded(false);
                setElementInfo(null);
                setSearchText('');
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '10px',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              }}
            >
              ✕
            </button>
          </div>

          {/* Input and Options */}
          <div style={{ padding: '20px' }}>
            {/* Search/Text Input */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '14px',
              padding: '12px 16px',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}>
              <span style={{ fontSize: '16px' }}>💬</span>
              <input
                type="text"
                placeholder="Enter text or search..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            {/* Pick Element Button */}
            <button
              onClick={() => {
                setIsPickerActive(true);
              }}
              style={{
                width: '100%',
                padding: '14px 20px',
                background: isPickerActive
                  ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                  : 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '12px',
                color: isPickerActive ? 'white' : '#94a3b8',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.3s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: isPickerActive
                  ? '0 4px 16px rgba(37, 99, 235, 0.4)'
                  : 'none',
              }}
              onMouseEnter={(e) => {
                if (!isPickerActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = '#e2e8f0';
                }
              }}
              onMouseLeave={(e) => {
                if (!isPickerActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = '#94a3b8';
                }
              }}
            >
              <span style={{ fontSize: '18px' }}>{isPickerActive ? '⏸' : '🎯'}</span>
              <span>{isPickerActive ? 'Picking... Click element' : 'Pick Element'}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* State 3: Full Panel with Results */}
      {showFullPanel ? (
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {/* Draggable Title Area */}
            <div
              onMouseDown={handleMouseDownOnHeader}
              style={{
                flex: 1,
                cursor: isDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div style={{
                width: '28px',
                height: '28px',
                borderRadius: '8px',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="8" stroke="#818cf8" strokeWidth="2.5" opacity="0.7"/>
                  <circle cx="12" cy="12" r="2.5" fill="#818cf8" opacity="0.9"/>
                </svg>
              </div>
              <span style={{ fontWeight: 600, fontSize: '14px', color: '#e2e8f0', letterSpacing: '0.5px' }}>
                Blinq Inspector
              </span>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => {
                  setShowFullPanel(false);
                  setIsExpanded(true);
                  setElementInfo(null);
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '10px',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                fontSize: '12px',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.color = '#e2e8f0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              ▼
            </button>
            <button
              onClick={() => {
                setIsVisible(false);
                setIsExpanded(false);
                setElementInfo(null);
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '10px',
                width: '32px',
                height: '32px',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                e.currentTarget.style.color = '#ef4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              ✕
            </button>
          </div>
        </div>

          {/* Element Info Content */}
          <div style={{
            padding: '20px',
            maxHeight: '560px',
            overflowY: 'auto',
          }}>
            {/* Action Bar */}
            <div style={{
              display: 'flex',
              gap: '10px',
            marginBottom: '20px',
          }}>
            <button
              onClick={togglePicker}
              style={{
                flex: 1,
                padding: '14px 20px',
                fontSize: '14px',
                fontWeight: 600,
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: isPickerActive
                  ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                  : 'rgba(255, 255, 255, 0.05)',
                color: isPickerActive ? 'white' : '#94a3b8',
                borderRadius: '50px',
                cursor: 'pointer',
                transition: 'all 0.3s',
                boxShadow: isPickerActive
                  ? '0 4px 16px rgba(37, 99, 235, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
                  : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
              onMouseEnter={(e) => {
                if (!isPickerActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = '#e2e8f0';
                }
              }}
              onMouseLeave={(e) => {
                if (!isPickerActive) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = '#94a3b8';
                }
              }}
            >
              <span>{isPickerActive ? '⏸' : '🎯'}</span>
              <span>{isPickerActive ? 'Stop Picking' : 'Pick Element'}</span>
            </button>

            <button
              style={{
                width: '48px',
                height: '48px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#94a3b8',
                borderRadius: '50%',
                cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#e2e8f0';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              ⋮
            </button>
          </div>

          {/* Empty State */}
          {!elementInfo && (
            <div style={{
              textAlign: 'center',
              padding: '60px 20px',
              color: '#64748b',
              fontSize: '14px',
            }}>
              <div style={{ fontSize: '56px', marginBottom: '16px', opacity: 0.5 }}>🎯</div>
              <p style={{ margin: 0, lineHeight: 1.6, color: '#94a3b8' }}>
                Click <strong style={{ color: '#e2e8f0' }}>Pick Element</strong> to select any element on the page
              </p>
            </div>
          )}

          {/* Element Info */}
          {elementInfo && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Type Badge - Pill-shaped */}
              <div style={{
                padding: '16px 20px',
                borderRadius: '50px',
                background: elementInfo.isReact
                  ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.2) 0%, rgba(29, 78, 216, 0.15) 100%)'
                  : 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.15) 100%)',
                border: elementInfo.isReact
                  ? '1px solid rgba(37, 99, 235, 0.3)'
                  : '1px solid rgba(239, 68, 68, 0.3)',
                color: elementInfo.isReact ? '#60a5fa' : '#f87171',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}>
                <span style={{ fontSize: '24px' }}>{elementInfo.isReact ? '⚛️' : '🏷️'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '2px', letterSpacing: '0.3px' }}>
                    {elementInfo.isReact ? 'React Component' : 'HTML Element'}
                  </div>
                  <div style={{ fontSize: '12px', opacity: 0.8 }}>
                    {elementInfo.isReact ? elementInfo.componentName : elementInfo.tagName}
                  </div>
                </div>
              </div>

              {/* Basic Info Card */}
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                padding: '16px',
                borderRadius: '14px',
                fontSize: '13px',
              }}>
                <div style={{ fontWeight: 600, marginBottom: '12px', color: '#e2e8f0', fontSize: '13px' }}>
                  📦 Element
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#64748b', minWidth: '50px' }}>Tag:</span>
                    <code style={{
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#94a3b8',
                      fontFamily: 'monospace',
                    }}>
                      &lt;{elementInfo.tagName}&gt;
                    </code>
                  </div>
                  {elementInfo.id && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#64748b', minWidth: '50px' }}>ID:</span>
                      <code style={{
                        background: 'rgba(37, 99, 235, 0.1)',
                        border: '1px solid rgba(37, 99, 235, 0.2)',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#60a5fa',
                        fontFamily: 'monospace',
                      }}>
                        #{elementInfo.id}
                      </code>
                    </div>
                  )}
                  {elementInfo.className && (
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                      <span style={{ color: '#64748b', minWidth: '50px', paddingTop: '4px' }}>Class:</span>
                      <code style={{
                        background: 'rgba(168, 85, 247, 0.1)',
                        border: '1px solid rgba(168, 85, 247, 0.2)',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: '#a78bfa',
                        fontFamily: 'monospace',
                        wordBreak: 'break-all',
                        flex: 1,
                      }}>
                        {elementInfo.className}
                      </code>
                    </div>
                  )}
                </div>
              </div>

              {/* React Details */}
              {elementInfo.isReact && elementInfo.props && Object.keys(elementInfo.props).length > 0 && (
                <div style={{
                  background: 'rgba(37, 99, 235, 0.05)',
                  border: '1px solid rgba(37, 99, 235, 0.15)',
                  padding: '16px',
                  borderRadius: '14px',
                  fontSize: '13px',
                }}>
                  <div style={{ fontWeight: 600, marginBottom: '10px', color: '#60a5fa', fontSize: '13px' }}>
                    ⚛️ Props
                  </div>
                  <pre style={{
                    background: 'rgba(0, 0, 0, 0.3)',
                    color: '#cbd5e1',
                    padding: '12px',
                    borderRadius: '10px',
                    fontSize: '11px',
                    overflow: 'auto',
                    margin: 0,
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    fontFamily: 'monospace',
                    lineHeight: 1.6,
                  }}>
                    {JSON.stringify(elementInfo.props, null, 2)}
                  </pre>
                </div>
              )}

              {/* Styles Card */}
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                padding: '16px',
                borderRadius: '14px',
                fontSize: '12px',
              }}>
                <div style={{ fontWeight: 600, marginBottom: '12px', color: '#e2e8f0', fontSize: '13px' }}>
                  🎨 Styles
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {Object.entries(elementInfo.styles).slice(0, 8).map(([key, value]) => (
                    <div key={key} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: '10px',
                      gap: '12px',
                    }}>
                      <span style={{ color: '#60a5fa', fontWeight: 500, fontFamily: 'monospace', fontSize: '11px' }}>
                        {key}
                      </span>
                      <span style={{
                        color: '#94a3b8',
                        fontFamily: 'monospace',
                        fontSize: '11px',
                        textAlign: 'right',
                        wordBreak: 'break-word',
                      }}>
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
