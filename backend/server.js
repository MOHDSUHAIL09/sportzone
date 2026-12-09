// DEMO ONLY: test environment, nakli balance. Run: node server.js (Node 18+, "type": "module")
// server .env: BETNEX_API_KEY, BETNEX_GAME_ID, APP_ORIGIN
import "dotenv/config";
import crypto from "node:crypto";
import express from "express";

const { BETNEX_API_KEY, BETNEX_GAME_ID, APP_ORIGIN = "http://localhost:5173" } = process.env;
const TEST_URL = "http://livecasinoapi.betnex.co:8055/casino/getgameurl";
const wallet = { coins: 1000 }; // free coins: na kharid, na cash out

const app = express();

app.get("/api/demo-wallet", (req, res) => res.json(wallet));

app.post("/api/demo-wallet/reset", (req, res) => {
  wallet.coins = 1000;
  res.json(wallet);
});

app.post("/api/poker/demo-launch", async (req, res) => {
  if (!BETNEX_API_KEY || !BETNEX_GAME_ID) {
    return res.status(500).json({ error: "Server .env mein key ya game ID missing hai." });
  }

  try {
    const response = await fetch(TEST_URL, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", "x-betnex-key": BETNEX_API_KEY },
      body: JSON.stringify({
        // 2 char prefix + random alphanumeric, koi real user data nahi
        username: `sz${crypto.randomBytes(5).toString("hex")}`,
        gameId: BETNEX_GAME_ID,
        money: wallet.coins,
        platform: 1,
        currency: "INR",
        home_url: new URL("/poker", APP_ORIGIN).href,
        lang: "en",
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await response.json().catch(() => null);
    const url = data?.payload?.game_launch_url;

    if (!response.ok || data?.code !== 0 || !url) {
      console.error("Betnex launch failed", response.status, data?.msg);
      return res.status(502).json({ error: data?.msg || "Demo launch fail hua." });
    }
    res.json({ url });
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: "Betnex se connection nahi hua." });
  }
});

// Sirf apne computer par chalega
app.listen(3001, "127.0.0.1", () => console.log("Demo server: http://127.0.0.1:3001"));
