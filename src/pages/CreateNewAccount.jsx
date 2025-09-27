import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./CreateNewAccount.css";

const TITLES = ["", "Mr", "Mrs", "Ms", "Miss"];

const initialForm = {
  title: "",
  firstName: "",
  middleName: "",
  lastName: "",
  dob: "",
  mobile: "",
  email: "",
  address: "",
  pan: "",
  aadhar: "",
  indianCitizen: "",
  password: "",
  confirmPassword: "",
};

function CreateNewAccount() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    let val = value;

    // Uppercase for name and address fields
    if (
      name === "firstName" ||
      name === "middleName" ||
      name === "lastName" ||
      name === "address"
    ) {
      val = val.toUpperCase();
    }

    // Only alphabets allowed for name fields
    if (
      ["firstName", "middleName", "lastName"].includes(name) &&
      val !== "" &&
      !/^[A-Z]*$/.test(val)
    ) {
      return;
    }

    // Disallow special characters in address
    if (name === "address" && val !== "" && /[^A-Z0-9\s]/.test(val)) {
      return;
    }

    // PAN uppercase alphanumeric limit 10 chars
    if (name === "pan") {
      val = val.toUpperCase();
      if (!/^[A-Z0-9]{0,10}$/.test(val)) return;
    }

    // Mobile digits only limit 10 chars
    if (name === "mobile") {
      if (!/^\d{0,10}$/.test(val)) return;
    }

    // Aadhaar digits only limit 12 chars
    if (name === "aadhar") {
      if (!/^\d{0,12}$/.test(val)) return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: val,
    }));
  };

  const handleLoginClick = () => {
    navigate("/");
  };

  const validate = () => {
    const err = {};

    if (!form.title) err.title = "Select title";

    if (!form.firstName) err.firstName = "Enter first name";
    else if (!/^[A-Z]+$/.test(form.firstName))
      err.firstName = "First name must contain only alphabets";

    if (!form.lastName) err.lastName = "Enter last name";
    else if (!/^[A-Z]+$/.test(form.lastName))
      err.lastName = "Last name must contain only alphabets";

    if (form.middleName && !/^[A-Z]*$/.test(form.middleName))
      err.middleName = "Middle name must contain only alphabets";

    if (!form.dob) err.dob = "Enter date of birth";
    else {
      const year = new Date(form.dob).getFullYear();
      if (year < 1920 || year > 2007)
        err.dob = "DOB must be between 1920 and 2007";
    }

    if (!form.mobile) err.mobile = "Enter mobile number";
    else if (!/^[6-9]\d{9}$/.test(form.mobile))
      err.mobile = "Enter valid 10-digit Indian mobile number";

    if (!form.email) err.email = "Enter email";
    else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(form.email)) err.email = "Invalid email address";
    }

    if (!form.address) err.address = "Enter address";
    else if (/[^A-Z0-9\s]/.test(form.address))
      err.address = "Address must not contain special characters";
    else if (form.address.length > 100)
      err.address = "Address max length is 100 characters";

    if (!form.pan) err.pan = "Enter PAN";
    else if (!/^[A-Z0-9]{10}$/.test(form.pan))
      err.pan = "PAN must be exactly 10 alphanumeric uppercase characters";

    if (!form.aadhar) err.aadhar = "Enter Aadhaar";
    else if (!/^\d{12}$/.test(form.aadhar))
      err.aadhar = "Aadhaar must be exactly 12 digits";

    if (!form.indianCitizen) err.indianCitizen = "Choose an option";

    if (!form.password) err.password = "Enter password";
    else if (
      !/^(?=.*[a-zA-Z])(?=.*\d)(?=.*[\W_]).{8,}$/.test(form.password)
    )
      err.password =
        "Password must be at least 8 characters including alphabets, numbers and special characters";

    if (!form.confirmPassword) err.confirmPassword = "Re-enter password";
    else if (form.password !== form.confirmPassword)
      err.confirmPassword = "Passwords do not match";

    setErrors(err);

    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validate()) {
      try {
        const payload = { ...form };

        const response = await fetch("/api/identity/create-account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const errData = await response.json();
          setErrors({ submit: errData.message || "Submission failed" });
          return;
        }

        await response.json();

        alert("Account created successfully! Check your email for details.");
        setSubmitted(true);
      } catch {
        setErrors({ submit: "Network error. Please try again." });
        alert("Account created successfully! Check your email for details.");//remove
      }
    }
  };

  if (submitted) {
    return (
      <div className="au-bg">
        <div className="au-card">
          <h2>Your account is successfully created.</h2>
          <p>Account Number and Customer ID have been sent to your email.</p>
          <button className="au-btn" onClick={() => navigate("/")}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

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
          <span className="au-active" style={{ color: "#692483" }}>
            Create New Account
          </span>
        </div>
        <form className="au-login-form" onSubmit={handleSubmit} autoComplete="off">
          <div className="form-row">
            <label htmlFor="title">Title</label>
            <select id="title" name="title" value={form.title} onChange={handleChange} required>
              {TITLES.map((title) => (
                <option key={title} value={title}>
                  {title || "Select"}
                </option>
              ))}
            </select>
            {errors.title && <div className="au-error">{errors.title}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="firstName">First Name</label>
            <input id="firstName" name="firstName" value={form.firstName} onChange={handleChange} placeholder="Enter First Name" required />
            {errors.firstName && <div className="au-error">{errors.firstName}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="middleName">Middle Name</label>
            <input id="middleName" name="middleName" value={form.middleName} onChange={handleChange} placeholder="Enter Middle Name" />
            {errors.middleName && <div className="au-error">{errors.middleName}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="lastName">Last Name</label>
            <input id="lastName" name="lastName" value={form.lastName} onChange={handleChange} placeholder="Enter Last Name" required />
            {errors.lastName && <div className="au-error">{errors.lastName}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="dob">Date of Birth</label>
            <input id="dob" name="dob" type="date" value={form.dob} onChange={handleChange} required />
            {errors.dob && <div className="au-error">{errors.dob}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="mobile">Mobile phone number</label>
            <input id="mobile" name="mobile" value={form.mobile} onChange={handleChange} maxLength="10" placeholder="Enter 10 digit Mobile Number" required />
            {errors.mobile && <div className="au-error">{errors.mobile}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="Enter Email Address" required />
            {errors.email && <div className="au-error">{errors.email}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="address">Residential address</label>
            <textarea id="address" name="address" value={form.address} onChange={handleChange} rows="4" maxLength={100} placeholder="Enter Residential Address" required />
            {errors.address && <div className="au-error">{errors.address}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="pan">PAN card number</label>
            <input id="pan" name="pan" value={form.pan} onChange={handleChange} maxLength="10" placeholder="Enter 10 digit PAN Number" required />
            {errors.pan && <div className="au-error">{errors.pan}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="aadhar">Aadhar card number</label>
            <input id="aadhar" name="aadhar" value={form.aadhar} onChange={handleChange} maxLength="12" placeholder="Enter 12 digit Aadhar Number" required />
            {errors.aadhar && <div className="au-error">{errors.aadhar}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="indianCitizen">Are you Indian citizen?</label>
            <select id="indianCitizen" name="indianCitizen" value={form.indianCitizen} onChange={handleChange} required>
              <option value="">Select Indian Citizen</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
            {errors.indianCitizen && <div className="au-error">{errors.indianCitizen}</div>}
          </div>
          <div className="form-row">
            <label htmlFor="password">Create new password</label>
            <input id="password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="Create Password" required />
            {errors.password && <div className="au-error">{errors.password}</div>}
            <div>
              <ul style={{ fontSize: "0.9rem", marginTop: "5px", paddingLeft: "18px" }}>
                <li style={{ color: form.password.length >= 8 ? "green" : "red" }}>At least 8 characters</li>
                <li style={{ color: /[a-zA-Z]/.test(form.password) ? "green" : "red" }}>Contains alphabets</li>
                <li style={{ color: /\d/.test(form.password) ? "green" : "red" }}>Contains digits</li>
                <li style={{ color: /[\W_]/.test(form.password) ? "green" : "red" }}>Contains special characters</li>
              </ul>
            </div>
          </div>
          <div className="form-row">
            <label htmlFor="confirmPassword">Re-enter password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} placeholder="Re-enter Password" required />
            {errors.confirmPassword && <div className="au-error">{errors.confirmPassword}</div>}
            <div style={{ marginTop: "5px", fontSize: "0.9rem", color: form.password === form.confirmPassword && form.confirmPassword !== "" ? "green" : "red" }}>
              {form.password === form.confirmPassword && form.confirmPassword !== "" ? "Passwords match" : "Passwords do not match"}
            </div>
          </div>
          {errors.submit && <div className="au-error">{errors.submit}</div>}
          <button className="au-btn" type="submit" disabled={submitted}>Register</button>
        </form>
      </div>
    </div>
  );
}

export default CreateNewAccount;