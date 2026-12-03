import React, { useState } from "react";
import {
  FiCreditCard,
  FiEdit2,
  FiArrowRight,
  FiCheckCircle,
} from "react-icons/fi";

import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";

const emptyBank = {
  accountHolder: "",
  bankName: "",
  accountNumber: "",
  ifsc: "",
};

function BankWithdrawal() {
  const {
    user,
    userData,
    loading,
    refreshData,
    error,
  } = useUser();

  const [draft, setDraft] = useState(emptyBank);
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [notice, setNotice] = useState(null);

  const regno =
    user?.regno ??
    user?.Regno ??
    user?.regNo;

  const isLoggedIn = Boolean(user && regno);

  // Only dedicated bank fields are accepted. Never use walletAddress as a bank account.
  const bank = {
    accountHolder: String(userData?.NameOnAccount ?? ""),
    bankName: String(userData?.bankName ?? ""),
    accountNumber: String(userData?.accountNo ?? ""),
    ifsc: String(userData?.ifsccode ?? ""),
  };

  const hasValue = (value) =>
    value.trim() !== "" &&
    !["null", "undefined", "0"].includes(
      value.trim().toLowerCase()
    );

  const hasBank = Object.values(bank).every(hasValue);

  // ================= HANDLE CHANGE =================

  const handleChange = (e) => {
    const { name } = e.target;
    let value = e.target.value;

    if (name === "accountNumber") {
      value = value.replace(/\D/g, "");
    }

    if (name === "ifsc") {
      value = value.toUpperCase();
    }

    setDraft((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ================= SAVE BANK =================

  const saveBank = async (e) => {
    e.preventDefault();

    if (!isLoggedIn || !userData || loading) return;

    if (
      !draft.accountHolder.trim() ||
      !draft.bankName.trim() ||
      !/^\d{6,18}$/.test(draft.accountNumber) ||
      !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(draft.ifsc)
    ) {
      setNotice({
        ok: false,
        text: "Please enter valid bank details.",
      });
      return;
    }

    // Actual bank save API contract is required here.
    // Do not display success without a server response.

    setNotice({
      ok: false,
      text: "Bank account saving is unavailable: the server bank-details endpoint has not been confirmed.",
    });
  };

  // ================= WITHDRAW =================

  const withdraw = async (e) => {
    e.preventDefault();

    if (!isLoggedIn || !hasBank || loading) return;

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setNotice({
        ok: false,
        text: "Please enter a valid withdrawal amount.",
      });
      return;
    }

    // Actual withdrawal API contract is required here.

    setNotice({
      ok: false,
      text: "Withdrawal is unavailable: the server withdrawal endpoint has not been confirmed.",
    });
  };

  // ================= EDIT BANK =================

  const handleEdit = () => {
    setDraft({
      accountHolder: bank.accountHolder,
      bankName: bank.bankName,
      accountNumber: "",
      ifsc: bank.ifsc,
    });

    setEditing(true);
    setNotice(null);
  };

  const handleCancel = () => {
    setEditing(false);
    setDraft(emptyBank);
    setNotice(null);
  };

  // ================= INPUT FIELD =================

  const field = (name, label, props = {}) => (
    <div className="wd-field">
      <label htmlFor={`wd-${name}`}>
        {label}
      </label>

      <input
        id={`wd-${name}`}
        name={name}
        value={draft[name]}
        onChange={handleChange}
        required
        {...props}
      />
    </div>
  );

  return (
    <section className="ex-acc-wrap wd-panel">

      <style>{`
        .wd-panel {
          background: #f4f7fa;
          color: #172b40;
          margin-bottom: 16px;
        }

        .wd-inner {
          max-width: 1060px;
          padding: 20px;
        }

        .wd-card {
          background: #ffffff;
          border: 1px solid #dce5ed;
          border-radius: 12px;
          padding: 22px;
        }

        .wd-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .wd-field label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 7px;
        }

        .wd-field input {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #d4dfe8;
          border-radius: 8px;
          padding: 12px;
          color: #172b40;
          background: #ffffff;
          min-height: 44px;
          outline: none;
        }

        .wd-field input:focus {
          border-color: #12618c;
        }

        .wd-btn {
          background: #12618c;
          color: #ffffff;
          border: 0;
          border-radius: 8px;
          padding: 12px 20px;
          font-weight: 600;
          cursor: pointer;
          min-height: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .wd-btn:hover:not(:disabled) {
          background: #0d4c70;
        }

        .wd-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .wd-edit {
          background: #ffffff;
          color: #12618c;
          border: 1px solid #c8dbe8;
          border-radius: 7px;
          padding: 8px 12px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .wd-saved {
          display: flex;
          align-items: center;
          gap: 14px;
          background: #f4f8fb;
          border: 1px solid #dce5ed;
          padding: 16px;
          border-radius: 10px;
          margin-bottom: 20px;
        }

        .wd-notice {
          padding: 12px;
          border-radius: 8px;
          background: #edf5fa;
          margin-bottom: 14px;
          font-size: 13px;
        }

        @media(max-width: 600px) {
          .wd-grid {
            grid-template-columns: 1fr;
          }

          .wd-inner {
            padding: 10px;
          }

          .wd-card {
            padding: 14px;
          }

          .wd-saved {
            flex-wrap: wrap;
          }
        }
      `}</style>

      <div className="ex-md-section-bar">
        Withdrawal
      </div>

      <div className="wd-inner">
        <div className="wd-card">

          {notice && (
            <div
              role="status"
              className="wd-notice"
              style={{
                color: notice.ok
                  ? "#166534"
                  : "#991b1b",
              }}
            >
              {notice.text}
            </div>
          )}

          {!isLoggedIn ? (
            <p>
              Please <Link to="/login">login</Link> to continue.
            </p>
          ) : loading && !userData ? (
            <p>Loading bank details...</p>
          ) : error || !userData ? (
            <div>
              <p>
                {error || "Unable to load user details."}
              </p>

              <button
                type="button"
                className="wd-btn"
                onClick={() => refreshData()}
                disabled={loading}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {!hasBank || editing ? (
                <form onSubmit={saveBank}>

                  <h5 style={{ marginBottom: 18 }}>
                    {editing
                      ? "Edit Bank Account"
                      : "Add Bank Account"}
                  </h5>

                  <p role="status" style={{ fontSize: 13, color: "#526579", marginBottom: 16 }}>
                    Bank details cannot be saved until the bank-details API is configured.
                  </p>

                  <fieldset
                    disabled={loading}
                    style={{
                      border: 0,
                      padding: 0,
                      margin: 0,
                    }}
                  >
                    <div className="wd-grid">

                      {field(
                        "accountHolder",
                        "Account Holder Name",
                        {
                          placeholder: "Enter full name",
                          maxLength: 100,
                        }
                      )}

                      {field(
                        "bankName",
                        "Bank Name",
                        {
                          placeholder: "Enter bank name",
                          maxLength: 100,
                        }
                      )}

                      {field(
                        "accountNumber",
                        "Account Number",
                        {
                          placeholder: "Enter account number",
                          inputMode: "numeric",
                          maxLength: 18,
                        }
                      )}

                      {field(
                        "ifsc",
                        "IFSC Code",
                        {
                          placeholder: "Enter IFSC code",
                          maxLength: 11,
                          minLength: 11,
                        }
                      )}

                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: 10,
                        marginTop: 18,
                      }}
                    >
                      <button
                        type="submit"
                        className="wd-btn"
                        disabled={true}
                      >
                        Save Bank Account
                      </button>

                      {editing && (
                        <button
                          type="button"
                          className="wd-edit"
                          onClick={handleCancel}
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                  </fieldset>
                </form>
              ) : (
                <>
                  <div className="wd-saved">

                    <FiCreditCard
                      size={26}
                      color="#12618c"
                    />

                    <div style={{ flex: 1 }}>
                      <strong>{bank.bankName}</strong>

                      <div
                        style={{
                          fontSize: 13,
                          marginTop: 4,
                        }}
                      >
                        {bank.accountHolder}
                        {" · "}
                        •••• {bank.accountNumber.slice(-4)}
                      </div>

                      <small
                        style={{
                          color: "#166534",
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          marginTop: 5,
                        }}
                      >
                        <FiCheckCircle />
                        Saved bank account
                      </small>
                    </div>

                    <button
                      type="button"
                      className="wd-edit"
                      onClick={handleEdit}
                      disabled={loading}
                    >
                      <FiEdit2 /> Edit
                    </button>

                  </div>

                  <p role="status" style={{ fontSize: 13, color: "#526579" }}>
                    Withdrawal API is not configured yet.
                  </p>
                  <form onSubmit={withdraw}>
                    <div
                      className="wd-grid"
                      style={{ alignItems: "end" }}
                    >
                      <div className="wd-field">
                        <label htmlFor="wd-amount">
                          Withdrawal Amount (₹)
                        </label>

                        <input
                          id="wd-amount"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={amount}
                          onChange={(e) =>
                            setAmount(e.target.value)
                          }
                          placeholder="Enter amount"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="wd-btn"
                        disabled={true}
                      >
                        Withdraw <FiArrowRight />
                      </button>
                    </div>
                  </form>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function Withdrawal() {
  const { user } = useUser();

  return (
    <BankWithdrawal
      key={String(
        user?.regno ??
        user?.Regno ??
        user?.regNo ??
        "guest"
      )}
    />
  );
}