import { useEffect, useRef, useState } from "react";
import { useUser } from "../context/UserContext";

const API_URL = (import.meta.env.VITE_BETNEX_API_URL || "").trim();
const API_KEY = (import.meta.env.VITE_BETNEX_API_KEY || "").trim();
const GAME_ID = (import.meta.env.VITE_BETNEX_GAME_ID || "").trim();

const containerStyle = {
  width: "100%",
  height: "calc(100dvh - 220px)",
  minHeight: 350,
  background: "#101010",
  color: "#fff",
  overflow: "hidden",
};

const messageStyle = {
  height: "100%",
  display: "grid",
  placeContent: "center",
  justifyItems: "center",
  gap: 12,
  padding: 20,
  textAlign: "center",
  boxSizing: "border-box",
};

async function launchPoker(username, walletBalance) {
  if (!API_URL || !API_KEY || !GAME_ID) {
    throw new Error("Betnex API URL, key, ya game ID .env mein missing hai.");
  }

  const endpoint = new URL(`${API_URL.replace(/\/+$/, "")}/getgameurl`);

  if (
    !["http:", "https:"].includes(endpoint.protocol) ||
    endpoint.hostname !== "livecasinoapi.betnex.co" ||
    endpoint.port !== "8055" ||
    endpoint.pathname !== "/casino/getgameurl" ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new Error("Betnex demo API URL check karo.");
  }

  const response = await fetch(endpoint.href, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-betnex-key": API_KEY,
    },
    body: JSON.stringify({
      username,
      gameId: GAME_ID,
      money: walletBalance,
      platform: 1,
      currency: "INR",
      home_url: new URL("/poker", window.location.origin).href,
      lang: "en",
    }),
    signal: AbortSignal.timeout(30_000),
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    throw new Error(`Betnex access denied (${response.status}). API key check karo.`);
  }

  if (!response.ok || !data || data.status === false || data.success === false) {
    const message = data?.message || data?.msg || data?.error;

    throw new Error(
      typeof message === "string"
        ? message
        : `Poker launch failed (${response.status}).`,
    );
  }

  const launchUrl =
    data.url ||
    data.game_launch_url ||
    data.payload?.game_launch_url ||
    data.payload?.url;

  let gameUrl;
  try {
    gameUrl = new URL(launchUrl);
  } catch {
    throw new Error("Betnex se valid game URL nahi mila.");
  }

  if (gameUrl.protocol !== "https:") {
    throw new Error("Betnex iframe URL HTTPS hona chahiye.");
  }

  return gameUrl.href;
}

export default function Poker() {
  const { userData, loading: userLoading } = useUser();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const launchRef = useRef(null);

  const accountId = String(userData?.regno ?? userData?.RegNo ?? "").trim();
  const username = accountId ? `sportzone${accountId}` : "";
  const validUsername = /^[a-zA-Z0-9]{4,32}$/.test(username);

  const balanceText = String(userData?.TopupWallet ?? "").trim();
  const walletBalance = Number(balanceText);
  const validBalance =
    /^\d+(\.\d{1,2})?$/.test(balanceText) &&
    Number.isFinite(walletBalance) &&
    walletBalance <= Number.MAX_SAFE_INTEGER / 100;

  const launchKey = JSON.stringify([username, attempt]);

  useEffect(() => {
    if (userLoading || !validUsername) return;

    if (launchRef.current?.key !== launchKey) {
      if (!validBalance) return;

      // Keep the current session when TopupWallet updates.
      launchRef.current = {
        key: launchKey,
        request: launchPoker(username, walletBalance),
      };
    }

    let active = true;

    launchRef.current.request.then(
      (url) => {
        if (active) setResult({ key: launchKey, url });
      },
      (error) => {
        if (!active) return;

        let message = error.message || "Poker launch nahi hua.";

        if (error.name === "TimeoutError") {
          message = "Betnex request timed out.";
        } else if (error instanceof TypeError) {
          message = "Betnex connection failed. Browser Console check karo.";
        }

        setResult({ key: launchKey, error: message });
      },
    );

    return () => {
      active = false;
    };
  }, [launchKey, username, userLoading, validUsername, validBalance, walletBalance]);

  const current = result?.key === launchKey ? result : null;

  return (
    <div style={containerStyle}>
      {userLoading ? (
        <div style={messageStyle} role="status">Loading user details…</div>
      ) : !validUsername ? (
        <div style={messageStyle} role="alert">
          Regno mein sirf letters aur numbers chahiye, maximum 23 characters.
        </div>
      ) : current?.url ? (
        <iframe
          key={launchKey}
          src={current.url}

          
          title="Poker 1-Day"
          allow="autoplay; fullscreen"
          allowFullScreen
          style={{ width: "100%", height: "100%", border: 0, display: "block" }}
        />
      ) : current?.error ? (
        <div style={messageStyle} role="alert">
          <span>{current.error}</span>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : !validBalance ? (
        <div style={messageStyle} role="alert">
          UserContext mein valid TopupWallet balance nahi mila.
        </div>
      ) : (
        <div style={messageStyle} role="status">Loading Poker…</div>
      )}
    </div>
  );
}