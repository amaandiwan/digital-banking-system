import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./RetrieveUsername.css";

function RetrieveUsername() {
  const [type, setType] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [idType, setIdType] = useState(""); // PAN or DOB
  const [pan, setPan] = useState("");
  const [dob, setDob] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState(null);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLoginClick = () => {
    navigate("/"); // navigate to login component route
  };

  const handleIdTypeChange = (e) => {
    setIdType(e.target.value);
    // clear other input on change
    if (e.target.value === "PAN") setDob("");
    else if (e.target.value === "DOB") setPan("");
  };

  const validateAccountNumber = (value) => /^\d{10}$/.test(value);
  const validatePAN = (value) => /^[A-Za-z0-9]{10}$/.test(value);
  const validateDOB = (value) => {
    if (!value) return false;
    const year = new Date(value).getFullYear();
    return year >= 1920 && year <= 2007;
  };
  const validateOtp = (value) => /^\d{6}$/.test(value);

  const handleSubmitDetails = async (e) => {
    e.preventDefault();
    setError(null);

    if (!type) {
      setError("Please select Account Type");
      return;
    }
    if (!validateAccountNumber(accountNumber)) {
      setError("Account Number must be exactly 10 digits");
      return;
    }
    if (idType === "PAN") {
      if (!validatePAN(pan)) {
        setError("PAN must be exactly 10 alphanumeric characters");
        return;
      }
    } else if (idType === "DOB") {
      if (!validateDOB(dob)) {
        setError("DOB must be between 1920 and 2007");
        return;
      }
    } else {
      setError("Please select PAN or DOB");
      return;
    }

    // Prepare query params to fetch OTP
    const params = new URLSearchParams();
    params.append("accountType", type);
    params.append("accountNumber", accountNumber);
    if (idType === "PAN") params.append("pan", pan);
    else if (idType === "DOB") params.append("dob", dob);

    try {
      setLoading(true);
      // Assume this call triggers OTP sending and returns success
      const response = await fetch(`/api/identity/retrieve-username?${params.toString()}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Failed to send OTP");
        setLoading(false);
        return;
      }
      setLoading(false);
      setStep(2);
    } catch (err) {
      setLoading(false);
      setError("Network error. Please try again.");
      setStep(2);//remove
    }
  };

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validateOtp(otp)) {
      setError("OTP must be exactly 6 digits");
      return;
    }
    try {
      setLoading(true);
      // Example API call to verify OTP; adjust URL as per backend
      const response = await fetch(
        `/api/identity/verify-otp?accountNumber=${accountNumber}&otp=${otp}`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
        }
      );
      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "OTP verification failed");
        setLoading(false);
        return;
      }
      setLoading(false);
      // Show success message on verification
      setStep(3);
    } catch (err) {
      setLoading(false);
      setError("Network error. Please try again.");
      setStep(3);//remove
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
          <span className="au-active">Retrieve Username</span>
        </div>

        {step === 1 && (
          <form className="au-retrieve-form" onSubmit={handleSubmitDetails}>
            <div className="au-steps">
              <span className="au-step au-step-active">1</span>
              <span className="au-step">2</span>
            </div>
            <h1>Enter Details</h1>
            <label>Account Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              required
            >
              <option value="">Select</option>
              <option value="single">Single</option>
              <option value="joint">Joint</option>
            </select>
            <label>Account Number</label>
            <input
              type="text"
              value={accountNumber}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d{0,10}$/.test(val)) setAccountNumber(val);
              }}
              placeholder="Enter 10 digit account number"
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
                />{" "}
                PAN
              </label>
              <label>
                <input
                  type="radio"
                  name="idtype"
                  value="DOB"
                  checked={idType === "DOB"}
                  onChange={handleIdTypeChange}
                />{" "}
                DOB
              </label>
            </div>
            {idType === "PAN" && (
              <div>
                <input
                  type="text"
                  value={pan}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    if (/^[A-Z0-9]{0,10}$/.test(val)) setPan(val);
                  }}
                  placeholder="Enter PAN Number"
                  maxLength={10}
                  required
                />
              </div>
            )}
            {idType === "DOB" && (
              <div>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  min="1920-01-01"
                  max="2007-12-31"
                  required
                />
              </div>
            )}
            {error && (
              <div style={{ color: "red", marginTop: "0.5rem", fontWeight: 600 }}>
                {error}
              </div>
            )}
            <button className="au-btn" type="submit" disabled={loading}>
              {loading ? "Sending OTP..." : "Next"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form className="au-retrieve-form" onSubmit={handleOtpVerify}>
            <div className="au-steps">
              <span className="au-step">1</span>
              <span className="au-step au-step-active">2</span>
            </div>
            <h1>Enter OTP</h1>
            <label>6 Digit OTP</label>
            <input
              type="text"
              value={otp}
              onChange={(e) => {
                const val = e.target.value;
                if (/^\d{0,6}$/.test(val)) setOtp(val);
              }}
              placeholder="Enter OTP"
              required
            />
            {error && (
              <div style={{ color: "red", marginTop: "0.5rem", fontWeight: 600 }}>
                {error}
              </div>
            )}
            <button className="au-btn" type="submit" disabled={loading}>
              {loading ? "Verifying OTP..." : "Verify OTP"}
            </button>
          </form>
        )}

        {step === 3 && (
          <div style={{ padding: "1rem", textAlign: "center" }}>
            <h2>Username sent to your email successfully</h2>
            <button
              className="au-btn"
              onClick={() => {
                navigate("/");
              }}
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
            Note: Single Account holder can choose any value in Account Holding
            Type. Joint Account holders should select Account Holding Type as
            ‘Joint’.
          </p>
        </div>
      </div>
    </div>
  );
}

export default RetrieveUsername;