import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleChevronRight,
} from 'lucide-react';

import { sound } from '../../utils/audio.js';
import { useColor } from '../../context/ColorContext.jsx';

// Read API fields
const getValue = (obj, keys, fallback = null) => {
  const entries = Object.entries(obj || {});

  for (const key of keys) {
    const match = entries.find(
      ([name]) =>
        name.toLowerCase().replace(/[_-]/g, '') ===
        key.toLowerCase().replace(/[_-]/g, '')
    );

    if (
      match &&
      match[1] !== null &&
      match[1] !== undefined &&
      match[1] !== ''
    ) {
      return match[1];
    }
  }

  return fallback;
};

const normalizeText = (value) =>
  String(value ?? '').trim().toLowerCase();

// Normalize user bet
const normalizeBet = (bet, index) => {
  const selection =
    typeof bet.bet === 'object' && bet.bet !== null
      ? bet.bet
      : {};

  const betValue = getValue(
    bet,
    [
      'betValue',
      'betNumber',
      'selectedNumber',
      'selectedValue',
      'betColor',
      'selection',
      'selectValue',
      'betOn',
      'betLabel',
      'number',
      'color',
      'choice',
    ],
    getValue(
      selection,
      ['value', 'number', 'color', 'label', 'betValue'],
      typeof bet.bet === 'string' ||
      typeof bet.bet === 'number'
        ? bet.bet
        : null
    )
  );

  let betType = normalizeText(
    getValue(
      bet,
      ['betType', 'selectionType', 'type'],
      getValue(selection, ['type', 'betType'], '')
    )
  );

  const value = normalizeText(betValue);

  if (!betType) {
    if (/^[0-9]$/.test(value)) {
      betType = 'number';
    } else if (
      ['red', 'green', 'violet', 'purple'].includes(value)
    ) {
      betType = 'color';
    } else if (['big', 'small'].includes(value)) {
      betType = 'size';
    }
  }

  return {
    id: getValue(bet, ['id', 'betId', 'srNo'], index),

    period: getValue(
      bet,
      ['period', 'gameid', 'gameId', 'periodNo'],
      '—'
    ),

    gameName: getValue(
      bet,
      ['gameName', 'game', 'mode']
    ),

    timestamp: getValue(bet, [
      'timestamp',
      'edate',
      'createdAt',
      'betTime',
      'date',
      'entryDate',
    ]),

    betType,
    betValue,

    amount: getValue(bet, [
      'amount',
      'betAmount',
      'betAmt',
      'totalAmount',
    ]),

    winAmount: getValue(bet, [
      'winAmount',
      'winningAmount',
      'winAmt',
      'winningAmt',
      'payoutAmount',
    ]),

    lossAmount: getValue(bet, [
      'lossAmount',
      'lostAmount',
      'lossAmt',
    ]),

    status: normalizeText(
      getValue(bet, [
        'status',
        'betStatus',
        'resultStatus',
        'winStatus',
      ])
    ),
  };
};

// Date formatter
const formatDateTime = (timestamp) => {
  if (!timestamp) return '—';

  let value = timestamp;

  if (/^\d+$/.test(String(value))) {
    value = Number(value);

    if (value < 1000000000000) {
      value *= 1000;
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(timestamp);
  }

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');

  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
};

// Amount formatter
const formatAmount = (amount) => {
  if (
    amount === null ||
    amount === undefined ||
    amount === ''
  ) {
    return '—';
  }

  const value = Number(amount);

  return Number.isFinite(value)
    ? Math.abs(value).toFixed(2)
    : '—';
};

// Match user bet with actual game result
const getBetResult = (bet, gameResults) => {
  const matchingResults = gameResults.filter(
    (item) =>
      String(getValue(item, ['gameid', 'period'])) ===
      String(bet.period)
  );

  const result =
    matchingResults.length === 1
      ? matchingResults[0]
      : matchingResults.find(
          (item) =>
            bet.gameName &&
            normalizeText(getValue(item, ['game', 'gameName'])) ===
              normalizeText(bet.gameName)
        );

  // Prefer confirmed backend status
  if (['won', 'win', 'success'].includes(bet.status)) {
    return { status: 'won', result };
  }

  if (
    ['lost', 'lose', 'loss', 'failed', 'fail'].includes(
      bet.status
    )
  ) {
    return { status: 'lost', result };
  }

  // Result is not available in loaded game history
  if (!result) {
    return {
      status: ['pending', 'waiting', 'processing'].includes(
        bet.status
      )
        ? 'pending'
        : 'unavailable',
      result: null,
    };
  }

  const betType = normalizeText(bet.betType);
  const betValue = normalizeText(bet.betValue);

  const resultNumber = getValue(result, [
    'betnumber',
    'number',
    'resultNumber',
  ]);

  const resultColor = normalizeText(
    getValue(result, ['betcolor', 'color'])
  );

  const resultSize = normalizeText(
    getValue(result, ['BigSmallName', 'bigSmall'])
  );

  // Number comparison
  if (
    betType === 'number' &&
    /^[0-9]$/.test(betValue) &&
    /^[0-9]$/.test(String(resultNumber ?? ''))
  ) {
    return {
      status:
        Number(betValue) === Number(resultNumber)
          ? 'matched'
          : 'not-matched',
      result,
    };
  }

  // Color comparison
  if (['color', 'colour'].includes(betType)) {
    const selectedColor =
      betValue === 'purple' ? 'violet' : betValue;

    const colors = resultColor
      .split(/[,/+\s|&]+/)
      .filter(Boolean)
      .map((color) =>
        color === 'purple' ? 'violet' : color
      );

    if (
      ['red', 'green', 'violet'].includes(selectedColor) &&
      colors.length > 0 &&
      colors.every((color) =>
        ['red', 'green', 'violet'].includes(color)
      )
    ) {
      return {
        status: colors.includes(selectedColor)
          ? 'matched'
          : 'not-matched',
        result,
      };
    }
  }

  // Big / Small comparison
  if (
    ['size', 'bigsmall', 'big/small'].includes(betType) &&
    ['big', 'small'].includes(betValue) &&
    ['big', 'small'].includes(resultSize)
  ) {
    return {
      status:
        betValue === resultSize
          ? 'matched'
          : 'not-matched',
      result,
    };
  }

  return {
    status: 'unavailable',
    result,
  };
};

// Status design
const getStatusStyle = (status) => {
  switch (status) {
    case 'won':
      return {
        label: 'Win',
        color: '#22b65d',
      };

    case 'lost':
      return {
        label: 'Lose',
        color: '#ff4d55',
      };

    case 'matched':
      return {
        label: 'Win',
        color: '#22b65d',
      };

    case 'not-matched':
      return {
        label: 'Lose',
        color: '#ff4d55',
      };

    case 'pending':
      return {
        label: 'Pending',
        color: '#e9a323',
      };

    default:
      return {
        label: 'Unavailable',
        color: '#999999',
      };
  }
};

// Number and color design
const getBadgeStyle = (bet) => {
  const value = normalizeText(bet.betValue);

  if (
    bet.betType === 'number' &&
    /^[0-9]$/.test(value)
  ) {
    const number = Number(value);

    if (number === 0) {
      return {
        background:
          'linear-gradient(135deg, #ff4d55 50%, #dc35e5 50%)',
        text: '0',
      };
    }

    if (number === 5) {
      return {
        background:
          'linear-gradient(135deg, #48c057 50%, #dc35e5 50%)',
        text: '5',
      };
    }

    return {
      background: [1, 3, 7, 9].includes(number)
        ? '#48c057'
        : '#ff4d55',
      text: String(number),
    };
  }

  if (value === 'red') {
    return {
      background: '#ff4d55',
      text: '',
    };
  }

  if (value === 'green') {
    return {
      background: '#48c057',
      text: '',
    };
  }

  if (value === 'violet' || value === 'purple') {
    return {
      background: '#dc35e5',
      text: '',
    };
  }

  if (value === 'big') {
    return {
      background: '#f5a623',
      text: 'B',
    };
  }

  if (value === 'small') {
    return {
      background: '#4a90e2',
      text: 'S',
    };
  }

  return {
    background: '#a3a3a3',
    text: value || '—',
  };
};

export const MyHistoryTab = ({ bets = [] }) => {
  const { gameResults = [] } = useColor();

  const [currentPage, setCurrentPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  const pageSize = 5;

  const rawBets = Array.isArray(bets) ? bets : [];

  const results = Array.isArray(gameResults)
    ? gameResults
    : [];

  const displayBets = rawBets.map((item, index) => {
    const bet = normalizeBet(item, index);

    const outcome = getBetResult(bet, results);

    return {
      ...bet,
      calculatedStatus: outcome.status,
      gameResult: outcome.result,
    };
  });

  const totalPages = Math.max(
    1,
    Math.ceil(displayBets.length / pageSize)
  );

  const activePage = Math.min(currentPage, totalPages);

  const currentItems = displayBets.slice(
    (activePage - 1) * pageSize,
    activePage * pageSize
  );

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages) return;

    sound.playClick();
    setExpandedId(null);
    setCurrentPage(page);
  };

  const handleExpand = (id) => {
    sound.playClick();

    setExpandedId((previous) =>
      previous === id ? null : id
    );
  };

  return (
    <div
      style={{
        width: '100%',
        background: '#ffffff',
        borderRadius: '12px',
        overflow: 'hidden',
        boxSizing: 'border-box',
        fontFamily: 'Arial, sans-serif',
      }}
    >
      {/* Detail Button */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          padding: '12px 12px 5px',
        }}
      >
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setShowDetails((previous) => !previous);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: '#ffffff',
            color: '#777777',
            border: '1px solid #d9d9d9',
            borderRadius: '12px',
            padding: '8px 12px',
            fontSize: '13px',
            cursor: 'pointer',
          }}
        >
          {showDetails ? 'Hide Detail' : 'Detail'}

          <CircleChevronRight
            size={16}
            strokeWidth={1.5}
          />
        </button>
      </div>

      {/* Empty History */}
      {displayBets.length === 0 && (
        <div
          style={{
            padding: '55px 15px',
            textAlign: 'center',
            fontSize: '14px',
            color: '#999999',
          }}
        >
          No history available
        </div>
      )}

      {/* History List */}
      <div style={{ padding: '0 10px' }}>
        {currentItems.map((bet, index) => {
          const badge = getBadgeStyle(bet);

          const status = getStatusStyle(
            bet.calculatedStatus
          );

          const isWon = bet.calculatedStatus === 'won';
          const isMatched = bet.calculatedStatus === 'matched';
          const isLost = bet.calculatedStatus === 'lost';
          const isNotMatched = bet.calculatedStatus === 'not-matched';

          const rowId = `${bet.id}-${index}`;

          const isExpanded =
            showDetails || expandedId === rowId;

          const amount = formatAmount(
            (isWon || isMatched)
              ? bet.winAmount
              : (isLost || isNotMatched)
              ? bet.lossAmount ?? bet.amount
              : bet.amount
          );

          return (
            <div
              key={rowId}
              style={{
                borderBottom: '1px solid #e2e2e2',
              }}
            >
              {/* Main History Row */}
              <button
                type="button"
                onClick={() => handleExpand(rowId)}
                aria-expanded={isExpanded}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '15px 0',
                  minHeight: '80px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  boxSizing: 'border-box',
                }}
              >
                {/* Left Section */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {/* Selected Number / Color */}
                  <div
                    style={{
                      width: '45px',
                      height: '45px',
                      borderRadius: '12px',
                      background: badge.background,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '15px',
                      fontWeight: '400',
                      flexShrink: 0,
                    }}
                  >
                    {badge.text}
                  </div>

                  {/* Period and Date */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '15px',
                        fontWeight: '400',
                        color: '#303030',
                        lineHeight: '19px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {bet.period}
                    </span>

                    <span
                      style={{
                        fontSize: '12px',
                        color: '#929292',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatDateTime(bet.timestamp)}
                    </span>
                  </div>
                </div>

                {/* Right Section */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: '5px',
                    flexShrink: 0,
                  }}
                >
                  {/* Status */}
                  <span
                    style={{
                      minWidth: '84px',
                      border: `1px solid ${status.color}`,
                      borderRadius: '5px',
                      background: '#ffffff',
                      color: status.color,
                      padding: '1px 8px',
                      fontSize: '12px',
                      lineHeight: '17px',
                      textAlign: 'center',
                      boxSizing: 'border-box',
                    }}
                  >
                    {status.label}
                  </span>

                  {/* Amount */}
                  <span
                    style={{
                      color:
                        isWon || isLost || isMatched || isNotMatched
                          ? status.color
                          : '#777777',
                      fontSize: '15px',
                      fontWeight: '400',
                    }}
                  >
                    {amount === '—'
                      ? '—'
                      : `${isWon || isMatched ? '+' : isLost || isNotMatched ? '-' : ''}₹${amount}`}
                  </span>
                </div>
              </button>

              {/* Expanded Details */}
              {isExpanded && (
                <div
                  style={{
                    background: '#f7f7f7',
                    borderRadius: '8px',
                    padding: '12px',
                    marginBottom: '12px',
                  }}
                >
                  {[
                    {
                      label: 'Period',
                      value: bet.period,
                    },
                    {
                      label: 'Bet Type',
                      value: bet.betType || '—',
                    },
                    {
                      label: 'Selected',
                      value: bet.betValue ?? '—',
                    },
                    {
                      label: 'Bet Amount',
                      value: `₹${formatAmount(bet.amount)}`,
                    },
                    {
                      label: 'Result Number',
                      value: getValue(
                        bet.gameResult,
                        ['betnumber', 'number'],
                        '—'
                      ),
                    },
                    {
                      label: 'Result Color',
                      value: getValue(
                        bet.gameResult,
                        ['betcolor', 'color'],
                        '—'
                      ),
                    },
                    {
                      label: 'Result Size',
                      value: getValue(
                        bet.gameResult,
                        ['BigSmallName', 'bigSmall'],
                        '—'
                      ),
                    },
                    {
                      label: 'Status',
                      value: status.label,
                    },
                    {
                      label: 'Time',
                      value: formatDateTime(bet.timestamp),
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 0',
                        fontSize: '12px',
                      }}
                    >
                      <span style={{ color: '#888888' }}>
                        {item.label}
                      </span>

                      <span
                        style={{
                          color: '#333333',
                          textAlign: 'right',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {String(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {displayBets.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '25px',
            padding: '22px 10px',
            background: '#ffffff',
          }}
        >
          <button
            type="button"
            disabled={activePage <= 1}
            onClick={() =>
              handlePageChange(activePage - 1)
            }
            aria-label="Previous page"
            style={{
              width: '38px',
              height: '38px',
              border: 'none',
              borderRadius: '5px',
              background:
                activePage <= 1
                  ? '#f4f4f4'
                  : '#14834c',
              color:
                activePage <= 1
                  ? '#cccccc'
                  : '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor:
                activePage <= 1
                  ? 'not-allowed'
                  : 'pointer',
            }}
          >
            <ChevronLeft size={21} />
          </button>

          <span
            style={{
              fontSize: '13px',
              color: '#555555',
            }}
          >
            {activePage}/{totalPages}
          </span>

          <button
            type="button"
            disabled={activePage >= totalPages}
            onClick={() =>
              handlePageChange(activePage + 1)
            }
            aria-label="Next page"
            style={{
              width: '38px',
              height: '38px',
              border: 'none',
              borderRadius: '5px',
              background:
                activePage >= totalPages
                  ? '#f4f4f4'
                  : '#14834c',
              color:
                activePage >= totalPages
                  ? '#cccccc'
                  : '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor:
                activePage >= totalPages
                  ? 'not-allowed'
                  : 'pointer',
            }}
          >
            <ChevronRight size={21} />
          </button>
        </div>
      )}
    </div>
  );
};