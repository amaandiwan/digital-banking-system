import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";
import { fetchMarketRates, getLastUpdateTime } from "../services/marketRateService";
import "./Dashboard.css";
import profileIcon from "../images/profile-icon.png";
import transferIcon from "../images/transfer-icon.png";

export default function Dashboard() {
  const navigate = useNavigate();

  // Get data from localStorage
  const [customerName, setCustomerName] = useState("");
  const [balance, setBalance] = useState({ amount: "0.00" });
  const [accountInfo, setAccountInfo] = useState({
    accountNumber: "",
    customerId: "",
    panCard: "",
    aadharCard: "",
    bankBranch: "",
    ifscCode: "",
  });

  // Market rates state
  const [marketRates, setMarketRates] = useState({
    Gold: 123549,
    Silver: 1515,
    USD: 83.5,
    EUR: 90.2,
  });
  const [lastUpdate, setLastUpdate] = useState("");
  const [loadingRates, setLoadingRates] = useState(false);

  const [transactions] = useState([
    { id: 1, accountNumber: "123456789012", accountName: "John Doe", amount: -5.3, date: "2025-07-12T09:34:00" },
    { id: 2, accountNumber: "987654321098", accountName: "Jane Smith", amount: 135, date: "2025-05-11T21:34:00" },
    { id: 3, accountNumber: "123450987654", accountName: "Alice Johnson", amount: 250, date: "2025-04-11T18:08:00" },
  ]);

  const [activeOverlay, setActiveOverlay] = useState(null);

  // Transfer states
  const [transferStep, setTransferStep] = useState(1);
  const [transferAccountNumber, setTransferAccountNumber] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const activeButtonRef = useRef(null);

  // Transaction filter states
  const [filterType, setFilterType] = useState("predefined");
  const [predefinedDuration, setPredefinedDuration] = useState("last3");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filteredTransactions, setFilteredTransactions] = useState(transactions);

  // Profile states
  const [profileData, setProfileData] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    dob: "",
    mobile: "",
    email: "",
    address: "",
    aadharCard: "",
    panCard: "",
  });

  const [profileErrors, setProfileErrors] = useState({});
  const profileActiveButtonRef = useRef(null);

  // Load data from localStorage on component mount
  useEffect(() => {
    console.log("📦 Loading data from localStorage...");

    const storedCustomerName = localStorage.getItem("customerName") || "Guest";
    const storedCustomerId = localStorage.getItem("customerId") || "";
    const storedEmail = localStorage.getItem("customerEmail") || "";
    const storedMobile = localStorage.getItem("customerMobile") || "";
    
    // Get first account details
    const storedAccountId = localStorage.getItem("accountId") || "";
    const storedBalance = localStorage.getItem("balance") || "0.00";
    const storedAccountStatus = localStorage.getItem("accountStatus") || "";
    const storedBranchName = localStorage.getItem("branchName") || "";
    const storedIfscCode = localStorage.getItem("ifscCode") || "";

    console.log("✅ Customer Name:", storedCustomerName);
    console.log("✅ Customer ID:", storedCustomerId);
    console.log("✅ Account ID:", storedAccountId);
    console.log("✅ Balance:", storedBalance);
    console.log("✅ Account Status:", storedAccountStatus);

    setCustomerName(storedCustomerName);
    setBalance({ amount: parseFloat(storedBalance).toFixed(2) });
    
    setAccountInfo({
      accountNumber: storedAccountId,
      customerId: storedCustomerId,
      panCard: "ABCDE1234F",
      aadharCard: "1234 5678 9012",
      bankBranch: storedBranchName,
      ifscCode: storedIfscCode,
    });

    setProfileData({
      firstName: "",
      middleName: "",
      lastName: "",
      dob: "",
      mobile: storedMobile,
      email: storedEmail,
      address: "",
      aadharCard: "1234 5678 9012",
      panCard: "ABCDE1234F",
    });
  }, []);

  // Fetch market rates on component mount
  useEffect(() => {
    fetchRates();
  }, []);

  // Function to fetch market rates
  const fetchRates = async () => {
    setLoadingRates(true);
    try {
      console.log("🔄 Refreshing market rates...");
      const rates = await fetchMarketRates();
      setMarketRates(rates);
      setLastUpdate(getLastUpdateTime());
      console.log("✅ Market rates updated successfully");
    } catch (error) {
      console.error("❌ Failed to fetch market rates:", error);
    } finally {
      setLoadingRates(false);
    }
  };

  // Validation helpers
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
    if (!validateAccountNumber(transferAccountNumber)) {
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

  // Filter transactions
  const filterTransactions = useCallback(() => {
    let filtered = [...transactions];

    if (filterType === "custom" && fromDate && toDate) {
      const fromD = new Date(fromDate);
      const toD = new Date(toDate);
      filtered = filtered.filter(t => {
        const tDate = new Date(t.date);
        return tDate >= fromD && tDate <= toD;
      });
    } else if (filterType === "predefined") {
      let startDate = null;
      const today = new Date();
      switch (predefinedDuration) {
        case "yesterday":
          startDate = new Date(today);
          startDate.setDate(today.getDate() - 1);
          filtered = filtered.filter(t => {
            const tDate = new Date(t.date);
            return tDate.toDateString() === startDate.toDateString();
          });
          break;
        case "week":
          startDate = new Date(today);
          startDate.setDate(today.getDate() - 7);
          filtered = filtered.filter(t => new Date(t.date) >= startDate);
          break;
        case "lastMonth":
          startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
          const endLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
          filtered = filtered.filter(t => {
            const tDate = new Date(t.date);
            return tDate >= startDate && tDate <= endLastMonth;
          });
          break;
        case "last3":
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 3);
          filtered = filtered.filter(t => new Date(t.date) >= startDate);
          break;
        case "last6":
          startDate = new Date(today);
          startDate.setMonth(today.getMonth() - 6);
          filtered = filtered.filter(t => new Date(t.date) >= startDate);
          break;
        case "last12":
          startDate = new Date(today);
          startDate.setFullYear(today.getFullYear() - 1);
          filtered = filtered.filter(t => new Date(t.date) >= startDate);
          break;
        default:
          break;
      }
    }

    setFilteredTransactions(filtered);
  }, [filterType, predefinedDuration, fromDate, toDate, transactions]);

  useEffect(() => {
    filterTransactions();
  }, [filterType, predefinedDuration, fromDate, toDate, filterTransactions]);

  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
  };

  const validateProfileForm = () => {
    const errors = {};
    if (!profileData.firstName.trim()) errors.firstName = "First name is required";
    else if (!validateAlphabets(profileData.firstName.trim())) errors.firstName = "Only alphabets allowed";
    if (profileData.middleName.trim() && !validateAlphabets(profileData.middleName.trim())) errors.middleName = "Only alphabets allowed";
    if (!profileData.lastName.trim()) errors.lastName = "Last name is required";
    else if (!validateAlphabets(profileData.lastName.trim())) errors.lastName = "Only alphabets allowed";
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
    setTransferAccountNumber("");
    setIfscCode("");
    setAccountHolderName("");
    setOtp("");
    setOtpError("");
  };

  const openTransactionOverlay = () => setActiveOverlay("transactions");
  const openProfileOverlay = () => setActiveOverlay("profile");
  const closeOverlay = () => setActiveOverlay(null);

  const handleLogout = () => {
    console.log("🚪 Logging out...");
    localStorage.clear();
    console.log("✅ localStorage cleared");
    navigate("/");
  };

  const detailsFields = [
    { label: "Account Number", value: accountInfo.accountNumber },
    { label: "Customer ID", value: accountInfo.customerId },
    { label: "Bank Branch Name", value: accountInfo.bankBranch },
    { label: "IFSC Code", value: accountInfo.ifscCode },
  ];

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

  return (
    <>
      <div className="dashboard-narrow">
        <header className="header-row">
          <div>
            <h2>Overview</h2>
            <span className="welcome-msg">Welcome back, {customerName}! 👋</span>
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
            <button
              className="logout-btn"
              onClick={handleLogout}
              style={{
                marginLeft: "1rem",
                padding: "0.5rem 1rem",
                background: "#f96c0f",
                color: "#fff",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                fontWeight: "600",
              }}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="dashboard-toprow" style={{ gap: 20 }}>
          {/* Current Balance */}
          <section
            className="current-balance-card"
            onClick={() => setActiveOverlay("details")}
            tabIndex={0}
          >
            <div className="cbg-gradient" style={{ pointerEvents: "none" }}></div>
            <div className="card-details">
              <div className="cbg-title">Current Balance</div>
              <div className="cbg-amount">₹{balance.amount}</div>
            </div>
          </section>

          {/* Customer Details */}
          <section
            className="customer-detail-card"
            onClick={() => setActiveOverlay("details")}
            tabIndex={0}
            role="button"
            aria-label="View account and customer details"
            style={{
              cursor: "pointer",
              flex: 1,
              background: "#EBE0FF",
              borderRadius: "24px",
              padding: "28px",
              boxShadow: "0 2px 18px 0 rgba(110,96,255,.10)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              fontWeight: "bold",
              color: "#7453D0",
              fontSize: "1.1rem",
            }}
          >
            Bank Branch Details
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
                  aria-label={`Transaction with ${txn.accountName}, amount ${txn.amount < 0 ? `debited ₹${Math.abs(txn.amount)}` : `credited ₹${txn.amount}`}`}
                >
                  <span className={`txn-arrow ${txn.amount < 0 ? "debit" : "credit"}`}>{txn.amount < 0 ? "↗" : "↙"}</span>
                  <span className="txn-merchant">{txn.accountName}</span>
                  <span className={`txn-amount ${txn.amount < 0 ? "debit" : "credit"}`}>
                    {txn.amount < 0 ? `-₹${Math.abs(txn.amount)}` : `+₹${txn.amount}`}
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

          {/* Today's Market Rates Card - UPDATED */}
          <section className="conversion-card" aria-label="Current Market Rates">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div className="widget-title">Today's Market Rates (INR)</div>
              <button
                onClick={fetchRates}
                disabled={loadingRates}
                style={{
                  background: "none",
                  border: "1px solid #692483",
                  borderRadius: "5px",
                  padding: "4px 8px",
                  cursor: loadingRates ? "not-allowed" : "pointer",
                  color: "#692483",
                  fontWeight: "600",
                  fontSize: "12px",
                  transition: "all 0.2s ease",
                  opacity: loadingRates ? 0.6 : 1,
                }}
                title="Refresh market rates"
                aria-label="Refresh market rates"
              >
                <span style={{ 
                  display: "inline-block", 
                  animation: loadingRates ? "spin 1s linear infinite" : "none" 
                }}>
                  ↻
                </span>
              </button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {Object.entries(marketRates).map(([key, price]) => (
                <div key={key}>
                  <strong>{key}:</strong> ₹{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              ))}
            </div>
            
            {lastUpdate && (
              <div style={{ marginTop: "12px", fontSize: "11px", color: "#888", fontStyle: "italic" }}>
                Last updated: {lastUpdate}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Account & Customer Details Overlay */}
      {activeOverlay === "details" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="detailsTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="detailsTitle">Account & Customer Details</h3>
            <div style={{ marginTop: 32, display: "flex", flexDirection: "column", gap: 18 }}>
              {detailsFields.map(({ label, value }) => (
                <div key={label}>
                  <label style={{ fontWeight: "bold", display: "block", marginBottom: 6 }}>{label}:</label>
                  <input
                    type="text"
                    readOnly
                    value={value}
                    style={{
                      width: "100%",
                      padding: 10,
                      borderRadius: 8,
                      border: "1px solid #ccc",
                      backgroundColor: "#f7f7fa",
                      outline: "none",
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Transfer Overlay */}
      {activeOverlay === "transfer" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transferTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            {transferStep === 1 && (
              <>
                <h3 id="transferTitle">Fund Transfer</h3>
                <form onSubmit={handleTransferDetailsSubmit} className="transfer-form" noValidate>
                  <label htmlFor="accountNumber">Account Number:</label>
                  <input
                    type="text"
                    id="accountNumber"
                    value={transferAccountNumber}
                    onChange={(e) => setTransferAccountNumber(e.target.value)}
                    maxLength={12}
                    placeholder="Enter 12-digit account number"
                    pattern="\d{12}"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                  />
                  <label htmlFor="ifscCode">IFSC Code:</label>
                  <input
                    type="text"
                    id="ifscCode"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="Enter Bank IFSC code"
                    pattern="[A-Z0-9]+"
                    title="Only uppercase alphabets and numbers allowed"
                    required
                    autoComplete="off"
                    style={{ textTransform: "uppercase" }}
                  />
                  <label htmlFor="accountHolderName">Account Holder Name:</label>
                  <input
                    type="text"
                    id="accountHolderName"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    placeholder="Alphabets only"
                    pattern="[A-Za-z\s]+"
                    title="Only alphabets allowed"
                    required
                    autoComplete="off"
                  />
                  <button type="submit" className="active-btn" ref={activeButtonRef}>Transfer</button>
                </form>
              </>
            )}
            {transferStep === 2 && (
              <>
                <h3>Enter OTP</h3>
                <form onSubmit={handleOtpSubmit} className="transfer-form" noValidate>
                  <label htmlFor="otp">OTP:</label>
                  <input
                    type="text"
                    id="otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                    placeholder="6-digit OTP"
                    pattern="\d{6}"
                    title="6-digit number"
                    required
                    inputMode="numeric"
                    autoComplete="off"
                  />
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

      {/* Transaction History Overlay */}
      {activeOverlay === "transactions" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transactionTitle">
          <div className="overlay-content transaction-overlay" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="transactionTitle">Transaction History</h3>

            <fieldset className="transaction-filters" role="region" aria-label="Transaction filters">
              <legend>Filter Options:</legend>
              <label>
                <input
                  type="radio"
                  name="filterType"
                  value="predefined"
                  checked={filterType === "predefined"}
                  onChange={() => {
                    setFilterType("predefined");
                    setFromDate("");
                    setToDate("");
                    setPredefinedDuration("last3");
                  }}
                />
                Predefined Duration
              </label>

              <label>
                <input
                  type="radio"
                  name="filterType"
                  value="custom"
                  checked={filterType === "custom"}
                  onChange={() => {
                    setFilterType("custom");
                    setPredefinedDuration("");
                  }}
                />
                Custom Duration
              </label>

              {filterType === "predefined" && (
                <select
                  aria-label="Select predefined duration"
                  value={predefinedDuration}
                  onChange={e => setPredefinedDuration(e.target.value)}
                >
                  <option value="yesterday">Yesterday</option>
                  <option value="week">Last 7 Days</option>
                  <option value="lastMonth">Last Month</option>
                  <option value="last3">Last 3 Months</option>
                  <option value="last6">Last 6 Months</option>
                  <option value="last12">Last 12 Months</option>
                </select>
              )}

              {filterType === "custom" && (
                <>
                  <label htmlFor="fromDate">From:</label>
                  <input
                    type="date"
                    id="fromDate"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(e) => setFromDate(e.target.value)}
                  />

                  <label htmlFor="toDate">To:</label>
                  <input
                    type="date"
                    id="toDate"
                    value={toDate}
                    min={fromDate || undefined}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </>
              )}

              <button className="active-btn" onClick={downloadCSV} type="button">
                Download Report
              </button>
            </fieldset>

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
                    {txn.amount < 0 ? `-₹${Math.abs(txn.amount).toFixed(2)}` : `+₹${txn.amount.toFixed(2)}`}
                  </div>
                </div>
              )) : (
                <div role="row" className="transaction-row no-data" style={{ gridColumn: "1 / -1", textAlign: "center" }}>
                  <div role="cell" className="transaction-cell">No transactions found.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile Update Overlay */}
      {activeOverlay === "profile" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="profileTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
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

              <label htmlFor="aadharCardReadonly">Aadhar Card Number (read-only):</label>
              <input id="aadharCardReadonly" type="text" value={profileData.aadharCard} readOnly />

              <label htmlFor="panCardReadonly">PAN Card Number (read-only):</label>
              <input id="panCardReadonly" type="text" value={profileData.panCard} readOnly />

              <button type="submit" className="active-btn" ref={profileActiveButtonRef}>
                Update Profile
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
