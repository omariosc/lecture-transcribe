import React, { useState, useRef, useCallback } from 'react';
import { GripHorizontal, X } from 'lucide-react';

interface ArabicKeyboardProps {
  readonly position: { x: number; y: number } | null;
  readonly onPositionChange: (pos: { x: number; y: number }) => void;
  readonly onClose: () => void;
  readonly onKeyPress?: (char: string) => void;
}

type Tab = 'letters' | 'harakat' | 'honorifics';

// Standard Arabic keyboard layout rows
const ROW1 = ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'];
const ROW2 = ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'];
const ROW3_CHARS = ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ'];

const HARAKAT: Array<{ char: string; name: string; base: string }> = [
  { char: '\u064E', name: 'fatḥa', base: 'بَ' },
  { char: '\u0650', name: 'kasra', base: 'بِ' },
  { char: '\u064F', name: 'ḍamma', base: 'بُ' },
  { char: '\u0652', name: 'sukūn', base: 'بْ' },
  { char: '\u0651', name: 'shadda', base: 'بّ' },
  { char: '\u064B', name: 'fatḥatān', base: 'بً' },
  { char: '\u064D', name: 'kasratān', base: 'بٍ' },
  { char: '\u064C', name: 'ḍammatān', base: 'بٌ' },
  { char: '\u0670', name: 'dagger alif', base: 'بٰ' },
  { char: '\u0651\u0670', name: 'shadda+alif', base: 'بّٰ' },
];

const HONORIFICS: Array<{ char: string; latin: string }> = [
  { char: 'ﷺ', latin: 'ṣallallāhu ʿalayhi wa sallam' },
  { char: 'ﷻ', latin: 'jallajalāluh' },
  { char: 'رضي الله عنه', latin: 'raḍiya Allāhu ʿanh' },
  { char: 'رضي الله عنها', latin: 'raḍiya Allāhu ʿanhā' },
  { char: 'رضي الله عنهم', latin: 'raḍiya Allāhu ʿanhum' },
  { char: 'رحمه الله', latin: 'raḥimahu Allāh' },
  { char: 'حفظه الله', latin: 'ḥafiẓahu Allāh' },
  { char: 'سبحانه وتعالى', latin: 'subḥānahu wa taʿālā' },
  { char: 'عليه السلام', latin: 'ʿalayhi al-salām' },
  { char: '﷽', latin: 'bismillāh al-raḥmān al-raḥīm' },
];

const SNAP_THRESHOLD = 20;

const buttonBase: React.CSSProperties = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 4,
  color: 'var(--text)',
  cursor: 'pointer',
  fontSize: 16,
  padding: '6px 10px',
  minWidth: 36,
  fontFamily: 'inherit',
};

export function ArabicKeyboard({
  position,
  onPositionChange,
  onClose,
  onKeyPress,
}: ArabicKeyboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('letters');
  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const pos = position ?? { x: Math.max(0, window.innerWidth - 720), y: Math.max(0, window.innerHeight - 400) };

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      dragging.current = true;
      dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };

      const handleMouseMove = (ev: MouseEvent) => {
        if (!dragging.current) return;
        let newX = ev.clientX - dragOffset.current.x;
        let newY = ev.clientY - dragOffset.current.y;

        if (newX < SNAP_THRESHOLD) newX = 0;
        if (newY < SNAP_THRESHOLD) newY = 0;
        const maxX = window.innerWidth - 400;
        const maxY = window.innerHeight - 300;
        if (newX > maxX - SNAP_THRESHOLD) newX = maxX;
        if (newY > maxY - SNAP_THRESHOLD) newY = maxY;

        onPositionChange({ x: newX, y: newY });
      };

      const handleMouseUp = () => {
        dragging.current = false;
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [pos.x, pos.y, onPositionChange]
  );

  const tabStyle = (tab: Tab): React.CSSProperties => ({
    background: activeTab === tab ? 'var(--accent)' : 'var(--bg-elevated)',
    border: '1px solid var(--border)',
    borderRadius: 4,
    color: activeTab === tab ? '#fff' : 'var(--text)',
    cursor: 'pointer',
    fontSize: 13,
    padding: '5px 12px',
    fontWeight: activeTab === tab ? 600 : 400,
  });

  return (
    <div
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        zIndex: 1000,
        background: 'var(--bg-panel)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        width: 680,
        userSelect: 'none',
      }}
    >
      {/* Header / drag handle */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 12px',
          borderBottom: '1px solid var(--border)',
          cursor: 'grab',
          background: 'var(--bg-elevated)',
          borderRadius: '8px 8px 0 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
          <GripHorizontal size={16} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Arabic Keyboard</span>
        </div>
        <button
          title="Close keyboard"
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            padding: '2px 4px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, padding: '8px 12px 0' }}>
        <button role="tab" aria-selected={activeTab === 'letters'} style={tabStyle('letters')} onClick={() => setActiveTab('letters')}>
          Letters
        </button>
        <button role="tab" aria-selected={activeTab === 'honorifics'} style={tabStyle('honorifics')} onClick={() => setActiveTab('honorifics')}>
          Honorifics
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: '10px 12px 12px' }}>
        {activeTab === 'letters' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Letter rows (RTL) */}
            <div style={{ direction: 'rtl', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {ROW1.map((ch) => (
                  <button key={ch} style={buttonBase} onClick={() => onKeyPress?.(ch)}>{ch}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {ROW2.map((ch) => (
                  <button key={ch} style={buttonBase} onClick={() => onKeyPress?.(ch)}>{ch}</button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                <button style={{ ...buttonBase, fontSize: 12, minWidth: 44 }}>Shift</button>
                {ROW3_CHARS.map((ch) => (
                  <button key={ch} style={buttonBase} onClick={() => onKeyPress?.(ch)}>{ch}</button>
                ))}
                <button style={{ ...buttonBase, fontSize: 12, minWidth: 40 }} onClick={() => onKeyPress?.('\u0008')}>⌫</button>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                <button style={buttonBase} onClick={() => onKeyPress?.('،')}>،</button>
                <button style={buttonBase} onClick={() => onKeyPress?.('.')}>.</button>
                <button style={{ ...buttonBase, minWidth: 80, fontSize: 12 }} onClick={() => onKeyPress?.(' ')}>مسافة</button>
                <button style={buttonBase} onClick={() => onKeyPress?.('؟')}>؟</button>
                <button style={{ ...buttonBase, fontSize: 12, minWidth: 50 }} onClick={() => onKeyPress?.('\n')}>Enter</button>
              </div>
            </div>

            {/* Harakat section — always shown with letters */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 4 }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Tashkīl (diacritics)</div>
              <div style={{ direction: 'ltr', display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {HARAKAT.map((h) => (
                  <button
                    key={h.char}
                    title={h.name}
                    style={{ ...buttonBase, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 50, gap: 1, padding: '4px 6px' }}
                    onClick={() => onKeyPress?.(h.char)}
                  >
                    <span style={{ fontSize: 18, fontFamily: "'Scheherazade New', serif" }}>{h.base}</span>
                    <span style={{ fontSize: 9, color: 'var(--text-secondary)' }}>{h.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'honorifics' && (
          <div style={{ direction: 'ltr', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {HONORIFICS.map((hon) => (
              <button
                key={hon.char}
                title={hon.latin}
                style={{ ...buttonBase, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 80, gap: 2, padding: '6px 8px' }}
                onClick={() => onKeyPress?.(hon.char)}
              >
                <span style={{ fontSize: 18, fontFamily: "'Scheherazade New', serif" }}>{hon.char}</span>
                <span style={{ fontSize: 9, color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 90 }}>{hon.latin}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
