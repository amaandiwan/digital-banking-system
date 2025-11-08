import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getCustomerById, updateCustomer } from "../services/customerService";
import { requestOtp, verifyOtp } from "../services/verificationService";
import "./ForgotPassword.css";
import Footer from "../components/Footer";

function ForgotPassword() {
  const navigate = useNavigate();

  // UI state steps: 1-customerId/PAN/DOB, 2-OTP verification, 3-password reset, 4-success
  const [step, setStep] = useState(1);

  // Step 1 fields
  const [customerId, setCustomerId] = useState("");
  const [idType, setIdType] = useState("PAN"); // PAN or DOB
  const [pan, setPan] = useState("");
  const [dob, setDob] = useState("");

  // Step 2 fields
  const [otp, setOtp] = useState("");

  // Step 3 fields
  const [newPassword, setNewPassword] = useState("");
  const [reEnterPassword, setReEnterPassword] = useState("");

  // State
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Timer state
  const [timer, setTimer] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Store customer data
  const [customerData, setCustomerData] = useState(null);

  const handleLoginClick = () => {
    navigate("/");
  };

  // Timer countdown effect
  useEffect(() => {
    let interval = null;
    
    if (isTimerActive && timer > 0) {
      interval = setInterval(() => {
        setTimer((prevTimer) => {
          if (prevTimer <= 1) {
            setIsTimerActive(false);
            setOtpSent(false);
            console.log("⏰ OTP timer expired. You can request a new OTP.");
            return 0;
          }
          return prevTimer - 1;
        });
      }, 1000);
    } else if (timer === 0) {
      setIsTimerActive(false);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, timer]);

  // Validate customerId numeric 10-digit only
  const isCustomerIdValid = /^\d{10}$/.test(customerId);

  // Validate OTP 6 digits
  const isOtpValid = /^\d{6}$/.test(otp);

  // Validate PAN
  const validatePAN = (value) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value);

  // Password validations
  const isPasswordValidLength = newPassword.length >= 8;
  const hasUpperCase = /[A-Z]/.test(newPassword);
  const hasLowerCase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
  const isPasswordReentryMatch = newPassword === reEnterPassword && newPassword !== "";

  const isPasswordValid =
    isPasswordValidLength &&
    hasUpperCase &&
    hasLowerCase &&
    hasNumber &&
    hasSpecialChar &&
    isPasswordReentryMatch;

  // Format timer display (MM:SS)
  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle ID Type Change
  const handleIdTypeChange = (e) => {
    setIdType(e.target.value);
    // Clear other input on change
    if (e.target.value === "PAN") setDob("");
    else if (e.target.value === "DOB") setPan("");
  };

  // Request OTP - Step 1
  const requestOtpHandler = async () => {
    if (!isCustomerIdValid) {
      setError("Customer ID must be exactly 10 digits");
      return;
    }

    // Validate PAN or DOB based on selection
    if (idType === "PAN") {
      if (!validatePAN(pan)) {
        setError("PAN must be in format: ABCDE1234F (5 letters, 4 digits, 1 letter)");
        return;
      }
    } else if (idType === "DOB") {
      if (!dob) {
        setError("Please enter your date of birth");
        return;
      }
    }

    setError("");
    setSuccessMessage("");
    setLoading(true);

    try {
      console.log("📞 Fetching customer details for:", customerId);

      // Fetch customer details to validate customerId, PAN/DOB
      const customer = await getCustomerById(customerId);

      console.log("✅ Customer found:", customer);

      // Validate PAN or DOB
      if (idType === "PAN") {
        if (customer.pan.toUpperCase() !== pan.toUpperCase()) {
          console.error("❌ PAN mismatch");
          setError("PAN does not match our records");
          setLoading(false);
          return;
        }
      } else if (idType === "DOB") {
        if (customer.dob !== dob) {
          console.error("❌ DOB mismatch");
          setError("Date of Birth does not match our records");
          setLoading(false);
          return;
        }
      }

      console.log("✅ Customer details validated");

      // Store customer data for later use
      setCustomerData(customer);

      // Send OTP
      console.log("📧 Sending OTP to:", customer.email);
      const otpRequest = {
        customerId: customerId,
      };

      const response = await requestOtp(otpRequest);

      console.log("✅ OTP sent successfully",otpSent);

      setSuccessMessage(response.message || `OTP sent successfully to ${customer.email}`);
      setOtpSent(true);
      setStep(2);

      // Start 59-second timer
      setTimer(59);
      setIsTimerActive(true);
      console.log("⏰ OTP timer started: 59 seconds");

    } catch (e) {
      console.error("❌ Error:", e.message);
      setError(e.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const resendOtp = async () => {
    setError("");
    setSuccessMessage("");
    setSendingOtp(true);

    try {
      console.log("📧 Resending OTP to:", customerData.email);

      const otpRequest = {
        customerId: customerId,
      };

      const response = await requestOtp(otpRequest);

      console.log("✅ OTP resent successfully");

      setSuccessMessage(response.message || `OTP sent successfully to ${customerData.email}`);
      setOtpSent(true);
      setOtp("");

      // Restart 59-second timer
      setTimer(59);
      setIsTimerActive(true);
      console.log("⏰ OTP timer restarted: 59 seconds");

    } catch (e) {
      console.error("❌ Error:", e.message);
      setError(e.message || "Failed to resend OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP - Step 2
  const verifyOtpHandler = async () => {
    if (!isOtpValid) {
      setError("OTP must be 6 digits");
      return;
    }
    setError("");
    setSuccessMessage("");
    setVerifyingOtp(true);

    try {
      console.log("🔐 Verifying OTP for customer:", customerId);

      const verifyRequest = {
        customerId: customerId,
        token: otp,
      };

      const response = await verifyOtp(verifyRequest);

      console.log("✅ OTP verified successfully");

      // Stop timer on successful verification
      setIsTimerActive(false);
      setTimer(0);

      setSuccessMessage(response.message || "OTP verified successfully!");
      setOtpVerified(true);
      setStep(3);
    } catch (e) {
      console.error("❌ OTP verification failed:", e.message);
      setError(e.message || "Invalid OTP. Please try again.");
      setOtp("");
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Submit new password - Step 3
  const submitNewPassword = async () => {
    if (!isPasswordValid) {
      setError(
        "Please ensure all password requirements are met and passwords match."
      );
      return;
    }
    setError("");
    setSuccessMessage("");
    setLoading(true);

    try {
      console.log("🔐 Updating password for customer:", customerId);

      // Update only the password field, keep all other customer data the same
      const updatedCustomerData = {
        ...customerData,
        password: newPassword,
      };

      console.log("📦 Updated customer data:", JSON.stringify(updatedCustomerData, null, 2));

      // Call PUT API to update customer
      const response = await updateCustomer(customerId, updatedCustomerData);

      console.log("✅ Password updated successfully:", response);

      setStep(4);
    } catch (e) {
      console.error("❌ Password update failed:", e.message);
      setError(e.message || "Password update failed. Please try again.");
    } finally {
      setLoading(false);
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

          {/* Step 1: CustomerId, PAN/DOB Input */}
          {step === 1 && (
            <>
              <h1>Enter Customer Details</h1>
              
              <label>Customer ID</label>
              <input
                type="text"
                value={customerId}
                onChange={(e) => {
                  if (/^\d{0,10}$/.test(e.target.value))
                    setCustomerId(e.target.value);
                }}
                placeholder="Enter 10 digit Customer ID"
                maxLength={10}
                required
              />

              <label>Select PAN / DOB</label>
              <div className="au-radio-group">
                <label>
                  <input
                    type="radio"
                    name="idtype"
                    value="PAN"
                    checked={idType === "PAN"}
                    onChange={handleIdTypeChange}
                  />
                  PAN
                </label>
                <label>
                  <input
                    type="radio"
                    name="idtype"
                    value="DOB"
                    checked={idType === "DOB"}
                    onChange={handleIdTypeChange}
                  />
                  DOB
                </label>
              </div>

              {idType === "PAN" && (
                <div>
                  <label>PAN Number</label>
                  <input
                    type="text"
                    value={pan}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      if (/^[A-Z0-9]{0,10}$/.test(val)) setPan(val);
                    }}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    style={{ textTransform: "uppercase" }}
                    required
                  />
                </div>
              )}

              {idType === "DOB" && (
                <div>
                  <label>Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    required
                  />
                </div>
              )}

              {error && (
                <div style={{ color: "red", marginTop: "0.6rem", fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <button
                type="button"
                className="au-btn"
                onClick={requestOtpHandler}
                disabled={loading}
              >
                {loading ? "Validating..." : "Next"}
              </button>
            </>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && (
            <>
              <h1>Enter OTP</h1>
              <p style={{ color: "#692483", marginBottom: "0.8rem" }}>
                {successMessage || "OTP sent to your registered email"}
              </p>
              
              <label>6 Digit OTP</label>
              <input
                type="text"
                value={otp}
                onChange={(e) => {
                  if (/^\d{0,6}$/.test(e.target.value)) setOtp(e.target.value);
                }}
                placeholder="Enter OTP"
                maxLength={6}
                required
                disabled={otpVerified}
              />

              {isTimerActive && timer > 0 && (
                <div style={{ color: "#f96c0f", marginTop: "0.5rem", fontWeight: 600 }}>
                  OTP expires in {formatTimer(timer)}
                </div>
              )}

              {!isTimerActive && !otpVerified && (
                <button
                  type="button"
                  onClick={resendOtp}
                  disabled={sendingOtp}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#692483",
                    textDecoration: "underline",
                    cursor: "pointer",
                    marginTop: "0.5rem",
                    fontWeight: 600,
                  }}
                >
                  {sendingOtp ? "Resending OTP..." : "Resend OTP"}
                </button>
              )}

              {error && (
                <div style={{ color: "red", marginTop: "0.6rem", fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <button
                type="button"
                className="au-btn"
                onClick={verifyOtpHandler}
                disabled={verifyingOtp || otpVerified}
              >
                {verifyingOtp ? "Verifying OTP..." : otpVerified ? "Verified ✓" : "Verify OTP"}
              </button>
            </>
          )}

          {/* Step 3: Enter New Password */}
          {step === 3 && (
            <>
              <h1>Set New Password</h1>
              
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
                <ul style={{ listStyle: "none", padding: 0, marginTop: "1rem" }}>
                  <li style={{ color: isPasswordValidLength ? "green" : "red", marginBottom: "0.3rem" }}>
                    {isPasswordValidLength ? "✓" : "✗"} At least 8 characters
                  </li>
                  <li style={{ color: hasUpperCase ? "green" : "red", marginBottom: "0.3rem" }}>
                    {hasUpperCase ? "✓" : "✗"} Contains uppercase letter
                  </li>
                  <li style={{ color: hasLowerCase ? "green" : "red", marginBottom: "0.3rem" }}>
                    {hasLowerCase ? "✓" : "✗"} Contains lowercase letter
                  </li>
                  <li style={{ color: hasNumber ? "green" : "red", marginBottom: "0.3rem" }}>
                    {hasNumber ? "✓" : "✗"} Contains number
                  </li>
                  <li style={{ color: hasSpecialChar ? "green" : "red", marginBottom: "0.3rem" }}>
                    {hasSpecialChar ? "✓" : "✗"} Contains special character
                  </li>
                  <li style={{ color: isPasswordReentryMatch ? "green" : "red", marginBottom: "0.3rem" }}>
                    {isPasswordReentryMatch ? "✓" : "✗"} Passwords match
                  </li>
                </ul>
              </div>

              {error && (
                <div style={{ color: "red", marginTop: "0.6rem", fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <button
                type="button"
                className="au-btn"
                onClick={submitNewPassword}
                disabled={loading || !isPasswordValid}
                style={{
                  background: isPasswordValid && !loading ? "#692483" : "#e6e0ee",
                  color: isPasswordValid && !loading ? "#fff" : "#c0a7ba",
                  cursor: isPasswordValid && !loading ? "pointer" : "not-allowed",
                }}
              >
                {loading ? "Updating Password..." : "Set Password"}
              </button>
            </>
          )}

          {/* Step 4: Success */}
          {step === 4 && (
            <>
              <div style={{ textAlign: "center", padding: "2rem 0" }}>
                <div style={{ fontSize: "4rem", color: "green", marginBottom: "1rem" }}>✓</div>
                <h2 style={{ color: "green", marginBottom: "1rem" }}>Password Updated Successfully!</h2>
                <p style={{ marginBottom: "2rem", color: "#666" }}>
                  Your password has been updated. You can now log in with your new password.
                </p>
                <button className="au-btn" onClick={() => navigate("/")} style={{ background: "#692483", color: "#fff" }}>
                  Go to Login
                </button>
              </div>
            </>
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
            Existing DFCL NetBanking customer: Enter your Customer ID and verify your identity with PAN or DOB. You will receive an OTP to reset your password.
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default ForgotPassword;
