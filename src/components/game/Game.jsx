// File: src/Componenets/game/Game.jsx

import { useState, useEffect, useRef, useCallback } from 'react';
import { TopNavbar } from './TopNavbar.jsx';
import { WalletHeader } from './WalletHeader.jsx';
import { TicketBanner } from './TicketBanner.jsx';
import { BettingBoard } from './BettingBoard.jsx';
import { BetSlipModal } from './BetSlipModal.jsx';
import { GameHistoryTab } from './GameHistoryTab.jsx';
import { TrendChartTab } from './TrendChartTab.jsx';
import { MyHistoryTab } from './MyHistoryTab.jsx';
import { AllBetsTab } from './AllBetsTab.jsx';
import { HowToPlayModal } from './HowToPlayModal.jsx';
import { WinResultModal } from './WinResultModal.jsx';
import { sound } from '../../utils/audio.js';
import { useColor } from '../../context/ColorContext.jsx';
import { useUser } from '../../context/UserContext.jsx';
import '../../assets/css/Main.css'

const GAME_NAME = 'WinGo 30 second';

export default function Game() {
  // ✅ Context se latestResult bhi lo
  const {
    dashboard,
    gameResults,
    latestResult,
    clientSeconds,
    placeBet,
    fetchDashboard,
  } = useColor();

  const { userData, refreshData } = useUser();
  const balance = Number(userData?.WorkingWallet ?? 0);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeTab, setActiveTab] = useState('history');

  // Modals
  const [selectedBetChoice, setSelectedBetChoice] = useState(null);
  const [presetMultiplier, setPresetMultiplier] = useState(1);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [winModalData, setWinModalData] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // ✅ User bets — memory me (session level)
  const [userBets, setUserBets] = useState([]);


  const toastTimerRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const betRequestPending = useRef(false);
  const [walletResultVersion, setWalletResultVersion] = useState(0);

  const currentPeriod = dashboard?.gameid || '------------';
  const secondsRemaining = clientSeconds;
  const isLocked = secondsRemaining <= 5;

  // Cleanup toast
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Toast helper
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // The game result can arrive before the server credits the wallet.
  useEffect(() => {
    if (!walletResultVersion) return;

    void refreshData();
    const timers = [2000, 5000, 10000].map((delay) =>
      setTimeout(() => { void refreshData(); }, delay)
    );

    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [walletResultVersion, refreshData]);

  // Keep the displayed balance current if settlement arrives after the result checks.
  useEffect(() => {
    if (!userData?.regno) return;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !betRequestPending.current) {
        void refreshData();
      }
    }, 20000);

    return () => clearInterval(timer);
  }, [userData?.regno, refreshData]);

  // ✅ Sound toggle
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.setEnabled(next);
    sound.playClick();
  };

  // Calculate expected payout using the original multipliers; actual wallet settlement remains server-side.
  useEffect(() => {
    if (!userBets.some(b => b.status === 'pending')) return;

    const results = Array.isArray(gameResults) ? gameResults : [];
    const updates = new Map();
    const modalBets = [];

    for (const bet of userBets) {
      if (bet.status !== 'pending') continue;
      const matches = results.filter(r =>
        String(r.gameid) === String(bet.period)
      );
      if (matches.length !== 1) continue;
      const result = matches[0];
      const number = String(result.betnumber ?? '').trim();
      const value = String(bet.betValue ?? '').trim().toLowerCase();
      const colors = String(result.betcolor ?? '').toLowerCase()
        .split(/[,/+\s|&]+/).filter(Boolean)
        .map(c => c === 'purple' ? 'violet' : c);
      const size = String(result.BigSmallName ?? '').trim().toLowerCase();
      let matched;
      if (bet.betType === 'number' && /^[0-9]$/.test(value) && /^[0-9]$/.test(number)) {
        matched = value === number;
      } else if (bet.betType === 'color' && ['red','green','violet'].includes(value)
        && colors.length && colors.every(c => ['red','green','violet'].includes(c))) {
        matched = colors.includes(value);
      } else if (bet.betType === 'size' && ['big','small'].includes(value)
        && ['big','small'].includes(size)) {
        matched = value === size;
      }
      if (matched === undefined) continue;
      const multiplier = bet.betType === 'number' ? 9
        : bet.betType === 'color' && value === 'violet' ? 4.5 : 2;
      const winAmount = matched ? Math.round(Number(bet.amount) * multiplier * 100) / 100 : 0;
      const update = {
        status: matched ? 'matched' : 'not-matched',
        winAmount,
        expectedPayout: winAmount,
        settlementConfirmed: false,
        resultNumber: /^[0-9]$/.test(number) ? Number(number) : null,
      };
      updates.set(bet.id, update);
      if (String(bet.period) === String(latestResult?.period)) {
        modalBets.push({ ...bet, ...update, status: matched ? 'won' : 'lost' });
      }
    }
    if (!updates.size) return;
    setWalletResultVersion((version) => version + 1);
    setUserBets(prev => prev.map(b => updates.has(b.id)
      ? { ...b, ...updates.get(b.id) } : b));
    if (modalBets.length && latestResult) {
      setWinModalData({ bets: modalBets, result: latestResult });
    }
  }, [gameResults, userBets, latestResult]);

  // ✅ Bet submission
  const handleConfirmBet = async (choice, totalAmount) => {
    if (betRequestPending.current) return;

    if (isLocked) {
      showToast('Betting is closed for this round.');
      return;
    }

    const Regno = sessionStorage.getItem('Regno');

    if (!Regno) {
      showToast('Session expired. Please login again.');
      return;
    }

    if (!dashboard?.gameid) {
      showToast('Game ID not available. Please wait...');
      return;
    }

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      showToast('Enter a valid bet amount.');
      return;
    }

    if (!Number.isFinite(balance) || balance < totalAmount) {
      showToast('Insufficient working wallet balance.');
      return;
    }

    let gameName = '';
    let betValue = '';

    if (choice.type === 'color') {
      gameName = 'Color';
      betValue = choice.value.charAt(0).toUpperCase() + choice.value.slice(1);
    } else if (choice.type === 'number') {
      gameName = 'Number';
      betValue = String(choice.value);
    } else if (choice.type === 'size') {
      gameName = 'BigSmall';
      betValue = choice.value.charAt(0).toUpperCase() + choice.value.slice(1);
    }

    const submittedPeriod = String(dashboard.gameid);
    betRequestPending.current = true;
    try {
      const result = await placeBet({
        gameId: submittedPeriod,
        gameName,
        regNo: Number(Regno),
        amount: totalAmount,
        bet: betValue,
      });

      if (!result?.success) {
        sound.playLoss();
        showToast(`Bet failed: ${result?.error || 'Please try again.'}`);
        return;
      }

      // ✅ Memory me save karo (evaluation ke liye)
      const historyItem = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        period: submittedPeriod,
        type: choice.type,
        value: choice.value,
        label: choice.label,
        betType: choice.type,
        betValue: choice.value,
        betLabel: choice.label,
        status: 'pending',
        winAmount: null,
        resultNumber: null,
        amount: Number(totalAmount),
        mode: '30s',
        timestamp: Date.now(),
      };
      setUserBets(prev => [historyItem, ...prev]);

      sound.playBetPlace();
      showToast(`Bet placed: ${choice.label} (₹${totalAmount})`);
      await Promise.allSettled([fetchDashboard(Regno), refreshData()]);
    } catch {
      showToast('Could not confirm the bet. Check My history before trying again.');
      await refreshData();
    } finally {
      betRequestPending.current = false;
    }
  };

  return (
    <div
      className="game-page-root"
      style={{
        width: '100%',
        height: 'calc(100dvh - 160px)',
        display: 'flex',
        justifyContent: 'center',
        overflow: 'hidden',
        minHeight: 0,
      }}
    >
      <div
        className="game-page-inner"
        style={{
          width: '100%',
          maxWidth: '400px',
          boxSizing: 'border-box',
          backgroundColor: '#f4f7f6',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          minHeight: 0,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* TOP NAVBAR */}
        <div
          style={{
            flexShrink: 0,
            zIndex: 50,
            width: '100%',
            backgroundColor: '#0c7844',
          }}
        >
          <TopNavbar soundEnabled={soundEnabled} onToggleSound={toggleSound} />
        </div>

        {/* SCROLLABLE CONTENT */}
        <div
          ref={scrollAreaRef}
          className="game-scroll-area"
          style={{
            flex: '1 1 0px',
            height: 0,
            minHeight: 0,
            width: '100%',
            boxSizing: 'border-box',
            overflowY: 'auto',
            overflowX: 'hidden',
            overscrollBehavior: 'contain',
            touchAction: 'pan-y',
            paddingBottom: '1rem',
            background: '#e2ebf8f2',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <WalletHeader />

            <TicketBanner
              modeName={GAME_NAME}
              secondsRemaining={secondsRemaining}
              onOpenRules={() => {
                sound.playClick();
                setShowRulesModal(true);
              }}
            />

            <BettingBoard
              onSelectBet={(choice) => {
                if (!Number.isFinite(balance) || balance < 1) {
                  showToast('Insufficient working wallet balance.');
                  return;
                }

                setSelectedBetChoice(choice);
                setPresetMultiplier(1);
              }}
              isLocked={isLocked}
              secondsRemaining={secondsRemaining}
            />

            {/* Tabs */}
            <div style={{ padding: '0 0.75rem' }}>
              <div
                style={{
                  backgroundColor: '#fff',
                  borderRadius: '1rem',
                  padding: '0.375rem',
                  border: '1px solid #f3f4f6',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '0.25rem',
                }}
              >
                {[
                  { key: 'history', label: 'Game history' },
                  { key: 'chart', label: 'Chart' },
                  { key: 'myHistory', label: 'My history' },
                  { key: 'allBets', label: 'All bets' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => {
                      sound.playClick();
                      setActiveTab(tab.key);
                    }}
                    style={{
                      padding: '0.5rem 0.25rem',
                      borderRadius: '0.75rem',
                      fontSize: '0.6875rem',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      border: 'none',
                      textAlign: 'center',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      backgroundColor:
                        activeTab === tab.key ? '#008f53' : '#f1f5f9',
                      color: activeTab === tab.key ? '#fff' : '#4b5563',
                      transition: 'all 0.15s',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: '0 0.75rem 1.5rem' }}>
              {activeTab === 'history' && <GameHistoryTab />}
              {activeTab === 'chart' && (
                <TrendChartTab history={gameResults} />
              )}
              {activeTab === 'myHistory' && (
                <MyHistoryTab bets={userBets} />
              )}
              {activeTab === 'allBets' && (
                <AllBetsTab
                  currentPeriod={currentPeriod}
                  secondsRemaining={secondsRemaining}
                  liveBets={[]}
                />
              )}
            </div>
          </div>
        </div>

        {/* MODALS */}
        {selectedBetChoice && (
          <BetSlipModal
            key={`${selectedBetChoice.type}-${selectedBetChoice.value}`}
            choice={selectedBetChoice}
            balance={balance}
            initialMultiplier={presetMultiplier}
            modeName={GAME_NAME}
            onClose={() => setSelectedBetChoice(null)}
            onConfirmBet={handleConfirmBet}
          />
        )}

        <HowToPlayModal
          isOpen={showRulesModal}
          onClose={() => setShowRulesModal(false)}
        />

        {/* ✅ WIN / LOSE MODAL */}
        {winModalData && (
          <WinResultModal
            evaluatedBets={winModalData.bets}
            latestResult={winModalData.result}
            onClose={() => setWinModalData(null)}
          />
        )}

        {/* TOAST */}
        {toastMessage && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 99999,
              backgroundColor: 'rgba(17, 24, 39, 0.92)',
              color: '#fff',
              fontSize: '0.8125rem',
              fontWeight: 600,
              padding: '0.75rem 1.25rem',
              borderRadius: '9999px',
              boxShadow:
                '0 20px 25px -5px rgba(0,0,0,0.25), 0 10px 10px -5px rgba(0,0,0,0.15)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              maxWidth: '88%',
              textAlign: 'center',
              animation: 'toastPop 0.2s ease-out',
            }}
          >
            {toastMessage}
          </div>
        )}
      </div>
      <style>{`
        .game-page-root .game-scroll-area::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
        @keyframes toastPop {
          from { opacity: 0; transform: translate(-50%, -50%) scale(0.92); }
          to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
      `}</style>
    </div>
  );
} 