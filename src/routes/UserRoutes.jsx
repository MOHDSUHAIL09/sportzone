import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useUser } from "../context/UserContext";
import Layout from "../components/Layout";
import HomePage from "../pages/HomePage";
import LiveScoresPage from "../pages/LiveScoresPage";
import AllSportsPage from "../pages/AllSportsPage";
import SportHubPage from "../pages/SportHubPage";
import FixturesPage from "../pages/FixturesPage";
import MatchDetailsPage from "../pages/MatchDetailsPage";
import { LeaguesDirectoryPage, LeagueDetailPage } from "../pages/LeaguesPage";
import RankingsPage from "../pages/RankingsPage";
import { TeamsDirectoryPage, TeamDetailPage } from "../pages/TeamsPage";
import { PlayersDirectoryPage, PlayerDetailPage } from "../pages/PlayersPage";
import { ManagerDetailPage, RaceDetailPage, RefereeDetailPage, VenueDetailPage } from "../pages/EntityProfilesPage";
import PredictionArenaPage from "../pages/PredictionArenaPage";
import VirtualCoinsPage from "../pages/VirtualCoinsPage";
import LeaderboardPage from "../pages/LeaderboardPage";
import { PredictionHistoryPage } from "../pages/DashboardHistoryPages";
import CasinoPage from "../pages/CasinoPage";
import { AccountStatementPage, CasinoResultsPage, CurrentBetPage, SetButtonValuesPage } from "../pages/AccountExchangePages";
import { UserChangePasswordPage, UserFundTransferPage, UserTransferHistoryPage } from "../pages/UserAccountPages";
import { ColorProvider } from "../context/ColorContext";
import Game from "../components/game/Game";
import AviatorGame from "../pages/AviatorGame.jsx";
import PokerGame from "../pages/Poker.jsx";
import SicBo from "../pages/SicBo.jsx";
import Wallet from "../pages/wallet/Wallet.jsx";

function WebsiteSessionGuard({ children }) {
  const context = useUser();
  if (!context) {
    console.error("UserProvider is missing in App.jsx.");
    return <div style={{ padding: "20px", textAlign: "center" }}>Unable to initialize user session.</div>;
  }
  const { userData, isLoggedIn, isAuthenticated, loading } = context;
  const regno = userData?.regno ?? userData?.Regno ?? sessionStorage.getItem("Regno");
  const validRegno = regno != null && String(regno).trim() !== "" && !["null", "undefined", "0"].includes(String(regno).trim().toLowerCase());
  if (loading) return <div className="sz-login-screen" aria-hidden="true" />;
  const hasValidSession = Boolean(isLoggedIn ?? isAuthenticated) && validRegno;
  if (!hasValidSession) return <Navigate to="/login" replace />;
  return children;
}

export default function UserRoutes() {
  return (
    <WebsiteSessionGuard>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
            <Route path="/wallet" element={<Wallet/>} />
          <Route path="/casino" element={<CasinoPage />} />
          <Route path="/live" element={<LiveScoresPage />} />
          <Route path="/sports" element={<AllSportsPage />} />
          <Route path="/football" element={<SportHubPage defaultSport="football" />} />
          <Route path="/cricket" element={<SportHubPage defaultSport="cricket" />} />
          <Route path="/tennis" element={<SportHubPage defaultSport="tennis" />} />
          <Route path="/basketball" element={<SportHubPage defaultSport="basketball" />} />
          <Route path="/sport/:sportSlug" element={<SportHubPage />} />
          <Route path="/game" element={<ColorProvider><Game /></ColorProvider>} />
          {/* Aviator demo */}
          <Route path="/aviator" element={<AviatorGame />} />
          <Route path="/poker" element={<PokerGame/>} />
          <Route path="/sicbo" element={<SicBo/>} />
          <Route path="/fixtures" element={<FixturesPage mode="fixtures" />} />
          <Route path="/results" element={<FixturesPage mode="results" />} />
          <Route path="/match/:id" element={<MatchDetailsPage />} />
          <Route path="/game-details/:sportId/:id" element={<MatchDetailsPage />} />
          <Route path="/teams" element={<TeamsDirectoryPage />} />
          <Route path="/team/:id" element={<TeamDetailPage />} />
          <Route path="/players" element={<PlayersDirectoryPage />} />
          <Route path="/player/:id" element={<PlayerDetailPage />} />
          <Route path="/leagues" element={<LeaguesDirectoryPage />} />
          <Route path="/league/:id" element={<LeagueDetailPage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/search" element={<Navigate to="/home" replace />} />
          <Route path="/venue/:id" element={<VenueDetailPage />} />
          <Route path="/referee/:id" element={<RefereeDetailPage />} />
          <Route path="/manager/:id" element={<ManagerDetailPage />} />
          <Route path="/race/:id" element={<RaceDetailPage />} />
          <Route path="/arena" element={<PredictionArenaPage />} />
          <Route path="/wallet" element={<VirtualCoinsPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/history" element={<PredictionHistoryPage />} />
          <Route path="/account-statement" element={<AccountStatementPage />} />
          <Route path="/current-bet" element={<CurrentBetPage />} />
          <Route path="/casino-results" element={<CasinoResultsPage />} />
          <Route path="/set-button-values" element={<SetButtonValuesPage />} />
          <Route path="/fund-transfer" element={<UserFundTransferPage />} />
          <Route path="/transfer-history" element={<UserTransferHistoryPage />} />
          <Route path="/change-password" element={<UserChangePasswordPage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Layout>
    </WebsiteSessionGuard>
  );
}