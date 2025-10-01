import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";
import "./Dashboard.css";
import profileIcon from "../images/profile-icon.png";
import transferIcon from "../images/transfer-icon.png";

// Dummy market rates data - latest prices only
const marketRatesToday = {
  Gold: 56200,
  Silver: 735,
  USD: 76.6,
  EUR: 84.3,
};

export default function Dashboard() {
  useNavigate();

  const [balance] = useState({ amount: "5750.20" });
  const [transactions] = useState([
    { id: 1, accountNumber: "123456789012", accountName: "John Doe", amount: -5.3, date: "2025-07-12T09:34:00" },
    { id: 2, accountNumber: "987654321098", accountName: "Jane Smith", amount: 135, date: "2025-05-11T21:34:00" },
    { id: 3, accountNumber: "123450987654", accountName: "Alice Johnson", amount: 250, date: "2025-04-11T18:08:00" },
  ]);

  const [activeOverlay, setActiveOverlay] = useState(null);

  // Transfer states
  const [transferStep, setTransferStep] = useState(1);
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const activeButtonRef = useRef(null);

  // Transactions filter states
  const [filteredTransactions, setFilteredTransactions] = useState(transactions);
  const [selectedMonths, setSelectedMonths] = useState("3");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Profile states
  const [profileData, setProfileData] = useState({
    firstName: "", middleName: "", lastName: "", dob: "", mobile: "", email: "", address: "",
  });

  const [profileErrors, setProfileErrors] = useState({});
  const profileActiveButtonRef = useRef(null);

  useEffect(() => {
    if (activeOverlay === "transfer" && activeButtonRef.current) {
      activeButtonRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (activeOverlay === "profile" && profileActiveButtonRef.current) {
      profileActiveButtonRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeOverlay, transferStep]);

  const filterTransactions = useCallback((months, from, to) => {
    let filtered = [...transactions];
    const now = new Date();
    if (from && to) {
      const fromD = new Date(from);
      const toD = new Date(to);
      filtered = filtered.filter((t) => {
        const tDate = new Date(t.date);
        return tDate >= fromD && tDate <= toD;
      });
    } else if (months) {
      const pastDate = new Date();
      pastDate.setMonth(now.getMonth() - parseInt(months));
      filtered = filtered.filter((t) => new Date(t.date) >= pastDate);
    }
    setFilteredTransactions(filtered);
  }, [transactions]);

  useEffect(() => {
    filterTransactions(selectedMonths, fromDate, toDate);
  }, [selectedMonths, fromDate, toDate, filterTransactions]);

  const validateAccountNumber = (num) => /^\d{12}$/.test(num);
  const validateAlphabets = (text) => /^[a-zA-Z\s]+$/.test(text);
  const validateIfscCode = (code) => /^[A-Z0-9]+$/.test(code);
  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validateMobile = (mobile) => /^\d{10}$/.test(mobile);
  const validateDate = (dateStr) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
  };

  const handleTransferDetailsSubmit = (e) => {
    e.preventDefault();
    if (!validateAccountNumber(accountNumber)) {
      alert("Account Number must be exactly 12 digits.");
      return;
    }
    if (!validateIfscCode(ifscCode)) {
      alert("IFSC code should contain uppercase alphabets and numbers only.");
      return;
    }
    if (!validateAlphabets(accountHolderName)) {
      alert("Account Holder Name should contain alphabets only.");
      return;
    }
    setTransferStep(2);
  };
  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (otp === "123456") {
      setTransferStep(3);
      setOtpError("");
    } else {
      setOtpError("Invalid OTP. Please try again.");
    }
  };



  const downloadCSV = () => {
    if (!filteredTransactions.length) {
      alert("No transactions found to export.");
      return;
    }
    const header = ["Account Number", "Account Name", "Amount", "Type", "Date"];
    const rows = filteredTransactions.map((t) => [
      t.accountNumber,
      t.accountName,
      t.amount.toFixed(2),
      t.amount < 0 ? "Debit" : "Credit",
      new Date(t.date).toLocaleDateString(),
    ]);
    const csvContent = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "transaction_report.csv");
  };

  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };
  const validateProfileForm = () => {
    const errors = {};
    if (!profileData.firstName.trim()) errors.firstName = "First name is required";
    else if (!validateAlphabets(profileData.firstName.trim()))
      errors.firstName = "Only alphabets allowed";
    if (profileData.middleName.trim() && !validateAlphabets(profileData.middleName.trim()))
      errors.middleName = "Only alphabets allowed";
    if (!profileData.lastName.trim()) errors.lastName = "Last name is required";
    else if (!validateAlphabets(profileData.lastName.trim()))
      errors.lastName = "Only alphabets allowed";
    if (!profileData.dob.trim()) errors.dob = "Date of birth is required";
    else if (!validateDate(profileData.dob.trim())) errors.dob = "Invalid date";
    if (!profileData.mobile.trim()) errors.mobile = "Mobile number is required";
    else if (!validateMobile(profileData.mobile.trim())) errors.mobile = "Mobile number must be 10 digits";
    if (!profileData.email.trim()) errors.email = "Email is required";
    else if (!validateEmail(profileData.email.trim())) errors.email = "Invalid email format";
    if (!profileData.address.trim()) errors.address = "Address is required";
    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const handleProfileSubmit = (e) => {
    e.preventDefault();
    if (validateProfileForm()) {
      alert("Profile updated successfully!");
      setActiveOverlay(null);
    }
  };

  const openTransferOverlay = () => {
    setActiveOverlay("transfer");
    setTransferStep(1);
    setAccountNumber("");
    setIfscCode("");
    setAccountHolderName("");
    setOtp("");
    setOtpError("");
  };
  const openTransactionOverlay = () => setActiveOverlay("transactions");
  const openProfileOverlay = () => {
    setActiveOverlay("profile");
    setProfileData({
      firstName: "", middleName: "", lastName: "", dob: "", mobile: "", email: "", address: "",
    });
    setProfileErrors({});
  };
  const closeOverlay = () => setActiveOverlay(null);

  return (
    <>
      <div className="dashboard-narrow">
        <header className="header-row">
          <div>
            <h2>Overview</h2>
            <span className="welcome-msg">Welcome back, Oleg! 👋</span>
          </div>
          <div className="header-actions">
            <img
              src={profileIcon}
              alt="Profile"
              className="profile-pic"
              onClick={openProfileOverlay}
              style={{ cursor: "pointer" }}
              tabIndex={0}
              role="button"
              onKeyDown={(e) => e.key === "Enter" && openProfileOverlay()}
            />
          </div>
        </header>

        <div className="dashboard-toprow">
          <section className="current-balance-card">
            <div className="cbg-gradient"></div>
            <div className="card-details">
              <div className="cbg-title">Current Balance</div>
              <div className="cbg-amount">${balance.amount}</div>
              <div className="widget-title">Account Number</div>
              <div className="cbg-accountnum">**** **** **** 1234</div>
            </div>
          </section>
        </div>

        <div className="dashboard-mainrow">
          {/* Transactions Card */}
          <section
            className="transactions-card"
            tabIndex={0}
            role="button"
            onKeyDown={(e) => e.key === "Enter" && openTransactionOverlay()}
            aria-label="View transaction history"
            style={{ cursor: "pointer" }}
          >
            <div className="widget-title">Transactions</div>
            <div className="txn-list" role="list">
              {transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="widget-listitem"
                  role="listitem"
                  tabIndex={0}
                  onClick={openTransactionOverlay}
                  onKeyDown={(e) => e.key === "Enter" && openTransactionOverlay()}
                  aria-label={`Transaction with ${txn.accountName}, amount ${
                    txn.amount < 0 ? `debited $${Math.abs(txn.amount)}` : `credited $${txn.amount}`
                  }`}
                >
                  <span className={`txn-arrow ${txn.amount < 0 ? "debit" : "credit"}`}>
                    {txn.amount < 0 ? "↗" : "↙"}
                  </span>
                  <span className="txn-merchant">{txn.accountName}</span>
                  <span className={`txn-amount ${txn.amount < 0 ? "debit" : "credit"}`}>
                    {txn.amount < 0 ? `-$${Math.abs(txn.amount)}` : `+$${txn.amount}`}
                  </span>
                  <span className="txn-date">{new Date(txn.date).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Fund Transfer Card */}
          <section className="transfer-card" aria-label="Fund Transfer">
            <div className="widget-title">Fund Transfer</div>
            <form onClick={(e) => e.stopPropagation()} className="transfer-icon-wrapper">
              <img
                src={transferIcon}
                className="cbg-tranferlogo"
                alt="Transfer"
                onClick={openTransferOverlay}
                style={{ cursor: "pointer" }}
                tabIndex={0}
                role="button"
                onKeyDown={(e) => e.key === "Enter" && openTransferOverlay()}
              />
            </form>
          </section>

          {/* Conversion Card - no graph */}
          <section className="conversion-card" aria-label="Current Market Rates">
            <div className="widget-title">Today's Market Rates (INR)</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {Object.entries(marketRatesToday).map(([key, price]) => (
                <div key={key}><strong>{key}:</strong> ₹{price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Fund Transfer Overlay (unchanged) */}
      {activeOverlay === "transfer" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transferTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            {transferStep === 1 && (
              <>
                <h3 id="transferTitle">Fund Transfer</h3>
                <form onSubmit={handleTransferDetailsSubmit} className="transfer-form" noValidate>
                  <label htmlFor="accountNumber">Account Number:</label>
                  <input type="text" id="accountNumber" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} maxLength={12} placeholder="Enter 12-digit account number" pattern="\d{12}" title="Exactly 12 digits" required inputMode="numeric" autoComplete="off" />
                  <label htmlFor="ifscCode">IFSC Code:</label>
                  <input type="text" id="ifscCode" value={ifscCode} onChange={e => setIfscCode(e.target.value.toUpperCase())} placeholder="Enter Bank IFSC code" pattern="[A-Z0-9]+" title="Only uppercase alphabets and numbers allowed" required autoComplete="off" style={{ textTransform: 'uppercase' }} />
                  <label htmlFor="accountHolderName">Account Holder Name:</label>
                  <input type="text" id="accountHolderName" value={accountHolderName} onChange={e => setAccountHolderName(e.target.value)} placeholder="Alphabets only" pattern="[A-Za-z\s]+" title="Only alphabets allowed" required autoComplete="off" />
                  <button type="submit" className="active-btn" ref={activeButtonRef}>Transfer</button>
                </form>
              </>
            )}
            {transferStep === 2 && (
              <>
                <h3>Enter OTP</h3>
                <form onSubmit={handleOtpSubmit} className="transfer-form" noValidate >
                  <label htmlFor="otp">OTP:</label>
                  <input type="text" id="otp" value={otp} onChange={e => setOtp(e.target.value)} maxLength={6} placeholder="6-digit OTP" pattern="\d{6}" title="6-digit number" required inputMode="numeric" autoComplete="off" />
                  {otpError && <div className="error-text" role="alert">{otpError}</div>}
                  <button type="submit" className="active-btn" ref={activeButtonRef}>Verify OTP</button>
                </form>
              </>
            )}
            {transferStep === 3 && (
              <div className="success-popup">
                <h3>Success!</h3>
                <p>Fund is transferred successfully.</p>
                <button className="active-btn" onClick={closeOverlay}>Close</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transaction Overlay (unchanged except Download button) */}
      {activeOverlay === "transactions" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transactionTitle">
          <div className="overlay-content transaction-overlay" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="transactionTitle">Transaction History</h3>

            <div className="transaction-filters" role="region" aria-label="Transaction filters">
              <label htmlFor="selectMonths">Last:
                <select id="selectMonths" value={selectedMonths} onChange={e => { setSelectedMonths(e.target.value); setFromDate(""); setToDate(""); }}>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                  <option value="9">9 Months</option>
                  <option value="12">12 Months</option>
                </select>
              </label>
              <label htmlFor="fromDate">From:
                <input type="date" id="fromDate" value={fromDate} max={toDate || undefined} onChange={e => { setFromDate(e.target.value); setSelectedMonths(""); }} />
              </label>
              <label htmlFor="toDate">To:
                <input type="date" id="toDate" value={toDate} min={fromDate || undefined} max={new Date().toISOString().split("T")[0]} onChange={e => { setToDate(e.target.value); setSelectedMonths(""); }} />
              </label>
              <button className="active-btn" onClick={downloadCSV}>Download Report</button>
            </div>

            <div className="transaction-table" role="table" aria-label="Transaction history table" style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1.5fr 1.5fr 1fr 1fr", gap: "12px", alignItems: "center" }}>
              <div role="row" className="transaction-row header" style={{ fontWeight: "bold", borderBottom: "2px solid var(--purple)" }}>
                <div role="columnheader" className="transaction-cell">Date</div>
                <div role="columnheader" className="transaction-cell">Transaction ID</div>
                <div role="columnheader" className="transaction-cell">Account Number</div>
                <div role="columnheader" className="transaction-cell">Account Name</div>
                <div role="columnheader" className="transaction-cell">Type</div>
                <div role="columnheader" className="transaction-cell">Amount</div>
              </div>
              {filteredTransactions.length ? filteredTransactions.map(txn => (
                <div role="row" className="transaction-row" key={txn.id} style={{ borderBottom: "1px solid #ddd" }}>
                  <div role="cell" className="transaction-cell">{new Date(txn.date).toLocaleDateString()}</div>
                  <div role="cell" className="transaction-cell">{txn.id}</div>
                  <div role="cell" className="transaction-cell">{txn.accountNumber}</div>
                  <div role="cell" className="transaction-cell">{txn.accountName}</div>
                  <div role="cell" className="transaction-cell">{txn.amount < 0 ? "Debit" : "Credit"}</div>
                  <div role="cell" className={`transaction-cell ${txn.amount < 0 ? "debit" : "credit"}`}>
                    {txn.amount < 0 ? `-$${Math.abs(txn.amount).toFixed(2)}` : `+$${txn.amount.toFixed(2)}`}
                  </div>
                </div>
              )) : (
                <div role="row" className="transaction-row no-data" style={{ gridColumn: "1 / -1", textAlign: "center" }}>
                  <div role="cell" className="transaction-cell" colSpan="6">No transactions found.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile Update Overlay (unchanged) */}
      {activeOverlay === "profile" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="profileTitle">
          <div className="overlay-content" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="profileTitle">Update Profile</h3>
            <form onSubmit={handleProfileSubmit} noValidate>
              <label htmlFor="firstName">First Name:</label>
              <input type="text" id="firstName" name="firstName" value={profileData.firstName} onChange={handleProfileInputChange} placeholder="First Name" required />
              {profileErrors.firstName && <div className="error-text" role="alert">{profileErrors.firstName}</div>}

              <label htmlFor="middleName">Middle Name:</label>
              <input type="text" id="middleName" name="middleName" value={profileData.middleName} onChange={handleProfileInputChange} placeholder="Middle Name" />
              {profileErrors.middleName && <div className="error-text" role="alert">{profileErrors.middleName}</div>}

              <label htmlFor="lastName">Last Name:</label>
              <input type="text" id="lastName" name="lastName" value={profileData.lastName} onChange={handleProfileInputChange} placeholder="Last Name" required />
              {profileErrors.lastName && <div className="error-text" role="alert">{profileErrors.lastName}</div>}

              <label htmlFor="dob">Date of Birth:</label>
              <input type="date" id="dob" name="dob" value={profileData.dob} onChange={handleProfileInputChange} required max={new Date().toISOString().split("T")[0]} />
              {profileErrors.dob && <div className="error-text" role="alert">{profileErrors.dob}</div>}

              <label htmlFor="mobile">Mobile:</label>
              <input type="tel" id="mobile" name="mobile" value={profileData.mobile} onChange={handleProfileInputChange} placeholder="10 digit mobile number" pattern="\d{10}" inputMode="numeric" required />
              {profileErrors.mobile && <div className="error-text" role="alert">{profileErrors.mobile}</div>}

              <label htmlFor="email">Email:</label>
              <input type="email" id="email" name="email" value={profileData.email} onChange={handleProfileInputChange} placeholder="Email address" required />
              {profileErrors.email && <div className="error-text" role="alert">{profileErrors.email}</div>}

              <label htmlFor="address">Address:</label>
              <textarea id="address" name="address" value={profileData.address} onChange={handleProfileInputChange} placeholder="Address" rows="3" required />
              {profileErrors.address && <div className="error-text" role="alert">{profileErrors.address}</div>}

              <button type="submit" className="active-btn" ref={profileActiveButtonRef}>Update Profile</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
