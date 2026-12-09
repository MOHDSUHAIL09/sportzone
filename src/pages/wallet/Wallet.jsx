import { useRef, useState } from "react";
import { Wallet as WalletIcon } from "lucide-react";
import apiClient from "../../api/apiClient";
import { useUser } from "../../context/UserContext";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

const MAIN = "Main wallet";
const WORKING = "3rd party wallet";

const styles = {
  page: {
    boxSizing: "border-box",
    width: "calc(100% - 24px)",
    maxWidth: 680,
    margin: "24px auto 24px 12px",
    border: "1px solid #cfdde9",
    borderTop: "4px solid #07314d",
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#fff",
    color: "#0e2d43",
    boxShadow: "0 10px 32px rgba(13, 46, 71, 0.08)",
  },
  header: {
    position: "relative",
    isolation: "isolate",
    overflow: "hidden",
    minHeight: 142,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    padding: "clamp(18px, 4vw, 32px)",
    borderRadius: 12,
    background: "linear-gradient(112deg, #062b45 0%, #04344f 100%)",
    color: "#fff",
  },
  curve: {
    position: "absolute",
    zIndex: -1,
    left: "42%",
    width: "100%",
    height: 150,
    borderTop: "1px solid rgba(52, 191, 243, 0.48)",
    borderRadius: "50%",
    transform: "rotate(-23deg)",
    pointerEvents: "none",
  },

  totalLabel: {
    display: "block",
    color: "#f1f8ff",
    fontSize: 14,
  },
  total: {
    display: "block",
    marginTop: 4,
    color: "#fff",
    fontSize: "clamp(27px, 5vw, 44px)",
    lineHeight: 1.2,
    fontWeight: 750,
    fontVariantNumeric: "tabular-nums",
    overflowWrap: "anywhere",
  },
  body: {
    padding: "clamp(14px, 4vw, 24px)",
    backgroundColor: "#fff",
  },
  balances: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
    gap: 12,
  },
  tile: {
    minWidth: 0,
    padding: 16,
    border: "1px solid #b8d5e7",
    borderRadius: 10,
    backgroundColor: "#fff",
  },
  tileTitle: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    margin: 0,
    color: "#26465c",
    fontSize: 14,
    fontWeight: 650,
  },
  balance: {
    display: "block",
    marginTop: 8,
    color: "#0b2940",
    fontSize: "clamp(20px, 3vw, 25px)",
    fontVariantNumeric: "tabular-nums",
    overflowWrap: "anywhere",
  },
  transfer: {
    marginTop: 18,
    paddingTop: 16,
    borderTop: "1px solid #e0eaf2",
  },
  transferSummary: {
    display: "flex",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "4px 12px",
    margin: "0 0 10px",
    color: "#26465c",
    fontSize: 14,
  },
  button: {
    width: "100%",
    minHeight: 48,
    padding: "10px 14px",
    border: 0,
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 700,
  },
};

function readBalance(value) {
  const balance = Number(value);
  return Number.isFinite(balance) && balance > 0 ? balance : 0;
}

function WalletBalance({ label, amount, isSource }) {
  return (
    <div style={{ ...styles.tile, backgroundColor: isSource ? "#e9f5fc" : "#fff" }}>
      <h2 style={styles.tileTitle}>
        <WalletIcon size={20} strokeWidth={1.8} color="#0d4567" aria-hidden="true" />
        {label}
      </h2>
      <strong style={styles.balance}>{currency.format(amount)}</strong>
    </div>
  );
}

export default function Wallet() {
  const { userData, refreshData, isRefreshing } = useUser();
  const transferPending = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastTransfer, setLastTransfer] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const regno = Number(userData?.regno ?? userData?.Regno);
  const loginId = String(userData?.loginid ?? userData?.loginId ?? "").trim();
  const hasUser = Number.isSafeInteger(regno) && regno > 0 && Boolean(loginId);
  const topup = readBalance(userData?.TopupWallet);
  const working = readBalance(userData?.WorkingWallet);
  const total = topup + working;

  const ownTransfer = lastTransfer?.regno === regno ? lastTransfer : null;
  const preferredType = ownTransfer?.nextType ?? "wallettoaccount";
  const preferredAmount = preferredType === "wallettoaccount" ? topup : working;

  const type =
    preferredAmount > 0
      ? preferredType
      : preferredType === "wallettoaccount"
        ? "accounttowallet"
        : "wallettoaccount";

  const fromMain = type === "wallettoaccount";
  const amount = fromMain ? topup : working;
  const needsRefresh = ownTransfer?.staleUserData === userData;
  const disabled =
    !hasUser || isSubmitting || isRefreshing || (!needsRefresh && amount <= 0);

  async function handleTransfer() {
    if (disabled || transferPending.current) return;

    transferPending.current = true;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      if (needsRefresh) {
        const freshUserData = await refreshData();

        if (freshUserData) {
          setLastTransfer({ regno, nextType: preferredType });
          setFeedback({ error: false, message: "Balances updated." });
        } else {
          setFeedback({ error: true, message: "Could not refresh balances." });
        }
        return;
      }

      const { data } = await apiClient.post("/IncomePayout/internel-transfer", {
        regno,
        reciverLoginid: loginId,
        type,
        amount,
      });

      if (data?.result !== true) {
        setFeedback({ error: true, message: data?.message || "Transfer failed." });
        return;
      }

      const nextType = fromMain ? "accounttowallet" : "wallettoaccount";
      const freshUserData = await refreshData();

      setLastTransfer({
        regno,
        nextType,
        staleUserData: freshUserData ? null : userData,
      });

      setFeedback({
        error: !freshUserData,
        message: freshUserData
          ? data.message || "Transfer successful."
          : "Transfer successful. Could not load the updated balances.",
      });
    } catch (error) {
      setLastTransfer({ regno, nextType: preferredType, staleUserData: userData });
      setFeedback({
        error: true,
        message:
          error.response?.data?.message ||
          "Could not confirm the transfer. Refresh balances to review the result.",
      });
    } finally {
      transferPending.current = false;
      setIsSubmitting(false);
    }
  }

  let buttonText = "Transfer full balance";
  if (total === 0) buttonText = "No balance to transfer";
  if (needsRefresh) buttonText = "Refresh balances";
  if (isSubmitting) buttonText = needsRefresh ? "Refreshing…" : "Transferring…";

  return (
    <section aria-label="Wallet transfer" style={styles.page}>
      <header style={styles.header}>
        <div aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} style={{ ...styles.curve, top: 92 + index * 19 }} />
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <span style={styles.totalLabel}>Total balance</span>
          <strong style={styles.total}>{currency.format(total)}</strong>
        </div>
      </header>

      <div style={styles.body}>
        <div style={styles.balances}>
          <WalletBalance label={MAIN} amount={topup} isSource={fromMain && amount > 0} />
          <WalletBalance label={WORKING} amount={working} isSource={!fromMain && amount > 0} />
        </div>

        <div style={styles.transfer}>
          {hasUser && total > 0 && !needsRefresh && (
            <p style={styles.transferSummary}>
              <span>{fromMain ? MAIN : WORKING} → {fromMain ? WORKING : MAIN}</span>
              <strong>{currency.format(amount)}</strong>
            </p>
          )}

          <button
            type="button"
            disabled={disabled}
            onClick={handleTransfer}
            style={{
              ...styles.button,
              backgroundColor: disabled ? "#e4edf4" : "#086e94",
              color: disabled ? "#3e566a" : "#fff",
              cursor: disabled ? "not-allowed" : "pointer",
            }}
          >
            {buttonText}
          </button>

          {feedback && (
            <p
              role={feedback.error ? "alert" : "status"}
              style={{
                margin: "10px 0 0",
                color: feedback.error ? "#9b2432" : "#115b80",
                fontSize: 14,
              }}
            >
              {feedback.message}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}