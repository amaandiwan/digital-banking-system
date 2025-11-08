import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAccountById } from "../services/accountService";
import { getCustomerById } from "../services/customerService";
import { requestOtp, verifyOtp } from "../services/verificationService";
import { emailAccountDetails } from "../services/notificationService";
import "./RetrieveUsername.css";
import Footer from "../components/Footer";

function RetrieveCustomerId() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  // Step 1 fields
  const [accountType, setAccountType] = useState("Savings");
  const [accountNumber, setAccountNumber] = useState("");

  // Step 2 fields
  const [idType, setIdType] = useState("PAN"); // PAN or DOB
  const [pan, setPan] = useState("");
  const [dob, setDob] = useState("");
  const [otp, setOtp] = useState("");

  // State
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);

  // Timer state
  const [timer, setTimer] = useState(0);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Store retrieved data
  const [retrievedCustomerId, setRetrievedCustomerId] = useState("");
  const [retrievedAccountId, setRetrievedAccountId] = useState("");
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

  // Validation functions
  const validateAccountNumber = (value) => /^\d{12}$/.test(value);
  const validatePAN = (value) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value);
  const validateDOB = (value) => {
    if (!value) return false;
    return true;
  };
  const validateOtp = (value) => /^\d{6}$/.test(value);

  // Format timer display (MM:SS)
  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle Step 1 Submit - Get Account Details
  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    console.log("📝 Step 1: Validating account details...");

    if (!validateAccountNumber(accountNumber)) {
      setError("Account Number must be exactly 12 digits");
      return;
    }

    setLoading(true);

    try {
      console.log("📞 Fetching account details for:", accountNumber);
      
      // Call account API
      const accountData = await getAccountById(accountNumber);

      console.log("✅ Account found:", accountData);

      // Store customer ID and account ID
      setRetrievedCustomerId(accountData.customerId);
      setRetrievedAccountId(accountData.accountId);

      console.log("📋 Customer ID:", accountData.customerId);

      // Move to Step 2
      setStep(2);
      setLoading(false);
    } catch (err) {
      console.error("❌ Account fetch failed:", err.message);
      setError(err.message || "Account not found. Please check your account number.");
      setLoading(false);
    }
  };

  // Handle ID Type Change
  const handleIdTypeChange = (e) => {
    setIdType(e.target.value);
    // Clear other input on change
    if (e.target.value === "PAN") setDob("");
    else if (e.target.value === "DOB") setPan("");
  };

  // Handle Send OTP
  const handleSendOtp = async () => {
    setError(null);
    setSuccessMessage(null);

    console.log("🔐 Validating customer details...");

    // Validate PAN or DOB based on selection
    if (idType === "PAN") {
      if (!validatePAN(pan)) {
        setError("PAN must be in format: ABCDE1234F (5 letters, 4 digits, 1 letter)");
        return;
      }
    } else if (idType === "DOB") {
      if (!validateDOB(dob)) {
        setError("Please enter a valid date of birth");
        return;
      }
    }

    setSendingOtp(true);

    try {
      console.log("📞 Fetching customer details for:", retrievedCustomerId);

      // Fetch customer details to validate PAN/DOB
      const customer = await getCustomerById(retrievedCustomerId);

      console.log("✅ Customer found:", customer);

      // Store customer data
      setCustomerData(customer);

      // Validate PAN or DOB
      if (idType === "PAN") {
        if (customer.pan.toUpperCase() !== pan.toUpperCase()) {
          console.error("❌ PAN mismatch");
          setError("PAN does not match our records");
          setSendingOtp(false);
          return;
        }
      } else if (idType === "DOB") {
        if (customer.dob !== dob) {
          console.error("❌ DOB mismatch");
          setError("Date of Birth does not match our records");
          setSendingOtp(false);
          return;
        }
      }

      console.log("✅ Customer details validated");

      // Send OTP
      console.log("📧 Sending OTP to:", customer.email);

      const otpRequest = {
        customerId: retrievedCustomerId,
      };

      const response = await requestOtp(otpRequest);

      console.log("✅ OTP sent successfully");

      setSuccessMessage(response.message || `OTP sent successfully to ${customer.email}`);
      setOtpSent(true);
      setOtp("");

      // Start 59-second timer
      setTimer(59);
      setIsTimerActive(true);
      console.log("⏰ OTP timer started: 59 seconds");

    } catch (err) {
      console.error("❌ Error in send OTP:", err.message);
      setError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    setError(null);
    setSuccessMessage(null);

    if (!validateOtp(otp)) {
      setError("OTP must be exactly 6 digits");
      return;
    }

    setVerifyingOtp(true);

    try {
      console.log("🔐 Verifying OTP for customer:", retrievedCustomerId);

      const verifyRequest = {
        customerId: retrievedCustomerId,
        token: otp,
      };

      const response = await verifyOtp(verifyRequest);

      console.log("✅ OTP verified successfully");

      // Stop timer on successful verification
      setIsTimerActive(false);
      setTimer(0);

      setSuccessMessage(response.message || "OTP verified successfully!");
      setOtpVerified(true);
    } catch (err) {
      console.error("❌ OTP verification failed:", err.message);
      setError(err.message || "Invalid OTP. Please try again.");
      setOtp("");
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Handle Submit - Send Email Notification
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!otpVerified) {
      setError("Please verify OTP before submitting");
      return;
    }

    setLoading(true);

    try {
      console.log("📧 Sending account details email for account:", retrievedAccountId);
      console.log("customerData:", customerData);
      // Call notification API
      const response = await emailAccountDetails(retrievedAccountId);

      console.log("✅ Email sent successfully:", response);

      // Move to success step
      setStep(3);
    } catch (err) {
      console.error("❌ Email sending failed:", err.message);
      setError(err.message || "Failed to send email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="au-bg">
      <div className="au-card" style={{ maxWidth: 450 }}>
        <div className="au-tabs">
          <span
            onClick={handleLoginClick}
            style={{ cursor: "pointer", color: "#692483" }}
          >
            Login
          </span>
          <span className="au-active">Retrieve Customer ID</span>
        </div>

        {/* Step 1: Account Details */}
        {step === 1 && (
          <form className="au-retrieve-form" onSubmit={handleStep1Submit}>
            <div className="au-steps">
              <span className="au-step au-step-active">1</span>
              <span className="au-step">2</span>
            </div>
            <h1>Enter Account Details</h1>

            <label>Account Type</label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value)}
              required
            >
              <option value="Savings">Savings</option>
              <option value="Salary">Salary</option>
              <option value="Business">Business</option>
            </select>

            <label>Account Number</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d{0,12}$/.test(val)) setAccountNumber(val);
              }}
              placeholder="Enter 12 digit account number"
              maxLength={12}
              required
            />

            {error && (
              <div style={{ color: "red", marginTop: "0.5rem", fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button className="au-btn" type="submit" disabled={loading}>
              {loading ? "Validating..." : "Next"}
            </button>
          </form>
        )}

        {/* Step 2: PAN/DOB and OTP Verification */}
        {step === 2 && (
          <form className="au-retrieve-form" onSubmit={handleSubmit}>
            <div className="au-steps">
              <span className="au-step">1</span>
              <span className="au-step au-step-active">2</span>
            </div>
            <h1>Verify Identity</h1>

            <label>Select PAN / DOB</label>
            <div className="au-radio-group">
              <label>
                <input
                  type="radio"
                  name="idtype"
                  value="PAN"
                  checked={idType === "PAN"}
                  onChange={handleIdTypeChange}
                  disabled={otpSent && isTimerActive}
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
                  disabled={otpSent && isTimerActive}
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
                  disabled={otpSent && isTimerActive}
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
                  disabled={otpSent && isTimerActive}
                />
              </div>
            )}

            <label>Enter OTP</label>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="text"
                value={otp}
                onChange={(e) => {
                  const val = e.target.value;
                  if (/^\d{0,6}$/.test(val)) setOtp(val);
                }}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                required
                disabled={!otpSent || otpVerified}
                style={{ flex: 1 }}
              />
              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "#692483",
                    color: "#fff",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer",
                    fontWeight: "500",
                    whiteSpace: "nowrap",
                  }}
                >
                  {sendingOtp ? "Sending..." : "Send OTP"}
                </button>
              ) : !otpVerified ? (
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  disabled={verifyingOtp}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "#692483",
                    color: "#fff",
                    border: "none",
                    borderRadius: "5px",
                    cursor: "pointer",
                    fontWeight: "500",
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
                    fontSize: "14px",
                    whiteSpace: "nowrap",
                  }}
                >
                  ✓ Verified
                </span>
              )}
            </div>

            {isTimerActive && timer > 0 && !otpVerified && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "0.5rem" }}>
                <span style={{ color: "#f96c0f", fontWeight: "600", fontSize: "14px" }}>
                  OTP expires in {formatTimer(timer)}
                </span>
              </div>
            )}

            {successMessage && (
              <div style={{ color: "green", marginTop: "0.5rem", fontWeight: 600, fontSize: "14px" }}>
                {successMessage}
              </div>
            )}

            {error && (
              <div style={{ color: "red", marginTop: "0.5rem", fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button
              className="au-btn"
              type="submit"
              disabled={loading || !otpVerified}
              style={{
                background: otpVerified && !loading ? "#692483" : "#e6e0ee",
                color: otpVerified && !loading ? "#fff" : "#c0a7ba",
                cursor: otpVerified && !loading ? "pointer" : "not-allowed",
              }}
            >
              {loading ? "Sending Email..." : "Submit"}
            </button>
          </form>
        )}

        {/* Step 3: Success */}
        {step === 3 && (
          <div style={{ padding: "2rem 1rem", textAlign: "center" }}>
            <div style={{ fontSize: "4rem", color: "green", marginBottom: "1rem" }}>✓</div>
            <h2 style={{ color: "green", marginBottom: "1rem" }}>Success!</h2>
            <p style={{ marginBottom: "2rem", color: "#666" }}>
              Customer ID has been sent to your registered email address successfully.
            </p>
            <button
              className="au-btn"
              onClick={() => navigate("/")}
              style={{ background: "#692483", color: "#fff" }}
            >
              Back to Login
            </button>
          </div>
        )}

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
            Enter your 12-digit account number to retrieve your Customer ID. We will send it to your registered email address after verification.
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default RetrieveCustomerId;
