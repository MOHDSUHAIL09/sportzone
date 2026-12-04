import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";

// User Context
import { useUser } from "../context/UserContext";

// Layout
import Layout from "../components/Layout";

// Main Pages
import HomePage from "../pages/HomePage";
import LiveScoresPage from "../pages/LiveScoresPage";
import AllSportsPage from "../pages/AllSportsPage";
import SportHubPage from "../pages/SportHubPage";
import FixturesPage from "../pages/FixturesPage";
import MatchDetailsPage from "../pages/MatchDetailsPage";

// Leagues
import {
  LeaguesDirectoryPage,
  LeagueDetailPage,
} from "../pages/LeaguesPage";

// Rankings
import RankingsPage from "../pages/RankingsPage";

// Teams
import {
  TeamsDirectoryPage,
  TeamDetailPage,
} from "../pages/TeamsPage";

// Players
import {
  PlayersDirectoryPage,
  PlayerDetailPage,
} from "../pages/PlayersPage";

// Entity Profiles
import {
  ManagerDetailPage,
  RaceDetailPage,
  RefereeDetailPage,
  VenueDetailPage,
} from "../pages/EntityProfilesPage";

// Arena
import PredictionArenaPage from "../pages/PredictionArenaPage";
import VirtualCoinsPage from "../pages/VirtualCoinsPage";
import LeaderboardPage from "../pages/LeaderboardPage";

import {
  PredictionHistoryPage,
} from "../pages/DashboardHistoryPages";

// Casino
import CasinoPage from "../pages/CasinoPage";

// Account Pages
import {
  AccountStatementPage,
  CasinoResultsPage,
  CurrentBetPage,
  SetButtonValuesPage,
} from "../pages/AccountExchangePages";

// User Account Pages
import {
  UserChangePasswordPage,
  UserFundTransferPage,
  UserTransferHistoryPage,
} from "../pages/UserAccountPages";

// Color Game
import { ColorProvider } from "../context/ColorContext";
import Game from "../components/game/Game";

// ==========================================
// USER SESSION GUARD
// ==========================================

function WebsiteSessionGuard({ children }) {
  const context = useUser();

  // Check UserProvider
  if (!context) {
    console.error("UserProvider is missing in App.jsx.");

    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        Unable to initialize user session.
      </div>
    );
  }

  const {
    userData,
    isLoggedIn,
    isAuthenticated,
    loading,
  } = context;

  const regno =
    userData?.regno ??
    userData?.Regno ??
    sessionStorage.getItem("Regno");

  const validRegno =
    regno != null &&
    String(regno).trim() !== "" &&
    !["null", "undefined", "0"].includes(
      String(regno).trim().toLowerCase()
    );

  // Wait for dashboard data
  if (loading) {
    return (
      <div
        className="sz-login-screen"
        aria-hidden="true"
      />
    );
  }

  // Check session
  const hasValidSession =
    Boolean(isLoggedIn ?? isAuthenticated) &&
    validRegno;

  if (!hasValidSession) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ==========================================
// USER ROUTES
// ==========================================

export default function UserRoutes() {
  return (
    <WebsiteSessionGuard>
      <Layout>
        <Routes>

          {/* Default Route */}

          <Route
            path="/"
            element={<Navigate to="/home" replace />}
          />

          {/* Main Pages */}

          <Route
            path="/home"
            element={<HomePage />}
          />

          <Route
            path="/casino"
            element={<CasinoPage />}
          />

          <Route
            path="/live"
            element={<LiveScoresPage />}
          />

          <Route
            path="/sports"
            element={<AllSportsPage />}
          />

          {/* Dedicated Sport Hubs */}

          <Route
            path="/football"
            element={
              <SportHubPage defaultSport="football" />
            }
          />

          <Route
            path="/cricket"
            element={
              <SportHubPage defaultSport="cricket" />
            }
          />

          <Route
            path="/tennis"
            element={
              <SportHubPage defaultSport="tennis" />
            }
          />

          <Route
            path="/basketball"
            element={
              <SportHubPage defaultSport="basketball" />
            }
          />

          <Route
            path="/sport/:sportSlug"
            element={<SportHubPage />}
          />

          {/* Color Game */}

          <Route
            path="/game"
            element={
              <ColorProvider>
                <Game />
              </ColorProvider>
            }
          />

          {/* Schedule, Results & Match Details */}

          <Route
            path="/fixtures"
            element={<FixturesPage mode="fixtures" />}
          />

          <Route
            path="/results"
            element={<FixturesPage mode="results" />}
          />

          <Route
            path="/match/:id"
            element={<MatchDetailsPage />}
          />

          <Route
            path="/game-details/:sportId/:id"
            element={<MatchDetailsPage />}
          />

          {/* Teams */}

          <Route
            path="/teams"
            element={<TeamsDirectoryPage />}
          />

          <Route
            path="/team/:id"
            element={<TeamDetailPage />}
          />

          {/* Players */}

          <Route
            path="/players"
            element={<PlayersDirectoryPage />}
          />

          <Route
            path="/player/:id"
            element={<PlayerDetailPage />}
          />

          {/* Leagues */}

          <Route
            path="/leagues"
            element={<LeaguesDirectoryPage />}
          />

          <Route
            path="/league/:id"
            element={<LeagueDetailPage />}
          />

          {/* Rankings */}

          <Route
            path="/rankings"
            element={<RankingsPage />}
          />

          <Route
            path="/search"
            element={<Navigate to="/home" replace />}
          />

          {/* Entity Profiles */}

          <Route
            path="/venue/:id"
            element={<VenueDetailPage />}
          />

          <Route
            path="/referee/:id"
            element={<RefereeDetailPage />}
          />

          <Route
            path="/manager/:id"
            element={<ManagerDetailPage />}
          />

          <Route
            path="/race/:id"
            element={<RaceDetailPage />}
          />

          {/* Prediction Arena & Gaming */}

          <Route
            path="/arena"
            element={<PredictionArenaPage />}
          />

          <Route
            path="/wallet"
            element={<VirtualCoinsPage />}
          />

          <Route
            path="/leaderboard"
            element={<LeaderboardPage />}
          />

          <Route
            path="/history"
            element={<PredictionHistoryPage />}
          />

          {/* Account Statement */}

          <Route
            path="/account-statement"
            element={<AccountStatementPage />}
          />

          {/* Current Bet */}

          <Route
            path="/current-bet"
            element={<CurrentBetPage />}
          />

          {/* Casino Results */}

          <Route
            path="/casino-results"
            element={<CasinoResultsPage />}
          />

          {/* Button Values */}

          <Route
            path="/set-button-values"
            element={<SetButtonValuesPage />}
          />

          {/* Fund Transfer */}

          <Route
            path="/fund-transfer"
            element={<UserFundTransferPage />}
          />

          {/* Transfer History */}

          <Route
            path="/transfer-history"
            element={<UserTransferHistoryPage />}
          />

          {/* Change Password */}

          <Route
            path="/change-password"
            element={<UserChangePasswordPage />}
          />

          {/* Unknown Route */}

          <Route
            path="*"
            element={<Navigate to="/home" replace />}
          />

        </Routes>
      </Layout>
    </WebsiteSessionGuard>
  );
}