import React from 'react';
import { sound } from '../../utils/audio.js';
import { LotteryBall } from './LotteryBall.jsx';

export const BettingBoard = ({
  onSelectBet,
  isLocked,
  secondsRemaining,
}) => {
  const handlePick = (choice) => {
    if (isLocked) return;

    sound.playClick();
    onSelectBet(choice);
  };

  const showCountdownCards =
    secondsRemaining <= 5 && secondsRemaining > 0;

  const buttonStyle = {
    width: '100%',
    height: '32px',
    minWidth: 0,
    padding: '0 8px',
    border: 'none',
    borderRadius: '7px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 700,
    lineHeight: 'normal',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '3px',
    boxSizing: 'border-box',
    cursor: isLocked ? 'not-allowed' : 'pointer',
    opacity: isLocked ? 0.5 : 1,
    transition: 'all 0.15s ease',
  };

  const multiplierStyle = {
    background: 'rgba(255,255,255,0.20)',
    padding: '2px 5px',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: 700,
    lineHeight: '14px',
    whiteSpace: 'nowrap',
  };

  const countdownStyle = {
    width: 'clamp(55px, 20vw, 76px)',
    height: '110px',
    background: '#198a54',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    fontSize: '72px',
    fontWeight: 900,
    lineHeight: 1,
    fontFamily: 'Inter, Arial, sans-serif',
    boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
  };

  return (
    <div
      style={{
        width: '100%',
        padding: '0 10px',
        marginTop: '3px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          background: '#e6e6e6',
          borderRadius: '12px',
          padding: '9px',
          display: 'flex',
          flexDirection: 'column',
          gap: '9px',
          overflow: 'hidden',
          boxSizing: 'border-box',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        }}
      >
        {/* Countdown Overlay */}
        {showCountdownCards && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 30,
              background: 'rgba(0,0,0,0.60)',
              backdropFilter: 'blur(1px)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                userSelect: 'none',
              }}
            >
              <div style={countdownStyle}>0</div>

              <div style={countdownStyle}>
                {secondsRemaining}
              </div>
            </div>
          </div>
        )}

        {/* Colors Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '6px',
            width: '100%',
          }}
        >
          {/* Green Button */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              handlePick({
                type: 'color',
                value: 'green',
                label: 'Green',
                multiplier: 2,
              })
            }
            style={{
              ...buttonStyle,
              background: '#00b977',
            }}
          >
            <span>Green</span>
            <span style={multiplierStyle}>2X</span>
          </button>

          {/* Violet Button */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              handlePick({
                type: 'color',
                value: 'violet',
                label: 'Violet',
                multiplier: 4.5,
              })
            }
            style={{
              ...buttonStyle,
              background: '#b245f7',
            }}
          >
            <span>Violet</span>
            <span style={multiplierStyle}>4.5X</span>
          </button>

          {/* Red Button */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              handlePick({
                type: 'color',
                value: 'red',
                label: 'Red',
                multiplier: 2,
              })
            }
            style={{
              ...buttonStyle,
              background: '#fe4949',
            }}
          >
            <span>Red</span>
            <span style={multiplierStyle}>2X</span>
          </button>
        </div>

        {/* Number Balls Grid */}
        <div
          style={{
            background: '#f6f7f9',
            padding: '6px 4px',
            borderRadius: '10px',
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            columnGap: '4px',
            rowGap: '5px',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <div
              key={num}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1px',
                minWidth: 0,
              }}
            >
              <button
                type="button"
                disabled={isLocked}
                onClick={() =>
                  handlePick({
                    type: 'number',
                    value: String(num),
                    label: `Number ${num}`,
                    multiplier: 9,
                  })
                }
                title={`Bet on Number ${num} (9X)`}
                className="transition-transform active:scale-95"
                style={{
                  width: '38px',
                  height: '38px',
                  minWidth: 0,
                  padding: 0,
                  margin: 0,
                  border: 'none',
                  borderRadius: '50%',
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isLocked
                    ? 'not-allowed'
                    : 'pointer',
                  opacity: isLocked ? 0.5 : 1,
                  boxSizing: 'border-box',
                  lineHeight: 0,
                }}
              >
                <LotteryBall
                  number={num}
                  size={38}
                />
              </button>

              <span
                style={{
                  fontSize: '10px',
                  lineHeight: '13px',
                  fontWeight: 400,
                  color: '#6b7280',
                }}
              >
                9X
              </span>
            </div>
          ))}
        </div>

        {/* Big / Small Buttons */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            width: '100%',
            borderRadius: '25px',
            overflow: 'hidden',
          }}
        >
          {/* Big Button */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              handlePick({
                type: 'size',
                value: 'big',
                label: 'Big (5-9)',
                multiplier: 2,
              })
            }
            style={{
              ...buttonStyle,
              height: '33px',
              padding: '0 12px',
              borderRadius: '25px 0 0 25px',
              background:
                'linear-gradient(to right, #ff9900, #ffa826)',
            }}
          >
            <span>Big</span>

            <span
              style={{
                ...multiplierStyle,
                borderRadius: '20px',
              }}
            >
              2X
            </span>
          </button>

          {/* Small Button */}
          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              handlePick({
                type: 'size',
                value: 'small',
                label: 'Small (0-4)',
                multiplier: 2,
              })
            }
            style={{
              ...buttonStyle,
              height: '33px',
              padding: '0 12px',
              borderRadius: '0 25px 25px 0',
              background:
                'linear-gradient(to right, #59a7ff, #4596fa)',
            }}
          >
            <span>Small</span>

            <span
              style={{
                ...multiplierStyle,
                borderRadius: '20px',
              }}
            >
              2X
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};