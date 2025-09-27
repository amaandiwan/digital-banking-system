import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ForgotPassword.css";

function ForgotPassword() {
  const navigate = useNavigate();

  // UI state steps: 1-customerId, 2-OTP verification, 3-password reset, 4-success
  const [step, setStep] = useState(1);

  const [customerId, setCustomerId] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [reEnterPassword, setReEnterPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLoginClick = () => {
    navigate("/");
  };

  // Validate customerId numeric 9-digit only
  const isCustomerIdValid = /^\d{9}$/.test(customerId);

  // Validate OTP 6 digits
  const isOtpValid = /^\d{6}$/.test(otp);

  // Password validations (at least 8 characters, alphanumeric + special)
  const isPasswordValidLength = newPassword.length >= 8;
  const isPasswordPattern = /^[a-zA-Z0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]*$/.test(newPassword);

  const isPasswordReentryMatch = newPassword === reEnterPassword;

  const isPasswordValid =
    isPasswordValidLength && isPasswordPattern && isPasswordReentryMatch;

  // Request OTP
  const requestOtp = async () => {
    if (!isCustomerIdValid) {
      setError("Customer ID must be exactly 9 digits");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await fetch(
        `/api/identity/request-otp?customerId=${customerId}`,
        { method: "GET", headers: { Accept: "application/json" } }
      );
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Failed to send OTP");
        setLoading(false);
        return;
      }
      setStep(2);
    } catch (e) {
      setError("Network error. Please try again.");
      setLoading(false);
      setStep(2);//remove
    }
    setLoading(false);
  };

  // Verify OTP
  const verifyOtp = async () => {
    if (!isOtpValid) {
      setError("OTP must be 6 digits");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await fetch(
        `/api/identity/verify-otp?customerId=${customerId}&otp=${otp}`,
        { method: "GET", headers: { Accept: "application/json" } }
      );
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "OTP verification failed");
        setLoading(false);
        return;
      }
      setStep(3);
    } catch (e) {
      setError("Network error. Please try again.");
      setLoading(false);
      setStep(3);//remove
    }
    setLoading(false);
  };

  // Submit new password
  const submitNewPassword = async () => {
    if (!isPasswordValid) {
      setError(
        "Password must be at least 8 characters, can include alphanumeric and special characters, and passwords must match."
      );
      return;
    }
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/identity/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customerId,
          newPassword: newPassword,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Password update failed");
        setLoading(false);
        return;
      }
      setStep(4);
      setLoading(false);
    } catch (e) {
      setError("Network error. Please try again.");
      setLoading(false);
      setStep(4);//remove
    }
  };

  return (
    <div className="au-bg">
      <div className="au-card">
        <div className="au-tabs">
          <span
            onClick={handleLoginClick}
            style={{ cursor: "pointer", color: "#692483" }}
          >
            Login
          </span>
          <span className="au-active">Reset Password</span>
        </div>
        <form
          className="au-forgot-form"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          <div className="au-steps">
            <span className={`au-step ${step === 1 ? "au-step-active" : ""}`}>
              1
            </span>
            <span className={`au-step ${step === 2 ? "au-step-active" : ""}`}>
              2
            </span>
            <span className={`au-step ${step === 3 ? "au-step-active" : ""}`}>
              3
            </span>
            <span className={`au-step ${step === 4 ? "au-step-active" : ""}`}>
              4
            </span>
          </div>

          {/* Step 1: CustomerId Input */}
          {step === 1 && (
            <>
              <label>Customer ID</label>
              <input
                type="text"
                value={customerId}
                onChange={(e) => {
                  if (/^\d{0,9}$/.test(e.target.value))
                    setCustomerId(e.target.value);
                }}
                placeholder="Enter 9 digit Customer ID"
                required
              />
              <button
                type="button"
                className="au-btn"
                onClick={requestOtp}
                disabled={loading}
              >
                {loading ? "Sending OTP..." : "Next"}
              </button>
            </>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && (
            <>
              <label>Enter 6 Digit OTP</label>
              <p style={{ color: "#692483", marginBottom: "0.8rem" }}>
                OTP sent to your email
              </p>
              <input
                type="text"
                value={otp}
                onChange={(e) => {
                  if (/^\d{0,6}$/.test(e.target.value)) setOtp(e.target.value);
                }}
                placeholder="Enter OTP"
                required
              />
              <button
                type="button"
                className="au-btn"
                onClick={verifyOtp}
                disabled={loading}
              >
                {loading ? "Verifying OTP..." : "Verify OTP"}
              </button>
            </>
          )}

          {/* Step 3: Enter New Password */}
          {step === 3 && (
            <>
              <label>Enter New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                required
              />
              <label>Re-enter New Password</label>
              <input
                type="password"
                value={reEnterPassword}
                onChange={(e) => setReEnterPassword(e.target.value)}
                placeholder="Re-enter Password"
                required
              />

              <div className="password-checklist">
                <ul>
                  <li
                    style={{
                      color: isPasswordValidLength ? "green" : "red",
                    }}
                  >
                    At least 8 characters
                  </li>
                  <li
                    style={{
                      color: isPasswordPattern ? "green" : "red",
                    }}
                  >
                    Alphanumeric and special characters allowed
                  </li>
                  <li
                    style={{
                      color: isPasswordReentryMatch ? "green" : "red",
                    }}
                  >
                    Passwords match
                  </li>
                </ul>
              </div>
              <button
                type="button"
                className="au-btn"
                onClick={submitNewPassword}
                disabled={loading}
              >
                {loading ? "Updating Password..." : "Submit"}
              </button>
            </>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <>
              <h2>Password updated successfully!</h2>
              <button className="au-btn" onClick={() => navigate("/")}>
                Go to Login
              </button>
            </>
          )}

          {error && (
            <div style={{ color: "red", marginTop: "0.6rem", fontWeight: 600 }}>
              {error}
            </div>
          )}
        </form>

        <div className="au-back">
          <span
            className="au-link"
            onClick={handleLoginClick}
            style={{ cursor: "pointer" }}
          >
            BACK
          </span>
        </div>
        <div className="au-important">
          <strong>Important</strong>
          <p>
            Existing DFCL NetBanking customer: kindly{" "}
            <span
              className="au-link"
              onClick={handleLoginClick}
              style={{ cursor: "pointer" }}
            >
              Login
            </span>{" "}
            using your Username and Password. You will be then requested to
            generate a new password.
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;