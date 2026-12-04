import { createContext, useState, useEffect, useContext, useCallback, useRef } from "react";
import apiClient from "../api/apiClient";

const UserContext = createContext();
const normalizeRegno = (value) => {
  const regno = String(value ?? "").trim();
  return regno && !["0", "null", "undefined"].includes(regno.toLowerCase()) ? regno : null;
};
const readRegno = () => normalizeRegno(sessionStorage.getItem("Regno"));

export const UserProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [stakeData, setStakeData] = useState(null);
  const [payoutData, setPayoutData] = useState(null);
  const [loading, setLoading] = useState(Boolean(readRegno()));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(readRegno()));
  const [error, setError] = useState(null);
  const requestRef = useRef(null);
  

  const fetchData = useCallback(async (force = false) => {
    const regno = readRegno();
    if (!regno) { setLoading(false); setIsAuthenticated(false); return null; }
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setIsRefreshing(force);
    setLoading(!force);
    setError(null);
    try {
      const response = await apiClient.get(`/Dashboard/Dashboard/${encodeURIComponent(regno)}`, {
        signal: controller.signal,
        withCredentials: false,
        headers: { Accept: "*/*", "Content-Type": undefined },
      });
      const apiData = response.data?.response;
      if (String(response.data?.result).toLowerCase() !== "true" || !apiData || typeof apiData !== "object" || Array.isArray(apiData)) {
        throw new Error(response.data?.message || "Unable to load dashboard data.");
      }
      const returnedRegno = apiData.regno ?? apiData.Regno ?? apiData.regNo ?? apiData.RegNo;
      if (returnedRegno != null && String(returnedRegno) !== regno) throw new Error("Dashboard registration number mismatch.");
      if (controller.signal.aborted || readRegno() !== regno) return null;
      const newUserData = {
        ...apiData,
        regno,
        Regno: regno,
        name: apiData.fname,
        fname: apiData.fname,
          me: apiData.loginid,
          loginid: apiData.loginid,
          MobileNo: apiData.mobile,
          email: apiData.emailID,
          kid: apiData.kid,
          Depositfund: apiData.TopupWallet || 0,
          Invest: apiData.InvestAmount || 0,
          WorkingWallet: apiData.WorkingWallet || 0,
          TotalIncome: apiData.TotalIncome || 0,
          withdrawal: apiData.withdrawal || 0,
          TeamCount: apiData.TeamCount || 0,
          ActiveTeam: apiData.ActiveTeam || 0,
          InactiveTeam: apiData.InactiveTeam || 0,
          DirectIncome: apiData.DirectIncome || 0,
          LevelIncome: apiData.LevelIncome || 0,
          miningRoi: apiData.miningRoi || 0,
          Reward: apiData.Reward || 0,
          AIBOTIncome: apiData.AIBOTIncome || 0,
          CompoundingIncome: apiData.CompoundingIncome || 0,
          SocialBonus: apiData.SocialBonus || 0,
          SelfTrade: apiData.SelfTrade || 0,
          Salary: apiData.Salary || 0,
          SponsorIncome: apiData.SponsorIncome || 0,
          inDirectIncome: apiData.inDirectIncome || 0,
          CompoundingFund: apiData.CompoundingFund || 0,
          Ranks: apiData.Ranks,
          firstTopupDate: apiData.firstTopupDate,
          capping: apiData.capping || 0,
          IdStatus: apiData.IdStatus,
          todayBusiness: apiData.todayBusiness || 0,
          status: apiData.status || 0,
          BonusBusiness: apiData.BonusBusiness || 0,
          Criteria: apiData.Criteria || 0,
          BonusStatus: apiData.BonusStatus,
          TourEndDate: apiData.TourEndDate,
          loginAttempt: apiData.loginAttempt || 0,
          OpenLevel: apiData.OpenLevel || 0,
          directId: apiData.directid || 0,
          regDate: apiData.regDate,
          totalbusiness: apiData.totalbusiness || 0,
          Green: apiData.Green,
          address: apiData.address,
          LockedPeriod: apiData.LockedPeriod || 0,
          introregno: apiData.introregno,
          topupdate: apiData.topupdate,
          AIBOTIncome_Today: apiData.AIBOTIncome_Today || 0,
          CompoundingIncome_Today: apiData.CompoundingIncome_Today || 0,
          LevelIncome_Today: apiData.LevelIncome_Today || 0,
          SocialBonus_Today: apiData.SocialBonus_Today || 0,
          SelfTrade_Today: apiData.SelfTrade_Today || 0,
          TodayIncome: apiData.TodayIncome || 0,
          introid: apiData.introid,
          strongLeg: apiData.strongLeg || 0,
          weakerLeg: apiData.weakerLeg || 0,
          leftCarry: apiData.leftCarry || 0,
          rightCarry: apiData.rightCarry || 0,
          LeftPerMonth: apiData.LeftPerMonth || 0,
          RightPerMonth: apiData.RightPerMonth || 0,
          LeftBusiness: apiData.LeftBusiness || 0,
          RightBusiness: apiData.RightBusiness || 0,
          IBIncome: apiData.IBIncome || 0,
          RoyaltyIncome: apiData.RoyaltyIncome || 0,
          GlobalRoyaltyIncome: apiData.GlobalRoyaltyIncome || 0,
          TradingPassiveIncome: apiData.TradingPassiveIncome || 0,
          CoinRate: apiData.CoinRate || 0,
          TotalAmountBuyToken: apiData.TotalAmountBuyToken || 0,
          TotalTokenInWallet: apiData.TotalTokenInWallet || 0,
          TokenStakeBonus: apiData.TokenStakeBonus,
          tokenBonusOnUpgrade: apiData.tokenBonusOnUpgrade,
          walletid: apiData.walletid,
          TotalEarnTokenInWallet: apiData.TotalEarnTokenInWallet || 0,
          NameAppearOncheque: apiData.NameAppearOncheque,
          TokenAddress: apiData.tokenAddress || 0,
          TradingLevelIncome: apiData.TradingLevelIncome || 0,
          StakeIncome: apiData.StakeIncome,
          StakedAmt: apiData.StakedAmt
      };
      setUserData(newUserData);
      setIsAuthenticated(true);
      return newUserData;
    } catch (err) {
      if (controller.signal.aborted || readRegno() !== regno) return null;
      setError(err.response?.data?.message || err.message);
      if (err.response?.status === 401 || err.response?.status === 403) {
        setIsAuthenticated(false);
        setUserData(null);
      }
      return null;
    } finally {
      if (requestRef.current === controller) {
        setLoading(false);
        setIsRefreshing(false);
        requestRef.current = null;
      }
    }
  }, []);

  const loginUser = useCallback((data) => {
    const regno = String(data?.regno ?? data?.Regno ?? data?.regNo ?? data?.RegNo ?? "").trim();
    if (!regno || ["0", "null", "undefined"].includes(regno.toLowerCase())) return { success: false, message: "Registration number not found." };
    try {
      sessionStorage.setItem("Regno", regno);
    } catch {
      return { success: false, message: "Unable to save session." };
    }
    setUserData(null);
    setStakeData(null);
    setPayoutData(null);
    setIsAuthenticated(true);
    fetchData();
    return { success: true };
  }, [fetchData]);

  const logoutUser = useCallback(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    ["Regno", "regno", "user", "userData", "loginId", "isLoggedIn", "token", "NameAppearOnCheque"].forEach(key => sessionStorage.removeItem(key));
    setUserData(null);
    setStakeData(null);
    setPayoutData(null);
    setIsAuthenticated(false);
    setLoading(false);
    setIsRefreshing(false);
    setError(null);
  }, []);

  useEffect(() => {
    ["regno", "user", "userData", "loginId", "isLoggedIn", "token", "NameAppearOnCheque"].forEach(key => sessionStorage.removeItem(key));
    fetchData();
    return () => requestRef.current?.abort();
  }, [fetchData]);

  const refreshData = useCallback(() => fetchData(true), [fetchData]);

  return (
    <UserContext.Provider value={{
      userData,
      // Compatibility alias for existing components; no separate user state.
      user: userData,
      stakeData, payoutData, setStakeData, setPayoutData,
      loading, isRefreshing, error,
      isAuthenticated, isLoggedIn: isAuthenticated,
      loginUser, logoutUser, fetchData,
      refreshData, refreshUserData: refreshData,
      forceRefresh: refreshData, updateUserData: refreshData,
    }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
export default UserContext;