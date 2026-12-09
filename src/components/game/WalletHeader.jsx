import { RotateCw, Flame, Wallet, Volume2 } from 'lucide-react';
import { sound } from '../../utils/audio.js';
import { useUser } from '../../context/UserContext.jsx';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
});

export const WalletHeader = () => {
  const { userData, refreshData, isRefreshing } = useUser();
  const balance = Number(userData?.WorkingWallet ?? 0);

  async function handleRefresh() {
    if (isRefreshing) return;

    sound.playClick();
    await refreshData();
  }

  return (
    <div
      className="w-full select-none"
      style={{
        background: 'linear-gradient(180deg, #087443, #14965b)',
        padding: '8px 12px 12px',
        borderRadius: '0 0 20px 20px',
        boxSizing: 'border-box',
        boxShadow: '0 4px 10px rgba(0, 80, 40, 0.12)',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 14,
          padding: '18px 15px',
          boxShadow: '0 3px 8px rgba(0,0,0,0.08)',
          display: 'grid',
          justifyItems: 'center',
          gap: 7,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Wallet size={16} color="#16834e" aria-hidden="true" />
          <span style={{ color: '#59635d', fontSize: 12 }}>Wallet balance</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: '100%' }}>
          <span
            aria-live="polite"
            style={{
              color: '#18251e',
              fontSize: 28,
              fontWeight: 700,
              lineHeight: '34px',
              fontVariantNumeric: 'tabular-nums',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {currency.format(Number.isFinite(balance) ? balance : 0)}
          </span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Refresh wallet balance"
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: '#edf7f1',
              border: '1px solid #deeee4',
              display: 'grid',
              placeItems: 'center',
              padding: 0,
              flexShrink: 0,
              cursor: isRefreshing ? 'wait' : 'pointer',
            }}
          >
            <RotateCw
              size={14}
              color="#16834e"
              aria-hidden="true"
              className={isRefreshing ? 'animate-spin' : undefined}
            />
          </button>
        </div>
      </div>

      <div
        style={{
          background: '#fff',
          borderRadius: 30,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 10,
          padding: '5px 6px 5px 10px',
          minHeight: 35,
          boxSizing: 'border-box',
        }}
      >
        <Volume2 size={16} color="#16834e" aria-hidden="true" style={{ flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>
          <span className="animate-marquee" style={{ display: 'inline-block', fontSize: 11, color: '#525b55' }}>
            Say Goodbye to Bank Delays – Try UPI &amp; Crypto Quick Withdrawals!
            ⚡ 24/7 Fast Payouts &amp; Highest Multipliers on AD689!
          </span>
        </div>
        <button
          type="button"
          style={{
            background: '#12834c',
            color: '#fff',
            border: 0,
            borderRadius: 20,
            padding: '5px 11px',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            flexShrink: 0,
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          <Flame size={12} color="#ffda72" fill="#ffda72" aria-hidden="true" />
          <span>Detail</span>
        </button>
      </div>
    </div>
  );
};