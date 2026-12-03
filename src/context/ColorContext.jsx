// File: src/context/ColorContext.jsx

import {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
} from "react";
import apiClient from "../api/apiClient";

export const ColorContext = createContext();

export const ColorProvider = ({ children }) => {
  const [dashboard, setDashboard] = useState(null);
  const [gameResults, setGameResults] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [clientSeconds, setClientSeconds] = useState(0);

  const Regno = sessionStorage.getItem("Regno");

  const pollingRef = useRef(null);
  const clientSecondsRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const currentGameIdRef = useRef(null);       // ✅ Current gameId track
  const closedGamesRef = useRef(new Set());    // ✅ Already closed games

  // ===================== DASHBOARD API =====================
  const fetchDashboard = useCallback(async (Regno) => {
    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.get(`/Game/game-dashboard/${Regno}`);
      const data = response.data;

      if (data.result === "true" && data.response) {
        setDashboard(data.response);
        currentGameIdRef.current = data.response.gameid;   // ✅ Ref update
        return data.response;
      } else {
        throw new Error("API returned result: false");
      }
    } catch (err) {
      console.error("❌ [Dashboard] Error:", err);
      setError(err.response?.data?.message || err.message);
      setDashboard(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ===================== GAME RESULTS API =====================
  const fetchGameResults = useCallback(
    async (pageIndex = 1, pageSize = 10) => {
      try {
        const response = await apiClient.get(
          `/Game/game-result?PageIndex=${pageIndex}&PageSize=${pageSize}`
        );
        const data = response.data;

        if (data.success && data.data?.data) {
          const results = data.data.data;
          setGameResults(results);

          if (results.length > 0) {
            const latest = results[0];
            const num = Number(latest.betnumber);
            const colorLower = (latest.betcolor || "red").toLowerCase();
            const bigSmall = latest.BigSmallName || "Small";

            setLatestResult({
              id: latest.id,
              period: latest.gameid,
              game: latest.game,
              number: num,
              color: latest.betcolor,
              colors: [colorLower],
              bigSmall: bigSmall,
              edate: latest.edate,
              winBigSmall: latest.WinBigSmall,
            });

          }

          return {
            items: results,
            totalCount: data.data.totalCount,
            pageIndex: data.data.pageIndex,
          };
        }
      } catch (err) {
        console.error("❌ [GameResult] Error:", err);
        return null;
      }
    },
    []
  );

  // ===================== PLACE BET API =====================
  const placeBet = useCallback(
    async ({ gameId, gameName, regNo, amount, bet }) => {;

      try {
        const response = await apiClient.post(`/Game/place-bet`, {
          gameId,
          gameName,
          regNo,
          amount,
          bet,
        });

        const data = response.data;

        if (
          data.result === "true" ||
          data.success === true ||
          data.statusCode === 200
        ) {
          return { success: true, data };
        } else {
          throw new Error(data.message || "Bet placement failed");
        }
      } catch (err) {
        console.error("❌ [Bet] Error:", err);
        return {
          success: false,
          error:
            err.response?.data?.message ||
            err.response?.data?.error ||
            err.message,
        };
      }
    },
    []
  );

  // ===================== CLOSE BET API ✅ =====================
  const closeBet = useCallback(async (uniqueId) => {


    try {
      const response = await apiClient.post(`/Game/CloseBet`, {
        regno: 0,
        gamename: "0",
        unique_id: String(uniqueId),
      });

      const data = response.data;
      return { success: true, data };
    } catch (err) {
      console.error("❌ [CloseBet] Error:", err);
      return {
        success: false,
        error:
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message,
      };
    }
  }, []);

  // ===================== CLIENT SECONDS INIT =====================
  useEffect(() => {
    if (dashboard?.seconds !== undefined) {
      setClientSeconds(dashboard.seconds);
      clientSecondsRef.current = dashboard.seconds;
    }
  }, [dashboard?.gameid, dashboard?.seconds]);

  // ===================== CLIENT SECONDS TICK + AUTO CLOSEBET =====================
  useEffect(() => {
    const interval = setInterval(() => {
      setClientSeconds((prev) => {
        const next = prev > 0 ? prev - 1 : 0;
        clientSecondsRef.current = next;

        // ✅ Jab 4 second bache — CloseBet call karo
        if (next === 4) {
          const currentGameId = currentGameIdRef.current;

          if (
            currentGameId &&
            !closedGamesRef.current.has(currentGameId)
          ) {
            closedGamesRef.current.add(currentGameId);
            closeBet(currentGameId);
          }
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [closeBet]);

  // ===================== SMART POLLING =====================
  useEffect(() => {
    if (!Regno) return;

    if (pollingRef.current) clearInterval(pollingRef.current);

    pollingRef.current = setInterval(async () => {
      if (clientSecondsRef.current <= 1 && !isRefreshingRef.current) {
        isRefreshingRef.current = true;

        const oldGameId = currentGameIdRef.current;
        const newDash = await fetchDashboard(Regno);

        if (newDash && newDash.gameid !== oldGameId) {
          await fetchGameResults(1, 100);
        }

        isRefreshingRef.current = false;
      }
    }, 1000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [Regno, fetchDashboard, fetchGameResults]);

  // ===================== INITIAL FETCH =====================
  useEffect(() => {
    if (Regno) {
      fetchDashboard(Regno);
      fetchGameResults(1, 100);
    }
  }, [Regno, fetchDashboard, fetchGameResults]);

  return (
    <ColorContext.Provider
      value={{
        dashboard,
        gameResults,
        latestResult,
        clientSeconds,
        loading,
        error,
        Regno,
        fetchDashboard,
        fetchGameResults,
        placeBet,
        closeBet,        // ✅ Expose
      }}
    >
      {children}
    </ColorContext.Provider>
  );
};

export const useColor = () => {
  const ctx = useContext(ColorContext);
  if (!ctx) throw new Error("useColor must be used inside ColorProvider");
  return ctx;
};