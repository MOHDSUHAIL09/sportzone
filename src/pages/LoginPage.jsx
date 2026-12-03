import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiKey, FiLogIn, FiUser } from "react-icons/fi";

import { useUser } from "../context/UserContext";
import apiClient from "../api/apiClient";

export default function LoginPage() {
  const {
    user,
    loginUser,
    isLoggedIn,
  } = useUser();

  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // ================= REDIRECT =================

  useEffect(() => {
    if (isLoggedIn && user?.regno && !submitting) {
      navigate("/home", { replace: true });
    }
  }, [isLoggedIn, user, submitting, navigate]);

  // ================= LOGIN =================

  async function handleStandardLogin(e) {
    e.preventDefault();

    if (submitting) return;

    setNotice("");

    const trimmedUser = username.trim();

    if (!trimmedUser || !password) {
      setNotice(
        "Please enter your username and password."
      );
      return;
    }

    setSubmitting(true);

    try {
      // Existing Color API
      const response = await apiClient.post(
        "/Auth/Login",
        {
          loginId: trimmedUser,
          password,
          deviceId: "web-browser",
        }
      );

      const data = response.data;

      const loginSuccessful =
        data?.result === true ||
        String(data?.result).toLowerCase() === "true";

      if (!loginSuccessful || !data?.response) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message ||
              "Invalid username or password."
        );
      }

      // Actual login API response
      const apiUser = data.response;

      // ================= GET REGNO =================

      const regno =
        apiUser.regno ??
        apiUser.regNo ??
        apiUser.Regno ??
        apiUser.RegNo ??
        data.regno ??
        data.regNo ??
        data.Regno ??
        data.RegNo;

      if (
        regno == null ||
        String(regno).trim() === "" ||
        ["null", "undefined", "0"].includes(
          String(regno).trim().toLowerCase()
        )
      ) {
        console.warn(
          "Login response fields:",
          Object.keys(apiUser)
        );

        throw new Error(
          "Registration number not found in API response."
        );
      }

      const registrationNumber = String(regno).trim();

      const loginId =
        apiUser.loginId ||
        apiUser.loginid ||
        trimmedUser;

      const name =
        apiUser.NameAppearOnCheque ||
        apiUser.nameAppearOnCheque ||
        apiUser.fname ||
        apiUser.name ||
        "";

      // ================= TOKEN =================

      const token =
        apiUser.token ||
        apiUser.Token ||
        apiUser.accessToken ||
        data.token ||
        data.Token ||
        data.accessToken ||
        null;

      // ================= SESSION USER =================

      const sessionUser = {
        regno: registrationNumber,
        Regno: registrationNumber,
        regNo: registrationNumber,
        RegNo: registrationNumber,
        loginId,
        name,
      };

      // ================= UPDATE USER CONTEXT =================

      const result = await loginUser(
        sessionUser,
        token
      );

      if (!result?.success) {
        throw new Error(
          result?.message ||
          "Unable to create user session."
        );
      }

      // ================= STORE REGNO =================

      sessionStorage.setItem(
        "regno",
        registrationNumber
      );

      sessionStorage.setItem(
        "Regno",
        registrationNumber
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

      sessionStorage.setItem(
        "user",
        JSON.stringify(sessionUser)
      );

      console.log(
        "Registration number saved:",
        Boolean(sessionStorage.getItem("regno"))
      );

      console.log("Login successful");

      // ================= REDIRECT =================

      navigate("/home", {
        replace: true,
      });

    } catch (error) {
      const message =
        error.response?.data?.message;

      setNotice(
        Array.isArray(message)
          ? message.join(", ")
          : message ||
            error.message ||
            "Login failed. Please try again."
      );

      console.error(
        "Login Error:",
        error.message
      );

    } finally {
      setSubmitting(false);
    }
  }

  // ================= LOGIN UI =================

  return (
    <main className="sz-login-screen">
      <div className="sz-login-wrap">

        {/* Logo */}
        <div className="sz-login-logo-box">
          <img
            src="/assets/aistudio/image_9f2c9e43.png"
            alt="SPORTZONE"
            className="sz-login-logo"
          />
        </div>

        {/* Login Card */}
        <section
          className="sz-login-card"
          aria-label="Login"
        >
          <h1 className="sz-login-heading">
            <span>Login</span>

            <FiUser
              size={18}
              strokeWidth={2.3}
              aria-hidden="true"
            />
          </h1>

          <form
            onSubmit={handleStandardLogin}
            className="sz-login-form"
            noValidate
          >

            {/* Username */}
            <div className="sz-login-field">
              <input
                type="text"
                className="sz-login-input"
                placeholder="Username"
                aria-label="Username"
                autoComplete="username"
                value={username}
                disabled={submitting}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setNotice("");
                }}
              />

              <span
                className="sz-login-input-ico"
                aria-hidden="true"
              >
                <FiUser size={16} />
              </span>
            </div>

            {/* Password */}
            <div className="sz-login-field">
              <input
                type="password"
                className="sz-login-input"
                placeholder="Password"
                aria-label="Password"
                autoComplete="current-password"
                value={password}
                disabled={submitting}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setNotice("");
                }}
              />

              <span
                className="sz-login-input-ico"
                aria-hidden="true"
              >
                <FiKey size={16} />
              </span>
            </div>

            {/* Error Message */}
            {notice && (
              <div
                className="sz-login-notice"
                role="status"
              >
                {notice}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              className="sz-login-btn"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? "Logging in..."
                  : "Login"}
              </span>

              <FiLogIn
                size={16}
                aria-hidden="true"
              />
            </button>

          </form>
        </section>
      </div>
    </main>
  );
}