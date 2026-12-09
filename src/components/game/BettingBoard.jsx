import React from 'react';
import { sound } from '../../utils/audio.js';
import { LotteryBall } from './LotteryBall.jsx';

const colors = [
  { value: 'green', label: 'Green', multiplier: 2, background: '#00b977' },
  { value: 'violet', label: 'Violet', multiplier: 4.5, background: '#b245f7' },
  { value: 'red', label: 'Red', multiplier: 2, background: '#fe4949' },
];

const sizes = [
  {
    value: 'big',
    label: 'Big (5-9)',
    text: 'Big',
    background: 'linear-gradient(to right, #ff9900, #ffa826)',
    borderRadius: '25px 0 0 25px',
  },
  {
    value: 'small',
    label: 'Small (0-4)',
    text: 'Small',
    background: 'linear-gradient(to right, #59a7ff, #4596fa)',
    borderRadius: '0 25px 25px 0',
  },
];

const multiplierStyle = {
  background: 'rgba(255,255,255,0.20)',
  padding: '2px 5px',
  borderRadius: 4,
  fontSize: 10,
  fontWeight: 700,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
};

const countdownStyle = {
  width: 'clamp(55px, 20vw, 76px)',
  height: 110,
  background: '#198a54',
  borderRadius: 12,
  display: 'grid',
  placeItems: 'center',
  color: '#fff',
  fontSize: 72,
  fontWeight: 900,
  lineHeight: 1,
  fontFamily: 'Inter, Arial, sans-serif',
  boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
};

export const BettingBoard = ({ onSelectBet, isLocked, secondsRemaining }) => {
  const showCountdownCards = secondsRemaining > 0 && secondsRemaining <= 5;
  const interactionStyle = {
    cursor: isLocked ? 'not-allowed' : 'pointer',
    opacity: isLocked ? 0.5 : 1,
  };

  const buttonStyle = {
    ...interactionStyle,
    width: '100%',
    height: 32,
    minWidth: 0,
    padding: '0 8px',
    border: 0,
    borderRadius: 7,
    color: '#fff',
    fontSize: 12,
    fontWeight: 700,
    lineHeight: 'normal',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 3,
    boxSizing: 'border-box',
    transition: 'all 0.15s ease',
  };

  function handlePick(choice) {
    if (isLocked) return;

    sound.playClick();
    onSelectBet(choice);
  }

  return (
    <div style={{ width: '100%', padding: '0 10px', marginTop: 3, boxSizing: 'border-box' }}>
      <div
        style={{
          position: 'relative',
          background: '#e6e6e6',
          borderRadius: 12,
          padding: 9,
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          overflow: 'hidden',
          boxSizing: 'border-box',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        {showCountdownCards && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
              background: 'rgba(0,0,0,0.60)',
              backdropFilter: 'blur(1px)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: 10,
              userSelect: 'none',
            }}
          >
            <div style={countdownStyle}>0</div>
            <div style={countdownStyle}>{secondsRemaining}</div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
          {colors.map(({ value, label, multiplier, background }) => (
            <button
              key={value}
              type="button"
              disabled={isLocked}
              onClick={() => handlePick({ type: 'color', value, label, multiplier })}
              style={{ ...buttonStyle, background }}
            >
              <span>{label}</span>
              <span style={multiplierStyle}>{multiplier}X</span>
            </button>
          ))}
        </div>

        <div
          style={{
            background: '#f6f7f9',
            padding: '6px 4px',
            borderRadius: 10,
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            columnGap: 4,
            rowGap: 5,
          }}
        >
          {Array.from({ length: 10 }, (_, number) => (
            <div
              key={number}
              style={{ display: 'grid', justifyItems: 'center', gap: 1, minWidth: 0 }}
            >
              <button
                type="button"
                disabled={isLocked}
                onClick={() =>
                  handlePick({
                    type: 'number',
                    value: String(number),
                    label: 'Number ' + number,
                    multiplier: 9,
                  })
                }
                title={'Bet on Number ' + number + ' (9X)'}
                className="transition-transform active:scale-95"
                style={{
                  ...interactionStyle,
                  width: 38,
                  height: 38,
                  padding: 0,
                  border: 0,
                  borderRadius: '50%',
                  background: 'transparent',
                  display: 'grid',
                  placeItems: 'center',
                  boxSizing: 'border-box',
                }}
              >
                <LotteryBall number={number} size={38} />
              </button>
              <span style={{ fontSize: 10, lineHeight: '13px', color: '#6b7280' }}>9X</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', borderRadius: 25, overflow: 'hidden' }}>
          {sizes.map(({ value, label, text, background, borderRadius }) => (
            <button
              key={value}
              type="button"
              disabled={isLocked}
              onClick={() => handlePick({ type: 'size', value, label, multiplier: 2 })}
              style={{ ...buttonStyle, height: 33, padding: '0 12px', background, borderRadius }}
            >
              <span>{text}</span>
              <span style={{ ...multiplierStyle, borderRadius: 20 }}>2X</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};