import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCustomerById } from "../services/customerService";
import { requestOtp, verifyOtp } from "../services/verificationService";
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
      setSuccessMessage(response.message || "OTP verified successfully!");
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

    setLoading(true);

    try {
      // Store customer data in localStorage
      localStorage.setItem("customerId", customerData.customerId);
      localStorage.setItem("customerName", customerData.fullName);
      localStorage.setItem("customerEmail", customerData.email);
      localStorage.setItem("customerMobile", customerData.mobile);

      console.log("Login successful:", customerData);

      // Navigate to dashboard
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
      setLoading(false);
      // Reset OTP verification on login failure
      setOtpVerified(false);
      setOtpSent(false);
      setOtpInput("");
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
            className="au-btn"
            type="submit"
            disabled={loading || !otpVerified}
          >
            {loading ? "Logging in..." : "Login"}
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
