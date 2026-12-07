import { useEffect, useRef, useState } from "react";
import { useUser } from "../context/UserContext";

const API_URL = (
  import.meta.env.VITE_BETNEX_API_URL || ""
).trim();

const API_KEY = (
  import.meta.env.VITE_BETNEX_API_KEY || ""
).trim();

const GAME_ID = (
  import.meta.env.VITE_BETNEX_AVIATOR_GAME_ID || ""
).trim();

export default function AviatorGame() {
  const { userData, loading: userLoading } = useUser();

  const [gameUrl, setGameUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const launchRef = useRef(null);

  const accountId = String(
    userData?.regno ??
    userData?.Regno ??
    userData?.RegNo ??
    ""
  ).trim();

  const username = `sportzone${accountId}`;

  const walletBalance = Number(
    userData?.TopupWallet
  );

  useEffect(() => {
    if (userLoading || !userData) return;

    if (
      !accountId ||
      !/^[a-zA-Z0-9]{4,32}$/.test(username)
    ) {
      setError("Invalid player username.");
      setLoading(false);
      return;
    }

    if (
      userData.TopupWallet == null ||
      !Number.isFinite(walletBalance) ||
      walletBalance < 0
    ) {
      setError("Invalid TopupWallet balance.");
      setLoading(false);
      return;
    }

    async function launchGame() {
      if (!API_URL || !API_KEY || !GAME_ID) {
        throw new Error(
          "Betnex configuration missing in .env"
        );
      }

      const endpoint = new URL(
        `${API_URL.replace(/\/+$/, "")}/getgameurl`
      );

      // Only Betnex test environment.
      if (
        endpoint.hostname !== "livecasinoapi.betnex.co" ||
        endpoint.port !== "8055" ||
        endpoint.pathname !== "/casino/getgameurl"
      ) {
        throw new Error("Invalid Betnex test API URL.");
      }

      const payload = {
        username,
        gameId: GAME_ID,
        money: walletBalance,
        platform: 1,
        currency: "INR",
        home_url: window.location.href,
        lang: "en",
      };

      console.log("Aviator demo balance:", walletBalance);

      const response = await fetch(endpoint.href, {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "x-betnex-key": API_KEY,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });

      const data = await response.json();

      if (
        !response.ok ||
        data.status === false ||
        data.success === false
      ) {
        throw new Error(
          data.message ||
          data.msg ||
          "Aviator launch failed."
        );
      }

      const url =
        data.url ||
        data.game_launch_url ||
        data.payload?.url ||
        data.payload?.game_launch_url;

      if (!url) {
        throw new Error("Game URL not received.");
      }

      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== "https:") {
        throw new Error("Invalid game URL.");
      }

      return parsedUrl.href;
    }

    if (launchRef.current?.username !== username) {
      launchRef.current = {
        username,
        request: launchGame(),
      };
    }

    let active = true;

    launchRef.current.request
      .then((url) => {
        if (!active) return;

        setGameUrl(url);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;

        setError(err.message);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    userLoading,
    userData,
    accountId,
    username,
    walletBalance,
  ]);

  return (
    <div
      style={{
        width: "100%",
        height: "calc(100dvh - 220px)",
        minHeight: "300px",
        background: "#101010",
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch",
        boxSizing: "border-box",
      }}
    >
      {userLoading || loading ? (
        <div
          style={{
            height: "100%",
            display: "grid",
            placeItems: "center",
            color: "#fff",
          }}
        >
          Loading Aviator...
        </div>
      ) : error ? (
        <div
          style={{
            padding: 20,
            color: "#ff5555",
            textAlign: "center",
          }}
        >
          {error}
        </div>
      ) : (
        <iframe
          src={gameUrl}
          title="SPRIBE Aviator Demo"
          allow="autoplay; fullscreen"
          allowFullScreen
          style={{
            width: "100%",
            height: "100%",
            border: "none",
            display: "block",
          }}
        />
      )}
    </div>
  );
}