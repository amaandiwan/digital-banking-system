// src/pages/Dashboard.jsx

import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";
import { fetchMarketRates, getLastUpdateTime } from "../services/marketRateService";
import { getCustomerById, updateCustomer } from "../services/customerService";
import { getAccountById } from "../services/accountService";
import { getTransactionsByAccountId, performTransfer } from "../services/transactionService";
import { requestOtp, verifyOtp } from "../services/verificationService";
import "./Dashboard.css";
import profileIcon from "../images/profile-icon.png";
import transferIcon from "../images/transfer-icon.png";

export default function Dashboard() {
  const navigate = useNavigate();

  // State management
  const [customerName, setCustomerName] = useState("");
  const [balance, setBalance] = useState({ amount: "0.00" });
  const [accountStatus, setAccountStatus] = useState("OPEN");
  const [accountInfo, setAccountInfo] = useState({
    accountNumber: "",
    customerId: "",
    panCard: "",
    aadharCard: "",
    bankBranch: "",
    ifscCode: "",
    accountType: "",
    dailyLimit: 0,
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

  const [transactions, setTransactions] = useState([]);
  const [activeOverlay, setActiveOverlay] = useState(null);

  // Transfer states
  const [transferStep, setTransferStep] = useState(1);
  const [transferData, setTransferData] = useState({
    toAccountId: "",
    toIfscCode: "",
    amount: "",
    message: "",
  });
  const [transferErrors, setTransferErrors] = useState({});
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpTimer, setOtpTimer] = useState(59);
  const [canResendOtp, setCanResendOtp] = useState(false);
  const [transactionResult, setTransactionResult] = useState(null);
  const activeButtonRef = useRef(null);

  // Transaction filter states
  const [filterType, setFilterType] = useState("predefined");
  const [predefinedDuration, setPredefinedDuration] = useState("last3");
  const [customDate, setCustomDate] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Profile states
  const [profileData, setProfileData] = useState({
    customerId: "",
    title: "",
    firstName: "",
    middleName: "",
    lastName: "",
    dob: "",
    mobile: "",
    email: "",
    address: "",
    aadharCard: "",
    panCard: "",
    indianCitizen: true,
    password: "",
    nomineePresent: "",
    nomineeRelation: "",
    nomineeName: "",
    nomineeContact: "",
    customerCreationDate: "",
    customerUpdationTimestamp: "",
    fullName: "",
  });

  const [profileErrors, setProfileErrors] = useState({});
  const profileActiveButtonRef = useRef(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Function to fetch account details
  const fetchAccountDetails = async (accountId) => {
    try {
      console.log("🔄 Fetching account details...");
      const data = await getAccountById(accountId);
      console.log("✅ Account details fetched:", data);

      setBalance({ amount: parseFloat(data.balance).toFixed(2) });
      setAccountStatus(data.accountStatus);
      
      setAccountInfo({
        accountNumber: data.accountId,
        customerId: data.customerId,
        panCard: accountInfo.panCard,
        aadharCard: accountInfo.aadharCard,
        bankBranch: data.branchName,
        ifscCode: data.ifscCode,
        accountType: data.accountType,
        dailyLimit: data.dailyLimit,
      });

      // Check account status restrictions
      if (data.accountStatus === "CLOSED") {
        alert("Your account is closed. Limited functionality available.");
      } else if (data.accountStatus === "HOLD") {
        alert("Your account is on hold. Transfer and update operations are restricted.");
      }

    } catch (error) {
      console.error("❌ Failed to fetch account details:", error);
      alert(`Failed to fetch account details: ${error.message}`);
    }
  };

  // Function to refresh balance
  const refreshBalance = async () => {
    const accountId = localStorage.getItem("accountId");
    if (!accountId) return;

    setLoadingBalance(true);
    try {
      console.log("🔄 Refreshing balance...");
      const data = await getAccountById(accountId);
      console.log("✅ Balance refreshed:", data.balance);

      setBalance({ amount: parseFloat(data.balance).toFixed(2) });
      setAccountStatus(data.accountStatus);
      
    } catch (error) {
      console.error("❌ Failed to refresh balance:", error);
      alert(`Failed to refresh balance: ${error.message}`);
    } finally {
      setLoadingBalance(false);
    }
  };

  // Function to fetch transactions
  const fetchTransactions = async (accountId, params = {}) => {
    try {
      console.log("🔄 Fetching transactions...");
      const data = await getTransactionsByAccountId(accountId, params);
      console.log("✅ Transactions fetched:", data);

      setTransactions(data.transactions || []);
      setFilteredTransactions(data.transactions || []);
      
    } catch (error) {
      console.error("❌ Failed to fetch transactions:", error);
      alert(`Failed to fetch transactions: ${error.message}`);
    }
  };

  // Function to fetch customer profile
  const fetchCustomerProfile = async () => {
    const customerId = localStorage.getItem("customerId");
    if (!customerId) return;

    setLoadingProfile(true);
    try {
      console.log("🔄 Fetching customer profile...");
      const data = await getCustomerById(customerId);
      console.log("✅ Customer profile fetched:", data);

      setProfileData({
        customerId: data.customerId,
        title: data.title,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        dob: data.dob,
        mobile: data.mobile,
        email: data.email,
        address: data.address,
        aadharCard: data.aadhar,
        panCard: data.pan,
        indianCitizen: data.indianCitizen,
        password: data.password,
        nomineePresent: data.nomineePresent,
        nomineeRelation: data.nomineeRelation,
        nomineeName: data.nomineeName,
        nomineeContact: data.nomineeContact,
        customerCreationDate: data.customerCreationDate,
        customerUpdationTimestamp: data.customerUpdationTimestamp,
        fullName: data.fullName,
      });
      
      setCustomerName(data.fullName);
      
    } catch (error) {
      console.error("❌ Failed to fetch customer profile:", error);
      alert(`Failed to fetch customer profile: ${error.message}`);
    } finally {
      setLoadingProfile(false);
    }
  };

  // Function to update customer profile
  const updateCustomerProfile = async (profilePayload) => {
    const customerId = localStorage.getItem("customerId");
    if (!customerId) return;

    // Check if account is on HOLD
    if (accountStatus === "HOLD") {
      alert("Account is on hold. Update customer operation cannot be done.");
      return;
    }

    try {
      console.log("🔄 Updating customer profile...");
      const data = await updateCustomer(customerId, profilePayload);
      console.log("✅ Customer profile updated:", data);

      setProfileData({
        customerId: data.customerId,
        title: data.title,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        dob: data.dob,
        mobile: data.mobile,
        email: data.email,
        address: data.address,
        aadharCard: data.aadhar,
        panCard: data.pan,
        indianCitizen: data.indianCitizen,
        password: data.password,
        nomineePresent: data.nomineePresent,
        nomineeRelation: data.nomineeRelation,
        nomineeName: data.nomineeName,
        nomineeContact: data.nomineeContact,
        customerCreationDate: data.customerCreationDate,
        customerUpdationTimestamp: data.customerUpdationTimestamp,
        fullName: data.fullName,
      });
      
      setCustomerName(data.fullName);
      alert("Customer details updated successfully!");
      setActiveOverlay(null);
      
    } catch (error) {
      console.error("❌ Failed to update customer profile:", error);
      alert(`Failed to update customer profile: ${error.message}`);
    }
  };

  // Function to perform fund transfer
  const performFundTransfer = async () => {
    const accountId = localStorage.getItem("accountId");
    
    if (!accountId) return;

    try {
      console.log("🔄 Performing fund transfer...");
      const payload = {
        fromAccountId: accountId,
        toAccountId: transferData.toAccountId,
        fromIfscCode: accountInfo.ifscCode,
        toIfscCode: transferData.toIfscCode,
        amount: parseFloat(transferData.amount),
        message: transferData.message,
      };

      const data = await performTransfer(payload);
      console.log("✅ Transfer completed:", data);

      setTransactionResult(data);
      setTransferStep(3);
      
      // Refresh balance and transactions
      refreshBalance();
      
      const today = new Date();
      const threeMonthsAgo = new Date(today);
      threeMonthsAgo.setMonth(today.getMonth() - 3);
      
      fetchTransactions(accountId, {
        fromDate: threeMonthsAgo.toISOString().split('T')[0],
        tillDate: today.toISOString().split('T')[0],
      });
      
    } catch (error) {
      console.error("❌ Failed to perform transfer:", error);
      alert(`Failed to perform transfer: ${error.message}`);
    }
  };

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

  // Load initial data from localStorage on component mount
  useEffect(() => {
    console.log("📦 Loading data from localStorage...");

    const storedCustomerName = localStorage.getItem("customerName") || "Guest";
    const storedCustomerId = localStorage.getItem("customerId") || "";
    const storedAccountId = localStorage.getItem("accountId") || "";

    console.log("✅ Customer Name:", storedCustomerName);
    console.log("✅ Customer ID:", storedCustomerId);
    console.log("✅ Account ID:", storedAccountId);

    setCustomerName(storedCustomerName);
    
    setAccountInfo(prev => ({
      ...prev,
      accountNumber: storedAccountId,
      customerId: storedCustomerId,
    }));

    // Fetch account details
    if (storedAccountId) {
      fetchAccountDetails(storedAccountId);
    }

    // Fetch transactions on load with default filter (last 3 months)
    if (storedAccountId) {
      const today = new Date();
      const threeMonthsAgo = new Date(today);
      threeMonthsAgo.setMonth(today.getMonth() - 3);
      
      fetchTransactions(storedAccountId, {
        fromDate: threeMonthsAgo.toISOString().split('T')[0],
        tillDate: today.toISOString().split('T')[0],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  // Fetch market rates on component mount
  useEffect(() => {
    fetchRates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // OTP timer effect
  useEffect(() => {
    let interval = null;
    if (transferStep === 2 && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer((prev) => {
          if (prev <= 1) {
            setCanResendOtp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [transferStep, otpTimer]);

  // Validation helpers
  const validateAccountNumber = (num) => /^\d{10}$/.test(num);
  const validateIfscCode = (code) => /^[A-Z0-9]{11}$/.test(code);
  const validateAmount = (amt) => {
    const num = parseFloat(amt);
    return !isNaN(num) && num > 0 && num <= 500000;
  };
  const validateMessage = (msg) => msg.length > 0 && msg.length <= 50;
  const validateAlphabets = (text) => /^[a-zA-Z\s]+$/.test(text);
  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const validateMobile = (mobile) => /^\d{10}$/.test(mobile);
  const validateDate = (dateStr) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
  };

  // Handle transfer form input change
  const handleTransferInputChange = (e) => {
    const { name, value } = e.target;
    
    // Specific validation for each field
    if (name === "toAccountId") {
      // Only allow numbers, max 10 digits
      if (value.length <= 10 && /^\d*$/.test(value)) {
        setTransferData((prev) => ({ ...prev, [name]: value }));
      }
    } else if (name === "toIfscCode") {
      // Only allow alphanumeric, max 11 characters, convert to uppercase
      if (value.length <= 11 && /^[A-Z0-9]*$/.test(value.toUpperCase())) {
        setTransferData((prev) => ({ ...prev, [name]: value.toUpperCase() }));
      }
    } else if (name === "amount") {
      // Only allow decimal numbers
      if (/^\d*\.?\d*$/.test(value)) {
        setTransferData((prev) => ({ ...prev, [name]: value }));
      }
    } else if (name === "message") {
      // Max 50 characters
      if (value.length <= 50) {
        setTransferData((prev) => ({ ...prev, [name]: value }));
      }
    }
    
    // Clear error for this field
    setTransferErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // Validate transfer form
  const validateTransferForm = () => {
    const errors = {};
    
    if (!validateAccountNumber(transferData.toAccountId)) {
      errors.toAccountId = "Account Number must be exactly 10 digits";
    }
    if (!validateIfscCode(transferData.toIfscCode)) {
      errors.toIfscCode = "IFSC Code must be exactly 11 alphanumeric characters";
    }
    if (!validateAmount(transferData.amount)) {
      errors.amount = "Amount must be between 0 and 5,00,000";
    }
    if (!validateMessage(transferData.message)) {
      errors.message = "Message is required and must be 50 characters or less";
    }
    
    setTransferErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Check if transfer form is complete
  const isTransferFormComplete = () => {
    return (
      transferData.toAccountId.length === 10 &&
      transferData.toIfscCode.length === 11 &&
      transferData.amount &&
      parseFloat(transferData.amount) > 0 &&
      transferData.message.length > 0 &&
      transferData.message.length <= 50
    );
  };

  const handleTransferDetailsSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateTransferForm()) {
      return;
    }

    // Check if account is on HOLD or CLOSED
    if (accountStatus === "HOLD") {
      alert("Account is on hold. Transfer operation cannot be done.");
      return;
    }
    if (accountStatus === "CLOSED") {
      alert("Account is closed. Transfer operation cannot be done.");
      return;
    }

    try {
      // Request OTP
      const customerId = localStorage.getItem("customerId");
      await requestOtp({ customerId });
      
      setTransferStep(2);
      setOtpTimer(59);
      setCanResendOtp(false);
      setOtp("");
      setOtpError("");
      alert("OTP sent successfully!");
    } catch (error) {
      console.error("❌ Failed to request OTP:", error);
      alert(`Failed to request OTP: ${error.message}`);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    
    if (!otp || otp.length !== 6) {
      setOtpError("Please enter a valid 6-digit OTP");
      return;
    }

    try {
      const customerId = localStorage.getItem("customerId");
      const result = await verifyOtp({ customerId, token: otp });
      
      if (result.verified || result.success) {
        setOtpError("");
        // Perform the transfer
        await performFundTransfer();
      } else {
        setOtpError("Invalid OTP. Please try again.");
      }
    } catch (error) {
      console.error("❌ Failed to verify OTP:", error);
      setOtpError(`Invalid OTP: ${error.message}`);
    }
  };

  const handleResendOtp = async () => {
    try {
      const customerId = localStorage.getItem("customerId");
      await requestOtp({ customerId });
      
      setOtpTimer(59);
      setCanResendOtp(false);
      setOtp("");
      setOtpError("");
      alert("OTP resent successfully!");
    } catch (error) {
      console.error("❌ Failed to resend OTP:", error);
      alert(`Failed to resend OTP: ${error.message}`);
    }
  };

  // Filter transactions based on duration
  const handleDurationChange = async (duration) => {
    setPredefinedDuration(duration);
    const accountId = localStorage.getItem("accountId");
    if (!accountId) return;

    const today = new Date();
    let fromDateObj = null;

    switch (duration) {
      case "last7":
        fromDateObj = new Date(today);
        fromDateObj.setDate(today.getDate() - 7);
        break;
      case "lastMonth":
        fromDateObj = new Date(today);
        fromDateObj.setMonth(today.getMonth() - 1);
        break;
      case "last3":
        fromDateObj = new Date(today);
        fromDateObj.setMonth(today.getMonth() - 3);
        break;
      case "last6":
        fromDateObj = new Date(today);
        fromDateObj.setMonth(today.getMonth() - 6);
        break;
      case "last9":
        fromDateObj = new Date(today);
        fromDateObj.setMonth(today.getMonth() - 9);
        break;
      case "last12":
        fromDateObj = new Date(today);
        fromDateObj.setFullYear(today.getFullYear() - 1);
        break;
      default:
        return;
    }

    const fromDateStr = fromDateObj.toISOString().split('T')[0];
    const toDateStr = today.toISOString().split('T')[0];

    await fetchTransactions(accountId, {
      fromDate: fromDateStr,
      tillDate: toDateStr,
    });
  };

  // Handle custom date filter
  useEffect(() => {
    const handleCustomDateFilter = async () => {
      const accountId = localStorage.getItem("accountId");
      if (!accountId) return;

      if (filterType === "customDate" && customDate) {
        await fetchTransactions(accountId, {
          forDate: customDate,
        });
      } else if (filterType === "customDuration" && fromDate && toDate) {
        await fetchTransactions(accountId, {
          fromDate: fromDate,
          tillDate: toDate,
        });
      }
    };

    if (filterType === "customDate" && customDate) {
      handleCustomDateFilter();
    } else if (filterType === "customDuration" && fromDate && toDate) {
      handleCustomDateFilter();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customDate, fromDate, toDate, filterType]);

  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
    setProfileErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validateProfileForm = () => {
    const errors = {};
    if (!profileData.title.trim()) errors.title = "Title is required";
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
      const profilePayload = {
        customerId: profileData.customerId,
        title: profileData.title,
        firstName: profileData.firstName,
        middleName: profileData.middleName,
        lastName: profileData.lastName,
        dob: profileData.dob,
        mobile: profileData.mobile,
        email: profileData.email,
        address: profileData.address,
        pan: profileData.panCard,
        aadhar: profileData.aadharCard,
        indianCitizen: profileData.indianCitizen,
        password: profileData.password,
        nomineePresent: profileData.nomineePresent,
        nomineeRelation: profileData.nomineeRelation,
        nomineeName: profileData.nomineeName,
        nomineeContact: profileData.nomineeContact,
        customerCreationDate: profileData.customerCreationDate,
        customerUpdationTimestamp: profileData.customerUpdationTimestamp,
        fullName: `${profileData.firstName} ${profileData.middleName} ${profileData.lastName}`.replace(/\s+/g, ' ').trim(),
      };
      
      updateCustomerProfile(profilePayload);
    }
  };

  const openTransferOverlay = () => {
    // Check if account is on HOLD or CLOSED
    if (accountStatus === "HOLD") {
      alert("Account is on hold. Transfer operation cannot be done.");
      return;
    }
    if (accountStatus === "CLOSED") {
      alert("Account is closed. Transfer operation cannot be done.");
      return;
    }

    setActiveOverlay("transfer");
    setTransferStep(1);
    setTransferData({
      toAccountId: "",
      toIfscCode: "",
      amount: "",
      message: "",
    });
    setTransferErrors({});
    setOtp("");
    setOtpError("");
    setTransactionResult(null);
  };

  const openTransactionOverlay = () => setActiveOverlay("transactions");
  
  const openProfileOverlay = async () => {
    setActiveOverlay("profile");
    await fetchCustomerProfile();
  };

  const openDetailsOverlay = async () => {
    setActiveOverlay("details");
    const accountId = localStorage.getItem("accountId");
    if (accountId) {
      await fetchAccountDetails(accountId);
    }
  };

  const closeOverlay = () => {
    setActiveOverlay(null);
    setTransferStep(1);
    setOtp("");
    setOtpError("");
  };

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
    
    const header = ["Date Time", "Transaction ID", "Account Number", "Type", "Amount"];
    const rows = filteredTransactions.map((t) => [
      new Date(t.initiatedTimestamp).toLocaleString(),
      t.transactionId,
      t.transactionType === "DEBIT" ? t.toAccountId : t.fromAccountId,
      t.transactionType,
      t.amount.toFixed(2),
    ]);
    const csvContent = [header, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "transaction_report.csv");
  };

  // Pagination for transactions
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTransactions = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Get account status text
  const getAccountStatusText = () => {
    switch (accountStatus) {
      case "OPEN":
        return "Account Active";
      case "HOLD":
        return "Account Hold";
      case "CLOSED":
        return "Account Closed";
      default:
        return "";
    }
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
              tabIndex={0}
              role="button"
              onKeyDown={(e) => e.key === "Enter" && openProfileOverlay()}
            />
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <div className="dashboard-toprow">
          {/* Current Balance */}
          <section className="current-balance-card" tabIndex={0}>
            <div className="cbg-gradient"></div>
            <div className="card-details">
              <div className="balance-header">
                <div className="cbg-title">Current Balance</div>
                <button
                  onClick={refreshBalance}
                  disabled={loadingBalance}
                  className={`refresh-btn ${loadingBalance ? 'loading' : ''}`}
                  title="Refresh balance"
                >
                  <span className={loadingBalance ? 'spin' : ''}>↻</span>
                </button>
              </div>
              <div className="cbg-amount">₹{balance.amount}</div>
              <div className={`account-status status-${accountStatus.toLowerCase()}`}>
                {getAccountStatusText()}
              </div>
            </div>
          </section>

          {/* Customer Details */}
          <section
            className="customer-detail-card"
            onClick={openDetailsOverlay}
            tabIndex={0}
            role="button"
            aria-label="View account and customer details"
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
          >
            <div className="widget-title">Transactions</div>
            <div className="txn-list" role="list">
              {transactions.slice(0, 4).map((txn, index) => (
                <div
                  key={index}
                  className="widget-listitem"
                  role="listitem"
                  tabIndex={0}
                  onClick={openTransactionOverlay}
                  onKeyDown={(e) => e.key === "Enter" && openTransactionOverlay()}
                  aria-label={`Transaction ${txn.transactionType}, amount ${txn.amount}`}
                >
                  <span className={`txn-arrow ${txn.transactionType === "DEBIT" ? "debit" : "credit"}`}>
                    {txn.transactionType === "DEBIT" ? "↗" : "↙"}
                  </span>
                  <span className="txn-merchant">{txn.message}</span>
                  <span className={`txn-amount ${txn.transactionType === "DEBIT" ? "debit" : "credit"}`}>
                    {txn.transactionType === "DEBIT" ? `-₹${txn.amount}` : `+₹${txn.amount}`}
                  </span>
                  <span className="txn-date">{new Date(txn.initiatedTimestamp).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Fund Transfer Card */}
          <section className="transfer-card" aria-label="Fund Transfer">
            <div className="widget-title">Fund Transfer</div>
            <div className="transfer-icon-wrapper">
              <img
                src={transferIcon}
                className="cbg-tranferlogo"
                alt="Transfer"
                onClick={openTransferOverlay}
                tabIndex={0}
                role="button"
                onKeyDown={(e) => e.key === "Enter" && openTransferOverlay()}
              />
            </div>
          </section>

          {/* Today's Market Rates Card */}
          <section className="conversion-card" aria-label="Current Market Rates">
            <div className="market-rates-header">
              <div className="widget-title">Today's Market Rates (INR)</div>
              <button
                onClick={fetchRates}
                disabled={loadingRates}
                className={`market-refresh-btn ${loadingRates ? 'loading' : ''}`}
                title="Refresh market rates"
                aria-label="Refresh market rates"
              >
                <span className={loadingRates ? 'spin' : ''}>↻</span>
              </button>
            </div>
            
            <div className="market-rates-list">
              {Object.entries(marketRates).map(([key, price]) => (
                <div key={key} className="market-rate-item">
                  <strong>{key}:</strong> ₹{price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              ))}
            </div>
            
            {lastUpdate && (
              <div className="market-last-update">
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
            <div className="details-fields">
              {detailsFields.map(({ label, value }) => (
                <div key={label} className="detail-field">
                  <label className="detail-label">{label}:</label>
                  <input type="text" readOnly value={value} className="detail-input" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fund Transfer Overlay */}
      {activeOverlay === "transfer" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transferTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="transferTitle">Fund Transfer</h3>

            {transferStep === 1 && (
              <form onSubmit={handleTransferDetailsSubmit} noValidate>
                <label htmlFor="toAccountId">Account Number (10 digits):</label>
                <input
                  type="text"
                  id="toAccountId"
                  name="toAccountId"
                  value={transferData.toAccountId}
                  onChange={handleTransferInputChange}
                  placeholder="Enter 10 digit account number"
                  maxLength="10"
                  required
                />
                {transferErrors.toAccountId && <div className="error-text" role="alert">{transferErrors.toAccountId}</div>}

                <label htmlFor="toIfscCode">IFSC Code (11 alphanumeric):</label>
                <input
                  type="text"
                  id="toIfscCode"
                  name="toIfscCode"
                  value={transferData.toIfscCode}
                  onChange={handleTransferInputChange}
                  placeholder="Enter 11 character IFSC code"
                  maxLength="11"
                  required
                />
                {transferErrors.toIfscCode && <div className="error-text" role="alert">{transferErrors.toIfscCode}</div>}

                <label htmlFor="amount">Amount (Max ₹5,00,000):</label>
                <input
                  type="text"
                  id="amount"
                  name="amount"
                  value={transferData.amount}
                  onChange={handleTransferInputChange}
                  placeholder="Enter amount"
                  required
                />
                {transferErrors.amount && <div className="error-text" role="alert">{transferErrors.amount}</div>}

                <label htmlFor="message">Message (Max 50 characters):</label>
                <input
                  type="text"
                  id="message"
                  name="message"
                  value={transferData.message}
                  onChange={handleTransferInputChange}
                  placeholder="Enter message"
                  maxLength="50"
                  required
                />
                <div className="character-count">
                  {transferData.message.length}/50 characters
                </div>
                {transferErrors.message && <div className="error-text" role="alert">{transferErrors.message}</div>}

                <button 
                  type="submit" 
                  className={isTransferFormComplete() ? "active-btn" : "inactive-btn"}
                  disabled={!isTransferFormComplete()}
                  ref={activeButtonRef}
                >
                  Request OTP
                </button>
              </form>
            )}

            {transferStep === 2 && (
              <form onSubmit={handleOtpSubmit} noValidate>
                <p className="otp-message">
                  An OTP has been sent to your registered mobile number.
                </p>
                
                <label htmlFor="otp">Enter OTP:</label>
                <input
                  type="text"
                  id="otp"
                  name="otp"
                  value={otp}
                  onChange={(e) => {
                    if (/^\d{0,6}$/.test(e.target.value)) {
                      setOtp(e.target.value);
                      setOtpError("");
                    }
                  }}
                  placeholder="Enter 6-digit OTP"
                  maxLength="6"
                  required
                />
                {otpError && <div className="error-text" role="alert">{otpError}</div>}

                <div className="otp-footer">
                  <span className="otp-timer">
                    {otpTimer > 0 ? `Resend OTP in ${otpTimer}s` : "OTP expired"}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={!canResendOtp}
                    className="resend-otp-btn"
                  >
                    Resend OTP
                  </button>
                </div>

                <button type="submit" className="active-btn">
                  Verify & Transfer
                </button>
              </form>
            )}

            {transferStep === 3 && transactionResult && (
              <div className="transaction-result">
                <div className={`result-icon ${transactionResult.paymentStatus === "PAYMENT_COMPLETED" ? "success" : "failed"}`}>
                  {transactionResult.paymentStatus === "PAYMENT_COMPLETED" ? "✓" : "✗"}
                </div>
                
                <h3 className={`result-title ${transactionResult.paymentStatus === "PAYMENT_COMPLETED" ? "success" : "failed"}`}>
                  {transactionResult.paymentStatus === "PAYMENT_COMPLETED" ? "Payment Completed" : "Payment Failed"}
                </h3>

                <div className="result-details">
                  <p><strong>Transaction ID:</strong> {transactionResult.transactionId}</p>
                  <p><strong>Amount:</strong> ₹{transactionResult.amount}</p>
                  <p><strong>To Account:</strong> {transactionResult.toAccountId}</p>
                  <p><strong>Message:</strong> {transactionResult.message}</p>
                  <p><strong>Date:</strong> {new Date(transactionResult.initiatedTimestamp).toLocaleString()}</p>
                  {transactionResult.failedReason && (
                    <p className="failed-reason"><strong>Reason:</strong> {transactionResult.failedReason}</p>
                  )}
                </div>

                <button onClick={closeOverlay} className="active-btn">
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Transaction History Overlay */}
      {activeOverlay === "transactions" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transactionsTitle">
          <div className="overlay-content-large" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="transactionsTitle">Transaction History</h3>

            <div className="transaction-filters">
              <div className="filter-type-selector">
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="predefined"
                    checked={filterType === "predefined"}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Predefined Duration
                </label>
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="customDate"
                    checked={filterType === "customDate"}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Custom Date
                </label>
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="customDuration"
                    checked={filterType === "customDuration"}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Custom Duration
                </label>
              </div>

              {filterType === "predefined" && (
                <div className="predefined-buttons">
                  <button onClick={() => handleDurationChange("last7")} className={predefinedDuration === "last7" ? "active-btn-small" : "inactive-btn-small"}>Last 7 Days</button>
                  <button onClick={() => handleDurationChange("lastMonth")} className={predefinedDuration === "lastMonth" ? "active-btn-small" : "inactive-btn-small"}>Last Month</button>
                  <button onClick={() => handleDurationChange("last3")} className={predefinedDuration === "last3" ? "active-btn-small" : "inactive-btn-small"}>Last 3 Months</button>
                  <button onClick={() => handleDurationChange("last6")} className={predefinedDuration === "last6" ? "active-btn-small" : "inactive-btn-small"}>Last 6 Months</button>
                  <button onClick={() => handleDurationChange("last9")} className={predefinedDuration === "last9" ? "active-btn-small" : "inactive-btn-small"}>Last 9 Months</button>
                  <button onClick={() => handleDurationChange("last12")} className={predefinedDuration === "last12" ? "active-btn-small" : "inactive-btn-small"}>Last 12 Months</button>
                </div>
              )}

              {filterType === "customDate" && (
                <div className="custom-date-filter">
                  <label htmlFor="customDate">Select Date:</label>
                  <input
                    type="date"
                    id="customDate"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                    className="date-input"
                  />
                </div>
              )}

              {filterType === "customDuration" && (
                <div className="custom-duration-filter">
                  <div className="date-field">
                    <label htmlFor="fromDate">From Date:</label>
                    <input
                      type="date"
                      id="fromDate"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      max={new Date().toISOString().split("T")[0]}
                      className="date-input"
                    />
                  </div>
                  <div className="date-field">
                    <label htmlFor="toDate">To Date:</label>
                    <input
                      type="date"
                      id="toDate"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      max={new Date().toISOString().split("T")[0]}
                      className="date-input"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="transaction-summary">
              <p><strong>Total Transactions:</strong> {filteredTransactions.length}</p>
              <button onClick={downloadCSV} className="active-btn-small">
                Download CSV
              </button>
            </div>

            <div className="transaction-table-wrapper" role="table" aria-label="Transaction history table">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Date Time</th>
                    <th>Transaction ID</th>
                    <th>Account Number</th>
                    <th>Type</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTransactions.length ? currentTransactions.map((txn, index) => (
                    <tr key={index}>
                      <td>{new Date(txn.initiatedTimestamp).toLocaleString()}</td>
                      <td>{txn.transactionId}</td>
                      <td>{txn.transactionType === "DEBIT" ? txn.toAccountId : txn.fromAccountId}</td>
                      <td>{txn.transactionType}</td>
                      <td className={`text-right ${txn.transactionType === "DEBIT" ? "amount-debit" : "amount-credit"}`}>
                        {txn.transactionType === "DEBIT" ? `-₹${txn.amount.toFixed(2)}` : `+₹${txn.amount.toFixed(2)}`}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="5" className="no-transactions">
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  onClick={() => paginate(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="pagination-btn"
                >
                  Previous
                </button>
                {[...Array(totalPages)].map((_, index) => (
                  <button
                    key={index}
                    onClick={() => paginate(index + 1)}
                    className={currentPage === index + 1 ? "pagination-btn active" : "pagination-btn"}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  onClick={() => paginate(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="pagination-btn"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Profile Update Overlay */}
      {activeOverlay === "profile" && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="profileTitle">
          <div className="overlay-content" onClick={(e) => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close overlay">&times;</button>
            <h3 id="profileTitle">Update Profile</h3>

            {loadingProfile ? (
              <div className="loading-message">Loading...</div>
            ) : (
              <form onSubmit={handleProfileSubmit} noValidate>
                <label htmlFor="title">Title:</label>
                <select id="title" name="title" value={profileData.title} onChange={handleProfileInputChange} required>
                  <option value="">Select Title</option>
                  <option value="Mr">Mr</option>
                  <option value="Mrs">Mrs</option>
                  <option value="Ms">Ms</option>
                  <option value="Dr">Dr</option>
                </select>
                {profileErrors.title && <div className="error-text" role="alert">{profileErrors.title}</div>}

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
                <input id="aadharCardReadonly" type="text" value={profileData.aadharCard} readOnly className="readonly-input" />

                <label htmlFor="panCardReadonly">PAN Card Number (read-only):</label>
                <input id="panCardReadonly" type="text" value={profileData.panCard} readOnly className="readonly-input" />

                <label htmlFor="nomineePresent">Nominee Present:</label>
                <select id="nomineePresent" name="nomineePresent" value={profileData.nomineePresent} onChange={handleProfileInputChange}>
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>

                {profileData.nomineePresent === "Yes" && (
                  <div className="nominee-fields">
                    <label htmlFor="nomineeName">Nominee Name:</label>
                    <input type="text" id="nomineeName" name="nomineeName" value={profileData.nomineeName} onChange={handleProfileInputChange} placeholder="Nominee Name" />

                    <label htmlFor="nomineeRelation">Nominee Relation:</label>
                    <input type="text" id="nomineeRelation" name="nomineeRelation" value={profileData.nomineeRelation} onChange={handleProfileInputChange} placeholder="Nominee Relation" />

                    <label htmlFor="nomineeContact">Nominee Contact:</label>
                    <input type="tel" id="nomineeContact" name="nomineeContact" value={profileData.nomineeContact} onChange={handleProfileInputChange} placeholder="10 digit mobile number" pattern="\d{10}" />
                  </div>
                )}

                <button type="submit" className="active-btn" ref={profileActiveButtonRef}>
                  Update Profile
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
