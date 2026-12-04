import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { useUser } from "../context/UserContext";
import apiClient from "../api/apiClient";
import logimimg from "../assets/images/sportzone-login-banner.webp";

export default function LoginPage() {
  const { user, loginUser, isLoggedIn } = useUser();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState("");
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 900);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 899px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (isLoggedIn && user?.regno && !submitting) navigate("/home", { replace: true });
  }, [isLoggedIn, user, submitting, navigate]);

  const canSubmit = /^[A-Za-z0-9]{1,50}$/.test(username) && password.length > 0 && password.length <= 128;

  async function handleStandardLogin(e) {
    e.preventDefault();
    if (submitting) return;
    setNotice("");
    const trimmedUser = username.trim();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const response = await apiClient.post("/Auth/Login", {
        loginId: trimmedUser, password, deviceId: "web-browser",
      });
      const data = response.data;
      const loginSuccessful = data?.result === true || String(data?.result).toLowerCase() === "true";
      if (!loginSuccessful || !data?.response) {
        throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "Invalid username or password.");
      }
      const regno = data.response.regno ?? data.response.regNo ?? data.response.Regno ?? data.response.RegNo ?? data.regno ?? data.regNo ?? data.Regno ?? data.RegNo;
      if (regno == null || String(regno).trim() === "" || ["null", "undefined", "0"].includes(String(regno).trim().toLowerCase())) {
        throw new Error("Registration number not found in API response.");
      }
      const registrationNumber = String(regno).trim();
      const name = data.response.fname || data.response.name || "";
      const token = data.response.token || data.response.Token || data.response.accessToken || data.token || data.Token || data.accessToken || null;
      const result = await loginUser({ regno: registrationNumber, Regno: registrationNumber, regNo: registrationNumber, RegNo: registrationNumber, name }, token);
      if (!result?.success) throw new Error(result?.message || "Unable to create user session.");
      navigate("/home", { replace: true });
    } catch (error) {
      const message = error.response?.data?.message;
      setNotice(Array.isArray(message) ? message.join(", ") : message || error.message || "Login failed. Please try again.");
    } finally { setSubmitting(false); }
  }

  const fieldStyle = (name) => ({
    display: "flex", alignItems: "center", gap: 12, minWidth: 0,
    border: `1px solid ${focused === name ? "#0878e8" : "#9299ac"}`,
    boxShadow: focused === name ? "0 0 0 3px #0878e818" : "none",
    borderRadius: 14, padding: "0 22px", minHeight: 54,
    background: "#fff", color: "#18314f", boxSizing: "border-box",
  });
  const inputStyle = { flex: 1, minWidth: 0, width: "100%", border: 0, outline: 0, background: "transparent", color: "#142c4c", fontSize: 16, padding: "14px 0", margin: 0, boxShadow: "none", boxSizing: "border-box" };

  return (
    <main style={{ width: "100%", minHeight: "100dvh", display: "grid", gridTemplateColumns: mobile ? "minmax(0,1fr)" : "minmax(0,58fr) minmax(0,42fr)", gridTemplateRows: mobile ? "auto 1fr" : "1fr", background: "#031c3c", fontFamily: "Arial, sans-serif", boxSizing: "border-box", overflow: "hidden", position: "relative" }}>
      <aside style={{ minWidth: 0, position: "relative", overflow: "hidden", minHeight: mobile ? 0 : "100dvh" }}>
        <img src={logimimg} alt="Sports stadium and athletes" style={{ display: "block", width: "100%", height: mobile ? "auto" : "100%", position: mobile ? "relative" : "absolute", inset: 0, objectFit: "cover", objectPosition: "center bottom", margin: 0 }} />
      </aside>
      <div style={{ minWidth: 0, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", padding: mobile ? "24px 16px 36px" : "40px clamp(20px,3vw,54px)", background: "#ffffff", boxSizing: "border-box" }}>
        {!mobile && <svg aria-hidden="true" viewBox="0 0 160 900" preserveAspectRatio="none" style={{ position: "absolute", top: 0, right: "calc(100% - 3px)", width: "clamp(70px,9vw,160px)", height: "100%", pointerEvents: "none" }}>
          <path d="M160 0 C-10 155 105 350 65 560 C35 720 -30 820 95 900 H160 Z" fill="#075bea" />
          <path d="M160 0 C15 155 125 350 85 560 C55 720 -5 820 115 900 H160 Z" fill="#28b8f3" />
          <path d="M160 0 C40 155 145 350 105 560 C75 720 20 820 135 900 H160 Z" fill="#ffffff" />
        </svg>}
        {mobile && <svg aria-hidden="true" viewBox="0 0 400 36" preserveAspectRatio="none" style={{ position: "absolute", bottom: "calc(100% - 3px)", left: 0, width: "100%", height: 30, pointerEvents: "none" }}><path d="M0 24 Q100 -12 200 15 T400 10 V36 H0Z" fill="#075bea"/><path d="M0 30 Q100 -4 200 22 T400 17 V36 H0Z" fill="#28b8f3"/><path d="M0 35 Q100 4 200 29 T400 24 V36 H0Z" fill="#ffffff"/></svg>}
        <section aria-label="Login" style={{ position: "relative", width: "100%", maxWidth: 720, padding: mobile ? "28px 20px" : "clamp(28px, 3vw, 48px)", background: "#fff", border: "1px solid #e7edf5", borderRadius: mobile ? 18 : 26, boxShadow: "0 18px 55px rgba(15, 55, 105, 0.13), 0 4px 14px rgba(15, 55, 105, 0.06)", color: "#263444", boxSizing: "border-box" }}>
          <h1 style={{ fontSize: mobile ? 24 : 28, fontWeight: 750, margin: "0 0 5px", color: "#263444", lineHeight: 1.2 }}>LOGIN ACCOUNT</h1>
          <p style={{ color: "#777", fontSize: 17, fontWeight: 600, margin: "0 0 22px" }}>Login to your account</p>
          <form onSubmit={handleStandardLogin} noValidate style={{ display: "grid", gap: 14, margin: 0 }}>
            <div style={fieldStyle("username")}>
              <input style={inputStyle} type="text" placeholder="Login ID*" aria-label="Login ID" autoComplete="username" maxLength={50} pattern="[A-Za-z0-9]+" spellCheck={false} autoCapitalize="none" value={username} disabled={submitting} onFocus={() => setFocused("username")} onBlur={() => setFocused("")} onChange={e => { setUsername(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 50)); setNotice(""); }} />
            </div>
            <div style={fieldStyle("password")}>
              <input style={inputStyle} type={showPassword ? "text" : "password"} placeholder="Password*" aria-label="Password" autoComplete="current-password" maxLength={128} spellCheck={false} autoCapitalize="none" value={password} disabled={submitting} onFocus={() => setFocused("password")} onBlur={() => setFocused("")} onChange={e => { setPassword(e.target.value); setNotice(""); }} />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(v => !v)} style={{ display: "flex", flexShrink: 0, border: 0, background: "transparent", color: "#18314f", fontSize: 24, padding: 4, cursor: "pointer" }}>{showPassword ? <FiEyeOff /> : <FiEye />}</button>
            </div>
            {notice && <div role="alert" style={{ color: "#b42318", fontSize: 14, overflowWrap: "anywhere" }}>{notice}</div>}
            <button type="submit" disabled={submitting || !canSubmit} style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, minHeight: 58, border: 0, borderRadius: 14, background: "#407bd1", color: "#fff", fontSize: 18, fontWeight: 700, cursor: submitting ? "wait" : !canSubmit ? "not-allowed" : "pointer", opacity: submitting ? .65 : 1, marginTop: 6, width: "100%" }}>{submitting ? "Logging in..." : "Login Now"}</button>
          </form>
        </section>
      </div>
    </main>
  );
}