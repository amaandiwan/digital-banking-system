import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createCustomer } from "../services/customerService";
import Footer from "../components/Footer";
import "./CreateNewAccount.css";

function CreateNewAccount() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);

  // Step 1: Personal Details
  const [title, setTitle] = useState("");
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [pan, setPan] = useState("");
  const [aadhar, setAadhar] = useState("");
  const [indianCitizen, setIndianCitizen] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Nominee Details
  const [nomineePresent, setNomineePresent] = useState("No");
  const [nomineeRelation, setNomineeRelation] = useState("");
  const [nomineeName, setNomineeName] = useState("");
  const [nomineeContact, setNomineeContact] = useState("");

  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLoginClick = () => {
    navigate("/");
  };

  // Validation functions
  const validateAlphabets = (text) => /^[a-zA-Z\s]+$/.test(text);
  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validateMobile = (mobile) => /^\d{10}$/.test(mobile);
  const validatePan = (pan) => /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan);
  const validateAadhar = (aadhar) => /^\d{12}$/.test(aadhar);
  const validateNomineeRelation = (relation) => {
    const allowed = ["Father", "Mother", "Brother", "Sister", "Wife", "Husband", "Friend"];
    return allowed.includes(relation);
  };

  // Handle Step 1 Submit (Next button)
  const handleStep1Submit = (e) => {
    e.preventDefault();
    setError(null);

    console.log("📝 Validating Step 1 data...");

    // Validate title
    if (!title) {
      setError("Please select a title.");
      return;
    }

    // Validate first name
    if (!firstName.trim()) {
      setError("Please enter your first name.");
      return;
    }
    if (!validateAlphabets(firstName)) {
      setError("First name should contain only alphabets.");
      return;
    }

    // Validate middle name (optional but if entered must be alphabets)
    if (middleName.trim() && !validateAlphabets(middleName)) {
      setError("Middle name should contain only alphabets.");
      return;
    }

    // Validate last name
    if (!lastName.trim()) {
      setError("Please enter your last name.");
      return;
    }
    if (!validateAlphabets(lastName)) {
      setError("Last name should contain only alphabets.");
      return;
    }

    // Validate date of birth
    if (!dob) {
      setError("Please enter your date of birth.");
      return;
    }
    const dobDate = new Date(dob);
    const today = new Date();
    const age = today.getFullYear() - dobDate.getFullYear();
    if (age < 18) {
      setError("You must be at least 18 years old.");
      return;
    }

    // Validate mobile
    if (!mobile.trim()) {
      setError("Please enter your mobile number.");
      return;
    }
    if (!validateMobile(mobile)) {
      setError("Mobile number must be exactly 10 digits.");
      return;
    }

    // Validate email
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Validate address
    if (!address.trim()) {
      setError("Please enter your address.");
      return;
    }

    // Validate PAN
    if (!pan.trim()) {
      setError("Please enter your PAN number.");
      return;
    }
    if (!validatePan(pan)) {
      setError("PAN must be in format: ABCDE1234F (5 letters, 4 digits, 1 letter).");
      return;
    }

    // Validate Aadhar
    if (!aadhar.trim()) {
      setError("Please enter your Aadhar number.");
      return;
    }
    if (!validateAadhar(aadhar)) {
      setError("Aadhar number must be exactly 12 digits.");
      return;
    }

    // Validate password
    if (!password.trim()) {
      setError("Please enter a password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    // Validate confirm password
    if (!confirmPassword.trim()) {
      setError("Please confirm your password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    console.log("✅ Step 1 validation successful");
    // Move to Step 2
    setStep(2);
  };

  // Handle Step 2 Submit
  const handleStep2Submit = async (e) => {
    e.preventDefault();
    setError(null);

    console.log("📝 Validating Step 2 data...");

    // Validate nominee fields if nominee is present
    if (nomineePresent === "Yes") {
      if (!nomineeRelation.trim()) {
        setError("Please select nominee relation.");
        return;
      }
      if (!validateNomineeRelation(nomineeRelation)) {
        setError("Please select a valid nominee relation.");
        return;
      }
      if (!nomineeName.trim()) {
        setError("Please enter nominee name.");
        return;
      }
      if (!validateAlphabets(nomineeName)) {
        setError("Nominee name can only contain alphabets.");
        return;
      }
      if (nomineeName.length > 35) {
        setError("Nominee name cannot exceed 35 characters.");
        return;
      }
      if (!nomineeContact.trim()) {
        setError("Please enter nominee contact number.");
        return;
      }
      if (!validateMobile(nomineeContact)) {
        setError("Nominee contact must be a 10-digit number.");
        return;
      }
    }

    console.log("✅ Step 2 validation successful");
    setLoading(true);

    try {
      console.log("📝 Creating customer account...");

      // Construct customer data
      const customerData = {
        title,
        firstName,
        middleName,
        lastName,
        dob,
        mobile,
        email,
        address,
        pan,
        aadhar,
        indianCitizen,
        password,
        nomineePresent,
        nomineeRelation: nomineePresent === "Yes" ? nomineeRelation : "",
        nomineeName: nomineePresent === "Yes" ? nomineeName : "",
        nomineeContact: nomineePresent === "Yes" ? nomineeContact : "",
      };

      console.log("📦 Customer data:", JSON.stringify(customerData, null, 2));

      // Call createCustomer API
      const response = await createCustomer(customerData);

      console.log("✅ Account created successfully:", response);

      // Move to step 3 (success)
      setStep(3);
    } catch (err) {
      console.error("❌ Account creation failed:", err.message);
      setError(err.message || "Failed to create account. Please try again.");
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
          <span className="au-active">Create New Account</span>
        </div>

        <form
          className="au-login-form"
          onSubmit={step === 1 ? handleStep1Submit : step === 2 ? handleStep2Submit : null}
        >
          {/* Step Indicator */}
          <div className="au-steps">
            <span className={`au-step ${step === 1 ? "au-step-active" : ""}`}>1</span>
            <span className={`au-step ${step === 2 ? "au-step-active" : ""}`}>2</span>
            <span className={`au-step ${step === 3 ? "au-step-active" : ""}`}>3</span>
          </div>

          {/* Step 1: Personal Details */}
          {step === 1 && (
            <>
              <h3 style={{ color: "#f96c0f", marginBottom: "1rem", fontSize: "1.1rem" }}>
                Personal Details
              </h3>

              <label>Title</label>
              <select value={title} onChange={(e) => setTitle(e.target.value)} required>
                <option value="">Select Title</option>
                <option value="Mr">Mr</option>
                <option value="Mrs">Mrs</option>
                <option value="Ms">Ms</option>
              </select>

              <label>First Name</label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First Name"
                required
              />

              <label>Middle Name (Optional)</label>
              <input
                type="text"
                value={middleName}
                onChange={(e) => setMiddleName(e.target.value)}
                placeholder="Middle Name"
              />

              <label>Last Name</label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last Name"
                required
              />

              <label>Date of Birth</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                max={new Date().toISOString().split("T")[0]}
                required
              />

              <label>Mobile Number</label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                maxLength={10}
                pattern="\d{10}"
                inputMode="numeric"
                required
              />

              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
              />

              <label>Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full Address"
                rows="3"
                required
              />

              <label>PAN Number</label>
              <input
                type="text"
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                maxLength={10}
                style={{ textTransform: "uppercase" }}
                required
              />

              <label>Aadhar Number</label>
              <input
                type="text"
                value={aadhar}
                onChange={(e) => setAadhar(e.target.value)}
                placeholder="12-digit Aadhar number"
                maxLength={12}
                pattern="\d{12}"
                inputMode="numeric"
                required
              />

              <label>Indian Citizen</label>
              <div className="au-radio-group">
                <label>
                  <input
                    type="radio"
                    name="indianCitizen"
                    checked={indianCitizen === true}
                    onChange={() => setIndianCitizen(true)}
                  />
                  Yes
                </label>
                <label>
                  <input
                    type="radio"
                    name="indianCitizen"
                    checked={indianCitizen === false}
                    onChange={() => setIndianCitizen(false)}
                  />
                  No
                </label>
              </div>

              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                minLength={8}
                required
              />

              <label>Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                minLength={8}
                required
              />

              <button className="au-btn" type="submit" disabled={loading}>
                Next
              </button>
            </>
          )}

          {/* Step 2: Nominee Details */}
          {step === 2 && (
            <>
              <h3 style={{ color: "#f96c0f", marginBottom: "1rem", fontSize: "1.1rem" }}>
                Nominee Details
              </h3>

              <label>Do you want to add a nominee?</label>
              <div className="au-radio-group">
                <label>
                  <input
                    type="radio"
                    name="nomineePresent"
                    value="Yes"
                    checked={nomineePresent === "Yes"}
                    onChange={(e) => setNomineePresent(e.target.value)}
                  />
                  Yes
                </label>
                <label>
                  <input
                    type="radio"
                    name="nomineePresent"
                    value="No"
                    checked={nomineePresent === "No"}
                    onChange={(e) => {
                      setNomineePresent(e.target.value);
                      // Clear nominee fields when "No" is selected
                      setNomineeRelation("");
                      setNomineeName("");
                      setNomineeContact("");
                    }}
                  />
                  No
                </label>
              </div>

              {nomineePresent === "Yes" && (
                <>
                  <label>Nominee Relation</label>
                  <select
                    value={nomineeRelation}
                    onChange={(e) => setNomineeRelation(e.target.value)}
                    required
                  >
                    <option value="">Select Relation</option>
                    <option value="Father">Father</option>
                    <option value="Mother">Mother</option>
                    <option value="Brother">Brother</option>
                    <option value="Sister">Sister</option>
                    <option value="Wife">Wife</option>
                    <option value="Husband">Husband</option>
                    <option value="Friend">Friend</option>
                  </select>

                  <label>Nominee Name</label>
                  <input
                    type="text"
                    value={nomineeName}
                    onChange={(e) => setNomineeName(e.target.value)}
                    placeholder="Alphabets only (max 35 characters)"
                    maxLength={35}
                    required
                  />

                  <label>Nominee Contact Number</label>
                  <input
                    type="tel"
                    value={nomineeContact}
                    onChange={(e) => setNomineeContact(e.target.value)}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                    pattern="\d{10}"
                    inputMode="numeric"
                    required
                  />
                </>
              )}

              <button className="au-btn" type="submit" disabled={loading}>
                {loading ? "Creating Account..." : "Submit"}
              </button>
              
              <button
                type="button"
                className="au-btn"
                onClick={() => {
                  setStep(1);
                  setError(null);
                }}
                style={{ marginTop: "0.5rem", background: "#888", opacity: 1 }}
                disabled={loading}
              >
                Back
              </button>
            </>
          )}

          {/* Step 3: Success */}
          {step === 3 && (
            <>
              <div style={{ textAlign: "center", padding: "2rem 0" }}>
                <div style={{ fontSize: "4rem", color: "green", marginBottom: "1rem" }}>✓</div>
                <h2 style={{ color: "green", marginBottom: "1rem" }}>
                  Account Created Successfully!
                </h2>
                <p style={{ marginBottom: "2rem", color: "#666" }}>
                  Your account has been created successfully. You can now log in with your credentials.
                </p>
                <button
                  className="au-btn"
                  onClick={() => navigate("/")}
                  style={{ background: "#f96c0f", opacity: 1 }}
                >
                  Go to Login
                </button>
              </div>
            </>
          )}

          {error && (
            <div
              style={{
                color: "red",
                marginTop: "1rem",
                fontWeight: "600",
                padding: "0.5rem",
                background: "#ffe6e6",
                borderRadius: "5px",
                border: "1px solid #ffcccc",
              }}
            >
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
            Already have an account?{" "}
            <span
              className="au-link"
              onClick={handleLoginClick}
              style={{ cursor: "pointer" }}
            >
              Login
            </span>{" "}
            using your Customer ID and Password.
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default CreateNewAccount;
