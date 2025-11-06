import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCustomerById } from "../services/customerService";
import { requestOtp, verifyOtp } from "../services/verificationService";
import { getAccountsByCustomerId } from "../services/accountService";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  // State for form fields
  const [customerId, setCustomerId] = useState("");
  const [password, setPassword] = useState("");
  const [otpInput, setOtpInput] = useState(""); // OTP entered by user
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);
  const [customerData, setCustomerData] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const handleRegisterClick = () => {
    navigate("/CreateNewAccount");
  };

  // Handle Send OTP button click - Validate credentials first
  const handleSendOtp = async () => {
    setError(null);
    setSuccessMessage(null);

    // Validate customerId and password are filled
    if (!customerId.trim()) {
      setError("Please enter your Customer ID.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your Password.");
      return;
    }

    setSendingOtp(true);

    try {
      // Step 1: Fetch customer details to validate credentials
      const customer = await getCustomerById(customerId);

      // Step 2: Validate password
      if (customer.password !== password) {
        setError("Invalid Customer ID or Password.");
        setSendingOtp(false);
        return;
      }

      // Step 3: Store customer data for later use
      setCustomerData(customer);

      // Step 4: Send OTP to customer's email
      const otpRequest = {
        customerId: customerId,
      };

      const response = await requestOtp(otpRequest);
      setSuccessMessage(
        response.message || `OTP sent successfully to ${customer.email}`
      );
      setOtpSent(true);
      setOtpInput("");
    } catch (err) {
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    setError(null);
    setSuccessMessage(null);

    if (!otpInput.trim()) {
      setError("Please enter the OTP.");
      return;
    }

    setVerifyingOtp(true);

    try {
      const verifyRequest = {
        customerId: customerId,
        token: otpInput,
      };

      const response = await verifyOtp(verifyRequest);
      setSuccessMessage(response.message || "OTP verified successfully! You can now login.");
      setOtpVerified(true);
    } catch (err) {
      setError(err.message || "Invalid OTP. Please try again.");
      setOtpInput("");
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Handle login form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    // Check if OTP is verified
    if (!otpVerified) {
      setError("Please verify OTP before logging in.");
      return;
    }

    // Prevent multiple submissions
    if (submitted || loading) {
      return;
    }

    setLoading(true);
    setSubmitted(true);

    try {
      console.log("🔐 Login process started for customer:", customerId);

      // Fetch customer accounts
      console.log("📞 Fetching accounts for customer:", customerId);
      const accountsData = await getAccountsByCustomerId(customerId);

      console.log("✅ Accounts fetched successfully:", accountsData);
      console.log("📊 Total accounts:", accountsData.totalAccounts);
      console.log("🏦 Account details:", accountsData.accounts);

      // Clear any existing account data from localStorage first
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('accountId') || key.startsWith('balance') || key.startsWith('accountStatus'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));

      // Store customer data
      localStorage.setItem("customerId", customerData.customerId);
      localStorage.setItem("customerName", customerData.fullName);
      localStorage.setItem("customerEmail", customerData.email);
      localStorage.setItem("customerMobile", customerData.mobile);

      // Store complete accounts array as JSON
      localStorage.setItem("accounts", JSON.stringify(accountsData.accounts));
      localStorage.setItem("totalAccounts", accountsData.totalAccounts.toString());

      console.log("💾 Storing individual account details:");

      // Store individual account details
      if (accountsData.accounts && accountsData.accounts.length > 0) {
        accountsData.accounts.forEach((account, index) => {
          const suffix = index === 0 ? '' : index.toString();
          
          // Store accountId
          localStorage.setItem(`accountId${suffix}`, account.accountId || '');
          console.log(`  📋 accountId${suffix}: ${account.accountId}`);
          
          // Store balance
          localStorage.setItem(`balance${suffix}`, account.balance?.toString() || '0');
          console.log(`  💰 balance${suffix}: ${account.balance}`);
          
          // Store accountStatus
          localStorage.setItem(`accountStatus${suffix}`, account.accountStatus || '');
          console.log(`  📊 accountStatus${suffix}: ${account.accountStatus}`);

          // Optional: Store other useful account details
          localStorage.setItem(`accountType${suffix}`, account.accountType || '');
          localStorage.setItem(`branchName${suffix}`, account.branchName || '');
          localStorage.setItem(`ifscCode${suffix}`, account.ifscCode || '');
          localStorage.setItem(`dailyLimit${suffix}`, account.dailyLimit?.toString() || '0');
          localStorage.setItem(`transactionBlock${suffix}`, account.transactionBlock?.toString() || 'false');
        });
      }

      console.log("💾 Customer and account data stored in localStorage");
      console.log("📦 LocalStorage Summary:");
      console.log("  - Customer ID:", localStorage.getItem("customerId"));
      console.log("  - Customer Name:", localStorage.getItem("customerName"));
      console.log("  - Total Accounts:", localStorage.getItem("totalAccounts"));
      console.log("  - Account IDs:", accountsData.accounts.map(acc => acc.accountId).join(", "));
      console.log("🎉 Login successful! Navigating to dashboard...");

      // Navigate to dashboard
      navigate("/Dashboard");
    } catch (err) {
      console.error("❌ Login failed:", err.message);
      setError(err.message || "Failed to fetch account details. Please try again.");
      setLoading(false);
      setSubmitted(false);
    }
  };

  return (
    <div className="au-bg">
      <div className="au-card">
        <div className="au-tabs">
          <span className="au-active">Login</span>
          <span
            onClick={handleRegisterClick}
            style={{ cursor: "pointer", color: "#692483" }}
          >
            Create New Account
          </span>
        </div>
        <form className="au-login-form" onSubmit={handleSubmit}>
          <label>Customer ID</label>
          <input
            type="text"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            placeholder="Enter Customer ID"
            required
            disabled={otpSent}
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter Password"
            required
            disabled={otpSent}
          />
          <label>Enter OTP</label>
          <div className="au-captcha-row">
            <input
              type="text"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter OTP"
              required
              autoComplete="off"
              disabled={!otpSent || otpVerified}
              maxLength={6}
            />
            {!otpSent ? (
              <button
                className="au-captcha-refresh"
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                aria-label="Send OTP"
                style={{
                  width: "auto",
                  padding: "0 12px",
                  fontSize: "13px",
                  whiteSpace: "nowrap",
                }}
              >
                {sendingOtp ? "Sending..." : "Send OTP"}
              </button>
            ) : !otpVerified ? (
              <button
                className="au-captcha-refresh"
                type="button"
                onClick={handleVerifyOtp}
                disabled={verifyingOtp}
                aria-label="Verify OTP"
                style={{
                  width: "auto",
                  padding: "0 12px",
                  fontSize: "13px",
                  whiteSpace: "nowrap",
                }}
              >
                {verifyingOtp ? "Verifying..." : "Verify OTP"}
              </button>
            ) : (
              <span
                style={{
                  color: "green",
                  fontWeight: "600",
                  fontSize: "13px",
                  padding: "0 12px",
                }}
              >
                ✓ Verified
              </span>
            )}
          </div>
          {successMessage && (
            <div
              style={{
                color: "green",
                marginBottom: "1rem",
                fontWeight: "600",
                fontSize: "14px",
              }}
            >
              {successMessage}
            </div>
          )}
          {error && (
            <div
              style={{
                color: "red",
                marginBottom: "1rem",
                fontWeight: "600",
              }}
            >
              {error}
            </div>
          )}
          <button
            className={`au-btn ${otpVerified && !loading && !submitted ? 'au-btn-enabled' : ''} ${submitted ? 'au-btn-submitted' : ''}`}
            type="submit"
            disabled={loading || !otpVerified || submitted}
          >
            {loading ? "Logging in..." : submitted ? "Logged In" : "Login"}
          </button>
          <div className="au-links">
            <a href="/retrieve-username">Forgot Username</a>
            <a href="/forgot-password">Forgot/Unlock Password</a>
          </div>
        </form>
        <div className="au-important">
          <strong>Important</strong>
          <p>
            Existing DFCL NetBanking customer: Enter your Customer ID and
            Password, then verify OTP sent to your registered email. You will be
            redirected to the Dashboard after successful login.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
