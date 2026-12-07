import { useState } from 'react';
import { RotateCw, Flame, Wallet, Volume2 } from 'lucide-react';
import { sound } from '../../utils/audio.js';
import { useColor } from '../../context/ColorContext.jsx';
import { useUser } from '../../context/UserContext.jsx';

export const WalletHeader = () => {
  const [isRotating, setIsRotating] = useState(false);
  const { dashboard } = useColor();
  const { userData} = useUser();

  const handleRefresh = () => {
    if (isRotating) return;

    sound.playClick();
    setIsRotating(true);

    setTimeout(() => setIsRotating(false), 500);
  };

  return (
    <div
      className="w-full select-none"
      style={{
        background: 'linear-gradient(180deg, #087443 0%, #14965b 100%)',
        padding: '8px 12px 12px',
        borderRadius: '0 0 20px 20px',
        boxSizing: 'border-box',
        boxShadow: '0 4px 10px rgba(0, 80, 40, 0.12)',
        fontFamily: 'Arial, sans-serif'
      }}
    >
      {/* Wallet Balance Card */}
      <div
        style={{
          position: 'relative',
          background: '#ffffff',
          borderRadius: '14px',
          padding: '18px 15px',
          boxSizing: 'border-box',
          boxShadow: '0 3px 8px rgba(0, 0, 0, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          overflow: 'hidden'
        }}
      >
        {/* Wallet Label */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            marginBottom: '7px'
          }}
        >
          <Wallet
            size={16}
            strokeWidth={2}
            color="#16834e"
          />

          <span
            style={{
              color: '#737b77',
              fontSize: '12px',
              fontWeight: '500',
              lineHeight: '18px'
            }}
          >
            Wallet balance
          </span>
        </div>

        {/* Wallet Amount */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            maxWidth: '100%'
          }}
        >
          <span
            style={{
              fontSize: '28px',
              fontWeight: '700',
              color: '#18251e',
              lineHeight: '34px',
              letterSpacing: '-0.7px',
              fontVariantNumeric: 'tabular-nums',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            ₹{Number(userData?.TopupWallet ?? 0).toLocaleString(
              'en-IN',
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
              }
            )}
          </span>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRotating}
            title="Refresh balance"
            aria-label="Refresh balance"
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: '#edf7f1',
              border: '1px solid #deeee4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: isRotating ? 'wait' : 'pointer',
              outline: 'none'
            }}
          >
            <RotateCw
              size={14}
              strokeWidth={2}
              color="#16834e"
              style={{
                transform: isRotating
                  ? 'rotate(360deg)'
                  : 'rotate(0deg)',
                transition: 'transform 0.5s ease'
              }}
            />
          </button>
        </div>
      </div>

      {/* Announcement Bar */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '30px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '10px',
          padding: '5px 6px 5px 10px',
          minHeight: '35px',
          gap: '8px',
          overflow: 'hidden',
          boxSizing: 'border-box',
          boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)'
        }}
      >
        {/* Speaker Icon */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <Volume2
            size={16}
            strokeWidth={2}
            color="#16834e"
          />
        </div>

        {/* Announcement Text */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <span
            className="animate-marquee"
            style={{
              display: 'inline-block',
              fontSize: '11px',
              fontWeight: '400',
              color: '#525b55',
              lineHeight: '16px'
            }}
          >
            Say Goodbye to Bank Delays – Try UPI &amp;
            Crypto Quick Withdrawals! ⚡ 24/7 Fast Payouts
            &amp; Highest Multipliers on AD689!
          </span>
        </div>

        {/* Detail Button */}
        <button
          type="button"
          style={{
            background: '#12834c',
            color: '#ffffff',
            border: 'none',
            borderRadius: '20px',
            padding: '5px 11px',
            height: '26px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            flexShrink: 0,
            fontSize: '11px',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(18, 131, 76, 0.15)'
          }}
        >
          <Flame
            size={12}
            color="#ffda72"
            fill="#ffda72"
          />

          <span>Detail</span>
        </button>
      </div>
    </div>
  );
};  