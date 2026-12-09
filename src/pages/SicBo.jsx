import { useEffect, useRef, useState } from "react";
import { useUser } from "../context/UserContext";

const API_URL = (import.meta.env.VITE_BETNEX_API_URL || "").trim();
const API_KEY = (import.meta.env.VITE_BETNEX_API_KEY || "").trim();
const GAME_ID = "de0dc8a7fd369bd39a2d5747be87825c";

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

async function launchSicBo(username, walletBalance) {
  if (!API_URL || !API_KEY) {
    throw new Error("Betnex API URL ya key .env mein missing hai.");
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
      money: 100,
      platform: window.matchMedia("(pointer: coarse)").matches ? 2 : 1,
      currency: "INR",
      home_url: new URL(window.location.href).href,
      lang: "en",
    }),
    signal: AbortSignal.timeout(30_000),
  });

  const data = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    throw new Error(`Betnex access denied (${response.status}). API key check karo.`);
  }

  if (!response.ok || !data || data.status === false || data.success === false || String(data.code) !== "0") {
    const message = data?.message || data?.msg || data?.error;

    throw new Error(
      typeof message === "string"
        ? message
        : `Sic Bo launch failed (${response.status}).`,
    );
  }

  const { game_name, provider, game_launch_url } = data.payload ?? {};
  if (
    String(game_name ?? "").trim().toLowerCase() !== "sic bo" ||
    String(provider ?? "").trim().toUpperCase() !== "JILIGAMING"
  ) {
    throw new Error("Betnex ne JILIGAMING Sic Bo ka launch confirm nahi kiya.");
  }

  const launchUrl = game_launch_url;

  let gameUrl;
  try {
    gameUrl = new URL(launchUrl);
  } catch {
    throw new Error("Betnex se valid game URL nahi mila.");
  }

  if (gameUrl.protocol !== "https:" || gameUrl.username || gameUrl.password) {
    throw new Error("Betnex iframe URL HTTPS hona chahiye.");
  }

  return gameUrl.href;
}

export default function SicBo() {
  const { userData, loading: userLoading } = useUser();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const launchRef = useRef(null);

  const accountId = String(
    userData?.regno ?? userData?.Regno ?? userData?.regNo ?? userData?.RegNo ?? "",
  ).trim();
  const username = accountId ? `sportzone${accountId}` : "";
  const validUsername = /^[a-zA-Z0-9]{4,32}$/.test(username);
  const balanceText = String(userData?.WorkingWallet ?? userData?.workingWallet ?? "").trim();
  const parsedBalance = Number(balanceText);
  const walletBalance =
    /^\d+(\.\d{1,2}0*)?$/.test(balanceText) &&
    Number.isFinite(parsedBalance) &&
    parsedBalance <= Number.MAX_SAFE_INTEGER / 100
      ? parsedBalance
      : 0;
  const launchKey = JSON.stringify([username, attempt]);

  useEffect(() => {
    if (userLoading || !validUsername) return;

    if (launchRef.current?.key !== launchKey) {
      launchRef.current = {
        key: launchKey,
        request: launchSicBo(username, walletBalance),
      };
    }

    let active = true;

    launchRef.current.request.then(
      (url) => {
        if (active) setResult({ key: launchKey, url });
      },
      (error) => {
        if (!active) return;

        let message = error.message || "Sic Bo launch nahi hua.";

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
  }, [launchKey, username, userLoading, validUsername, walletBalance]);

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
          title="Sic Bo"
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
      ) : (
        <div style={messageStyle} role="status">Loading Sic Bo…</div>
      )}
    </div>
  );
}