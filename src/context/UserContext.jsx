
import React, {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
} from "react";

import apiClient from "../api/apiClient";

const UserContext = createContext(undefined);

// ================= SESSION HELPERS =================

const getStoredUser = () => {
  try {
    const savedUser = sessionStorage.getItem("user");

    const parsedUser = savedUser
      ? JSON.parse(savedUser)
      : null;

    const regno =
      parsedUser?.regno ??
      parsedUser?.regNo ??
      parsedUser?.Regno ??
      parsedUser?.RegNo ??
      sessionStorage.getItem("Regno") ??
      sessionStorage.getItem("regno");

    const isLoggedIn =
      sessionStorage.getItem("isLoggedIn") === "true";

    if (
      !isLoggedIn ||
      !regno ||
      ["null", "undefined"].includes(String(regno))
    ) {
      return null;
    }

    return {
      regno,
      Regno: regno,
      loginId:
        parsedUser?.loginId ||
        sessionStorage.getItem("loginId") ||
        "",
      name:
        parsedUser?.name ||
        sessionStorage.getItem("NameAppearOnCheque") ||
        "",
    };

  } catch {
    return null;
  }
};

// ================= USER PROVIDER =================

export const UserProvider = ({ children }) => {

  const [user, setUser] = useState(getStoredUser);

  const [userData, setUserData] = useState(null);
  const [stakeData, setStakeData] = useState(null);
  const [payoutData, setPayoutData] = useState(null);

  const [loading, setLoading] = useState(
    () => Boolean(getStoredUser())
  );

  const [error, setError] = useState(null);

  const requestRef = useRef(null);

  const isLoggedIn = Boolean(user?.regno);

  // ================= DASHBOARD FETCH =================

  const fetchData = useCallback(async () => {

    // Always read latest session
    const currentUser = getStoredUser();

    const regno = currentUser?.regno;

    if (!regno) {
      setUser(null);
      setUserData(null);
      setLoading(false);
      return null;
    }

    // Cancel previous request
    requestRef.current?.abort();

    const controller = new AbortController();

    requestRef.current = controller;

    try {
      setLoading(true);
      setError(null);

      const token = sessionStorage.getItem("token");

      const res = await apiClient.get(
        `/Dashboard/Dashboard/${encodeURIComponent(regno)}`,
        {
          signal: controller.signal,
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : {},
        }
      );

      if (String(res.data?.result).toLowerCase() !== "true" || !res.data?.response || typeof res.data.response !== "object" || Array.isArray(res.data.response)) {
        throw new Error(
          res.data?.message ||
          "Unable to load dashboard data."
        );
      }

      const apiData = res.data.response;

      if (String(apiData.regno) !== String(regno)) {
        throw new Error("Dashboard registration number mismatch.");
      }

      // Prevent old requests from updating another user
      if (
        controller.signal.aborted ||
        String(getStoredUser()?.regno) !== String(regno)
      ) {
        return null;
      }

      const newUserData = {
        ...apiData,

        // ================= BASIC DETAILS =================

        regno: apiData.regno ?? regno,
        name: apiData.fname,
        me: apiData.loginid,
        loginid: apiData.loginid,
        MobileNo: apiData.mobile,
        referral: apiData.introid,
        kid: apiData.kid,
        email: apiData.emailID,
        directId: apiData.directid,

        // ================= WALLET DETAILS =================

        Depositfund: apiData.TopupWallet ?? null,
        BotAmount: apiData.BotAmount ?? null,
        totalWallet: apiData.totalWallet ?? null,
        walletid: apiData.walletid,

        LevelIncome: apiData.LevelIncome ?? null,
        MatchingBonus: apiData.MatchingBonus ?? null,
        IBIncome: apiData.IBIncome ?? null,
        Reward: apiData.Reward ?? null,
        RoyaltyIncome: apiData.RoyaltyIncome ?? null,
        Remaining: apiData.Remaining ?? null,
        withdrawal: apiData.withdrawal ?? null,

        TradingPassiveIncome:
          apiData.TradingPassiveIncome ?? null,

        withdrawableBalance:
          apiData.withdrawableBalance ?? null,

        // ================= TEAM DETAILS =================

        strongLeg: apiData.OtherLeg,
        weakerLeg: apiData.PowerLeg,
        leftCarry: apiData.leftCarry,
        rightCarry: apiData.rightCarry,

        LeftPerMonth: apiData.LeftPerMonth,
        RightPerMonth: apiData.RightPerMonth,

        LeftBusiness: apiData.LeftBusiness,
        RightBusiness: apiData.RightBusiness,

        topupdate: apiData.topupdate,

        MiningTeamBusiness:
          apiData.MiningTeamBusiness,

        topupwallet: apiData.TopupWallet,

        // ================= ACCOUNT STATUS =================

        kycstatus: apiData.kycstatus,

        userPayoutOnOff:
          apiData.userPayoutOnOff,

        teamIdPayoutOnOff:
          apiData.teamIdPayoutOnOff,

        payoutOnOffByAdmin:
          apiData.payoutOnOffByAdmin,

        // ================= SMART WALLET =================

        Smart_Wallet: apiData.Smart_Wallet ?? null,
        Working: apiData.WorkingWallet ?? null,
        Invest: apiData.InvestAmount ?? null,
        BotStatus: apiData.BotStatus ?? null,

        Smart_Wallet_debit:
          apiData.Smart_Wallet_debit,

        // ================= BANK DETAILS =================

        accountNo: apiData.accountNo,
        ifsccode: apiData.ifsccode,
        bankName: apiData.bankName,
        upiNumber: apiData.upiNumber,

        NameOnAccount:
          apiData.NameOnAccount ?? null,

        // ================= TEAM COUNT =================

        teamcount: apiData.TeamCount,
        activeteam: apiData.ActiveTeam,
        inactiveteam: apiData.InactiveTeam,
        totalteam: apiData.totalteam,

        // ================= FUND DETAILS =================

        VirtualFund: apiData.VirtualFund,
        RealFund: apiData.RealFund,
        Virtual_Wallet: apiData.Virtual_Wallet ?? null,

        // ================= ADDRESS DETAILS =================

        address: apiData.address,
        oCity: apiData.oCity,
        oState: apiData.oState,
        pinCode: apiData.pinCode,
        oCountry: apiData.oCountry,
      };

      setUserData(newUserData);

      return newUserData;

    } catch (err) {

      if (controller.signal.aborted) {
        return null;
      }

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to fetch user details.";

      setError(
        Array.isArray(message)
          ? message.join(", ")
          : String(message)
      );

      setUserData(null);

      console.error(
        "Dashboard Fetch Error:",
        err.response?.status || err.message
      );

      return null;

    } finally {

      if (requestRef.current === controller) {
        setLoading(false);
        requestRef.current = null;
      }

    }

  }, []);

  // ================= LOGIN USER =================

  const loginUser = useCallback((loginData, token) => {

    const regno =
      loginData?.regno ??
      loginData?.regNo ??
      loginData?.Regno ??
      loginData?.RegNo;

    if (
      regno == null ||
      String(regno).trim() === "" ||
      ["null", "undefined"].includes(String(regno))
    ) {
      return {
        success: false,
        message: "Registration number not found.",
      };
    }

    const loginId =
      loginData?.loginId ||
      loginData?.loginid ||
      "";

    const name =
      loginData?.NameAppearOnCheque ||
      loginData?.nameAppearOnCheque ||
      loginData?.fname ||
      loginData?.name ||
      "";

    const sessionUser = {
      regno,
      Regno: regno,
      loginId,
      name,
    };

    // Clear previous user data
    requestRef.current?.abort();

    setUserData(null);
    setStakeData(null);
    setPayoutData(null);
    setError(null);
    setLoading(true);

    // Remove old cached financial data
    sessionStorage.removeItem("userData");

    // Store basic session details
    sessionStorage.setItem(
      "user",
      JSON.stringify(sessionUser)
    );

    sessionStorage.setItem(
      "Regno",
      String(regno)
    );

    sessionStorage.setItem(
      "regno",
      String(regno)
    );

    sessionStorage.setItem(
      "loginId",
      loginId
    );

    sessionStorage.setItem(
      "NameAppearOnCheque",
      name
    );

    sessionStorage.setItem(
      "isLoggedIn",
      "true"
    );

    // Save actual API token
    if (
      typeof token === "string" &&
      token.trim() &&
      !["null", "undefined"].includes(token)
    ) {
      sessionStorage.setItem("token", token);
    } else {
      sessionStorage.removeItem("token");
    }

    // Remove demo session
    sessionStorage.removeItem("isDemoSession");

    sessionStorage.removeItem(
      "sportzone_demo_session_v1"
    );

    // Update React context immediately
    setUser(sessionUser);

    return {
      success: true,
      user: sessionUser,
    };

  }, []);

  // ================= LOGOUT USER =================

  const logoutUser = useCallback(() => {

    requestRef.current?.abort();
    requestRef.current = null;

    const sessionKeys = [
      "user",
      "token",
      "regno",
      "Regno",
      "loginId",
      "NameAppearOnCheque",
      "isLoggedIn",
      "userData",
      "isDemoSession",
      "sportzone_demo_session_v1",
    ];

    sessionKeys.forEach((key) => {
      sessionStorage.removeItem(key);
    });

    setUser(null);
    setUserData(null);
    setStakeData(null);
    setPayoutData(null);
    setLoading(false);
    setError(null);

  }, []);

  // ================= FORCE REFRESH =================

  const forceRefresh = useCallback(async () => {

    sessionStorage.removeItem("userData");

    return await fetchData();

  }, [fetchData]);

  // ================= UPDATE USER DATA =================

  const updateUserData = useCallback(async () => {

    // Always reload confirmed data from server
    return await fetchData();

  }, [fetchData]);

  // ================= REFRESH USER DATA =================

  const refreshUserData = useCallback(async () => {

    return await fetchData();

  }, [fetchData]);

  // ================= INVEST NOW =================

  const investNow = async (reciveId, investAmount) => {

    if (!userData) {
      return {
        success: false,
        message: "User data not loaded.",
      };
    }

    const amount = Number(investAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return {
        success: false,
        message: "Please enter a valid amount.",
      };
    }

    // Actual investment API endpoint required.
    // Never deduct wallet balance locally.

    return {
      success: false,
      message: "Investment API is not configured.",
    };

  };

  // ================= AUTO FETCH AFTER LOGIN =================

  useEffect(() => {

    // Remove old cached user data
    sessionStorage.removeItem("userData");

    if (user?.regno) {
      fetchData();
    } else {
      setLoading(false);
    }

    return () => {
      requestRef.current?.abort();
    };

  }, [user, fetchData]);

  // ================= CONTEXT PROVIDER =================

  return (
    <UserContext.Provider
      value={{

        // User session
        user,
        userData,
        isLoggedIn,
        isAuthenticated: isLoggedIn,

        // Other data
        stakeData,
        payoutData,
        setStakeData,
        setPayoutData,

        // Authentication
        loginUser,
        logoutUser,

        // Dashboard functions
        fetchData,
        refreshData: fetchData,
        forceRefresh,
        refreshUserData,
        updateUserData,

        // Investment
        investNow,

        // State
        loading,
        error,

      }}
    >
      {children}
    </UserContext.Provider>
  );
};

// ================= CUSTOM HOOK =================

export const useUser = () => {

  const context = useContext(UserContext);

  if (!context) {
    throw new Error(
      "useUser must be used inside UserProvider."
    );
  }
  return context;
};

export default UserContext;
