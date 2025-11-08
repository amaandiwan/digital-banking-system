import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveAs } from 'file-saver';
import { fetchMarketRates, getLastUpdateTime } from '../services/marketRateService';
import { getCustomerById, updateCustomer } from '../services/customerService';
import { getAccountById } from '../services/accountService';
import { fetchTransactions, getTransactionsFromAccountId } from '../services/transactionService';
import { requestOtp, verifyOtp } from '../services/verificationService';
import profileIcon from '../images/profile-icon.png';
import transferIcon from '../images/transfer-icon.png';
import Footer from '../components/Footer';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();

  // State for account & customer info
  const [customerName, setCustomerName] = useState('');
  const [balance, setBalance] = useState(0.0);
  const [accountStatus, setAccountStatus] = useState('OPEN');
  const [accountInfo, setAccountInfo] = useState({
    accountNumber: '',
    customerId: '',
    panCard: '',
    aadharCard: '',
    bankBranch: '',
    ifscCode: '',
    accountType: '',
    dailyLimit: 0,
  });

  // Market rates
  const [marketRates, setMarketRates] = useState({ Gold: 0, Silver: 0, USD: 0, EUR: 0 });
  const [lastUpdate, setLastUpdate] = useState('');
  const [loadingRates, setLoadingRates] = useState(false);

  // Transactions
  const [transactions, setTransactions] = useState([]);
  const [filteredTransactions, setFilteredTransactions] = useState([]);
  const [activeOverlay, setActiveOverlay] = useState(null);

  const [filterType, setFilterType] = useState('predefined');
  const [predefinedDuration, setPredefinedDuration] = useState('last3');
  const [customDate, setCustomDate] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Pagination - insert near top of Dashboard component
  const itemsPerPage = 10;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentTransactions = filteredTransactions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);


  // Profile for update
  const [profileData, setProfileData] = useState({});
  const [profileErrors, setProfileErrors] = useState({});
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Transfer States for overlay
  const [transferStep, setTransferStep] = useState(1);
  const [transferData, setTransferData] = useState({
    toAccountId: '',
    toIfscCode: '',
    amount: '',
    message: '',
  });
  const [transferErrors, setTransferErrors] = useState({});

  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpTimer, setOtpTimer] = useState(59);
  const [canResendOtp, setCanResendOtp] = useState(false);

  const [transactionResult, setTransactionResult] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const [message, setMessage] = React.useState(null);

  const showMessage = (text, isError = false) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 3000);
  };

  // Fetch Account Details
  const fetchAccountDetails = async (accountId) => {
    try {
      const data = await getAccountById(accountId);

      setBalance(parseFloat(data.balance).toFixed(2));
      setAccountStatus(data.accountStatus);
      setAccountInfo({
        accountNumber: data.accountId,
        customerId: data.customerId,
        panCard: data.panCard,
        aadharCard: data.aadharCard,
        bankBranch: data.branchName,
        ifscCode: data.ifscCode,
        accountType: data.accountType,
        dailyLimit: data.dailyLimit,
      });

      if (data.accountStatus === 'CLOSED') {
        alert('Your account is closed. Limited functionality available.');
      } else if (data.accountStatus === 'HOLD') {
        alert('Your account is on hold. Some operations are restricted.');
      }
    } catch (error) {
      alert('Failed to fetch account details: ' + error.message);
    }
  };

  // Refresh balance with loading indication
  const refreshBalance = async () => {
    const accountId = localStorage.getItem('accountId');
    if (!accountId) return;

    setLoadingBalance(true);
    try {
      const data = await getAccountById(accountId);
      setBalance(parseFloat(data.balance).toFixed(2));
      setAccountStatus(data.accountStatus);
    } catch (error) {
      alert('Failed to refresh balance: ' + error.message);
    } finally {
      setLoadingBalance(false);
    }
  };

  // Fetch Customer Profile and map pan and aadhar correctly
  const fetchCustomerProfile = async () => {
    const customerId = localStorage.getItem('customerId');
    if (!customerId) return;

    setLoadingProfile(true);
    try {
      const data = await getCustomerById(customerId);
      setProfileData({
        ...data,
        aadharCard: data.aadhar || '',
        panCard: data.pan || '',
      });
      setCustomerName(data.fullName);
    } catch (error) {
      alert('Failed to fetch customer profile: ' + error.message);
    } finally {
      setLoadingProfile(false);
    }
  };

  // Update Customer Profile, map pan and aadhar back
  const updateCustomerProfile = async (profilePayload) => {
    const customerId = localStorage.getItem('customerId');
    if (!customerId) return;

    if (accountStatus === 'HOLD') {
      alert('Account is on hold. Update operation is not allowed.');
      return;
    }

    try {
      const payloadToSend = {
        ...profilePayload,
        aadhar: profilePayload.aadharCard,
        pan: profilePayload.panCard,
      };
      delete payloadToSend.aadharCard;
      delete payloadToSend.panCard;

      const data = await updateCustomer(customerId, payloadToSend);
      setProfileData({
        ...data,
        aadharCard: data.aadhar || '',
        panCard: data.pan || '',
      });
      setCustomerName(data.fullName);
      alert('Customer details updated successfully!');
      setActiveOverlay(null);
    } catch (error) {
      alert('Failed to update customer profile: ' + error.message);
    }
  };

  // Initial load: fetch account details and all transactions
  useEffect(() => {
    const accountId = localStorage.getItem('accountId');
    const customerNameStored = localStorage.getItem('customerName') || 'Guest';
    setCustomerName(customerNameStored);
    if (!accountId) return;
    fetchAccountDetails(accountId);
    fetchInitialTransactions();
  }, []);

  // Fetch all transactions for account on dashboard load/refresh
  const fetchInitialTransactions = async () => {
    const accountId = localStorage.getItem('accountId');
    if (!accountId) return;
    try {
      const data = await getTransactionsFromAccountId(accountId);
      setTransactions(data.transactions || []);
      setFilteredTransactions(data.transactions || []);
      setCurrentPage(1);
    } catch (e) {
      setTransactions([]);
      setFilteredTransactions([]);
    }
  };

  // Transaction Filtering Logic
  useEffect(() => {
    const accountId = localStorage.getItem('accountId');
    if (!accountId) return;

    async function fetchData() {
      try {
        const data = await fetchTransactions(accountId, filterType, {
          predefinedDuration,
          customDate,
          customFromDate: fromDate,
          customToDate: toDate,
        });
        setTransactions(data.transactions || []);
        setFilteredTransactions(data.transactions || []);
        setCurrentPage(1);
      } catch (e) {
        setTransactions([]);
        setFilteredTransactions([]);
        // Optionally handle error visible to user here
      }
    }
    fetchData();
  }, [filterType, predefinedDuration, customDate, fromDate, toDate]);


  // Profile change handlers and validation
  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
    setProfileErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateProfileForm = () => {
    const errors = {};

    if (!profileData.title || !profileData.title.trim()) errors.title = 'Title is required';
    if (!profileData.firstName || !/^[a-zA-Z]+$/.test(profileData.firstName.trim())) errors.firstName = 'Valid first name is required';
    if (profileData.middleName && !/^[a-zA-Z]*$/.test(profileData.middleName.trim())) errors.middleName = 'Only alphabets allowed';
    if (!profileData.lastName || !/^[a-zA-Z]+$/.test(profileData.lastName.trim())) errors.lastName = 'Valid last name is required';
    if (!profileData.dob) errors.dob = 'Date of birth required';
    if (!profileData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileData.email)) errors.email = 'Valid email required';
    if (!profileData.mobile || !/^\d{10}$/.test(profileData.mobile)) errors.mobile = 'Valid 10 digit mobile required';
    if (!profileData.address || !profileData.address.trim()) errors.address = 'Address is required';

    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfileForm()) return;

    const payload = {
      ...profileData,
      fullName: [profileData.firstName, profileData.middleName, profileData.lastName].filter(Boolean).join(' ').trim(),
    };

    await updateCustomerProfile(payload);
  };

  // Overlay openers
  const openProfileOverlay = async () => {
    setActiveOverlay('profile');
    await fetchCustomerProfile();
  };

  const openDetailsOverlay = () => {
    setActiveOverlay('details');
  };

  const openTransactionOverlay = () => {
    setActiveOverlay('transactions');
  };

  const openTransferOverlay = () => {
    setActiveOverlay('transfer');
    setTransferStep(1);
    setTransferData({
      toAccountId: '',
      toIfscCode: '',
      amount: '',
      message: '',
    });
    setTransferErrors({});
    setOtp('');
    setOtpError('');
    setOtpTimer(59);
    setCanResendOtp(false);
    setTransactionResult(null);
  };

  const closeOverlay = () => {
    setActiveOverlay(null);
    if (activeOverlay === 'transfer') {
      setTransferStep(1);
      setTransactionResult(null);
    }
  };

  // Transfer input handlers and validation
  const handleTransferInputChange = (e) => {
    const { name, value } = e.target;
    setTransferData(prev => ({ ...prev, [name]: value }));
    setTransferErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateTransferDetails = () => {
    const errors = {};
    if (!transferData.toAccountId.match(/^\d{10}$/)) errors.toAccountId = 'Account number must be 10 digits';
    if (!transferData.toIfscCode.match(/^[A-Za-z]{4}\d{7}$/)) errors.toIfscCode = 'IFSC code must be 11 chars like ABCD0123456';
    if (!transferData.amount || isNaN(transferData.amount) || Number(transferData.amount) <= 0 || Number(transferData.amount) > 500000) errors.amount = 'Amount must be positive and ≤ 5,00,000';
    if (!transferData.message.trim()) errors.message = 'Message is required';
    setTransferErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Request OTP on transfer details submit
  const handleTransferDetailsSubmit = async (e) => {
    e.preventDefault();
    if (!validateTransferDetails()) return;

    try {
      const response = await requestOtp({ customerId: accountInfo.customerId });
      alert(response.message);
      setTransferStep(2);
      setOtpTimer(59);
      setCanResendOtp(false);
    } catch (error) {
      alert('OTP request failed: ' + error.message);
    }
  };

  // Timer effect for OTP resend
  useEffect(() => {
    if (transferStep === 2 && otpTimer > 0) {
      const interval = setInterval(() => {
        setOtpTimer(prev => {
          if (prev === 1) {
            setCanResendOtp(true);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [transferStep, otpTimer]);

  // Resend OTP handler
  const handleResendOtp = async () => {
    setOtp('');
    setOtpError('');
    setOtpTimer(59);
    setCanResendOtp(false);

    try {
      const response = await requestOtp({ customerId: accountInfo.customerId });
      alert(response.message);
    } catch (error) {
      alert('Failed to resend OTP: ' + error.message);
    }
  };

  // Verify OTP & perform transfer
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    if (!otp.match(/^\d{6}$/)) {
      setOtpError('Enter 6 digit OTP');
      return;
    }
    setOtpError('');

    try {
      const verifyResponse = await verifyOtp({ customerId: accountInfo.customerId, token: otp });
      alert(verifyResponse.message);
      await performTransfer();
    } catch (error) {
      setOtpError(error.message);
    }
  };

  // Perform transfer API call
  const performTransfer = async () => {
    const transferPayload = {
      fromAccountId: accountInfo.accountNumber,
      toAccountId: transferData.toAccountId,
      fromIfscCode: accountInfo.ifscCode,
      toIfscCode: transferData.toIfscCode,
      amount: Number(transferData.amount),
      message: transferData.message,
    };

    try {
      const response = await fetch('http://localhost:8084/bank/transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transferPayload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setTransactionResult({ success: false, message: errorData.failedReason || 'Transfer failed' });
      } else {
        const data = await response.json();
        setTransactionResult({ success: true, data });
        setTransferStep(3);
      }
    } catch (err) {
      setTransactionResult({ success: false, message: err.message || 'Network error' });
    }
  };

  // Helper for Account Status Text
  const getAccountStatusText = () => {
    switch (accountStatus) {
      case 'OPEN':
        return 'Account Active';
      case 'HOLD':
        return 'Account Hold';
      case 'CLOSED':
        return 'Account Closed';
      default:
        return '';
    }
  };

  // Initial load effect
  useEffect(() => {
    const storedCustomerName = localStorage.getItem('customerName') || 'Guest';
    const storedAccountId = localStorage.getItem('accountId');
    setCustomerName(storedCustomerName);
    if (storedAccountId) {
      fetchAccountDetails(storedAccountId);
      // Default fetch 3 months transaction
      const today = new Date();
      const threeMonthsAgo = new Date(today);
      threeMonthsAgo.setMonth(today.getMonth() - 3);
      fetchTransactions(storedAccountId, {
        fromDate: threeMonthsAgo.toISOString().split('T')[0],
        tillDate: today.toISOString().split('T')[0],
      });
    }
  }, []);

  // Fetch market rates on mount
  useEffect(() => {
    const fetchRates = async () => {
      setLoadingRates(true);
      try {
        const rates = await fetchMarketRates();
        setMarketRates(rates);
        setLastUpdate(getLastUpdateTime());
      } catch {
        // ignore
      } finally {
        setLoadingRates(false);
      }
    };
    fetchRates();
  }, []);

  // Logout handler
  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  // Pagination helpers
  const paginate = (number) => {
    if (number > 0 && number <= totalPages) {
      setCurrentPage(number);
    }
  };

  return (
    <div className="dashboard-narrow">
      {message && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            left: "50%",
            transform: "translateX(-50%)",
            backgroundColor: message.isError ? "#e74c3c" : "#28a745",
            color: "white",
            padding: "12px 24px",
            borderRadius: 8,
            fontWeight: "bold",
            zIndex: 99999,
            minWidth: 240,
            textAlign: "center",
          }}
        >
          {message.text}
        </div>
      )}
      <header className="header-row">
        <h2>Overview</h2>
        <span className="welcome-msg">Welcome back, {customerName}!</span>
        <div className="header-actions">
          <img
            src={profileIcon}
            alt="Profile"
            className="profile-pic"
            onClick={openProfileOverlay}
            tabIndex={0}
            role="button"
            onKeyDown={(e) => {
              if (e.key === 'Enter') openProfileOverlay();
            }}
          />
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="dashboard-toprow">
        <section
          className="current-balance-card"
          tabIndex={0}
          aria-label="Current Balance"
        >
          <div className="cbg-gradient"></div>
          {/* Top-right Refresh button */}
          <button
            onClick={refreshBalance}
            disabled={loadingBalance}
            className="balance-refresh-btn"
            title="Refresh balance"
          >
            Refresh
          </button>
          <div className="card-details">
            <div className="balance-header">
              <div className="cbg-title">Current Balance</div>
            </div>
            <div className="cbg-subtitle">
              <div className="cbg-amount">{"\u20B9"} {balance}</div>
              <div className={`account-status status-${accountStatus.toLowerCase()}`}>
                {getAccountStatusText()}
              </div>
            </div>
          </div>
        </section>


        <section
          className="customer-detail-card"
          aria-label="View account and customer details"
          onClick={openDetailsOverlay}
          tabIndex={0}
          role="button"
          onKeyDown={(e) => {
            if (e.key === 'Enter') openDetailsOverlay();
          }}
        >
          Account Details
        </section>
      </div>

      <div className="dashboard-mainrow">
        {/* Transaction card with right-aligned refresh */}
        <section className="transactions-card">
          <div className="widget-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Transactions</span>
            <button className="txn-refresh-btn" onClick={fetchInitialTransactions} title="Refresh transactions">Refresh</button>
          </div>
          <div className="txn-list" tabIndex={0}
            role="button"
            onClick={openTransactionOverlay}
            onKeyDown={e => { if (e.key === 'Enter') openTransactionOverlay(); }}
            aria-label="View transaction history">
            <div className="txn-mini-table-header">
              <div>Date</div>
              <div>Account No.</div>
              <div>Amount</div>
            </div>
            {transactions.slice(0, 3).map((txn, idx) => (
              <div key={idx} className="widget-listitem">
                <div>{new Date(txn.initiatedTimestamp).toLocaleDateString()}</div>
                <div className="txn-mini-account">
                  {txn.transactionDirection === 'DEBIT'
                    ? txn.toAccountId
                    : txn.fromAccountId}
                </div>
                <div className={
                  txn.transactionDirection === 'CREDIT'
                    ? 'txn-mini-amount-credit'
                    : 'txn-mini-amount-debit'
                }>
                  {txn.transactionDirection === 'CREDIT'
                    ? `+${txn.amount.toFixed(2)}`
                    : `-${txn.amount.toFixed(2)}`}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Transfer Card */}
        <section
          className={`transfer-card ${(accountStatus === 'CLOSED' || accountStatus === 'HOLD') ? 'disabled' : ''}`}
          tabIndex={0}
          role="button"
          aria-label="Make a fund transfer"
          onClick={() => {
            if (accountStatus === 'OPEN') {
              openTransferOverlay();
            } else {
              showMessage(`Money transfer not allowed when Account is on ${accountStatus}`, true);
            }
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              if (accountStatus === 'OPEN') {
                openTransferOverlay();
              } else {
                showMessage(`Money transfer not allowed when Account is on ${accountStatus}`, true);
              }
            }
          }}
        >
          <div className="widget-title">Fund Transfer</div>
          <div className="transfer-icon-wrapper">
            <img src={transferIcon} alt="Transfer Icon" width={64} height={64} />
          </div>
          {(accountStatus === 'CLOSED' || accountStatus === 'HOLD') && (
            <p style={{ color: 'red', fontWeight: 'bold', marginTop: '12px' }}>
              Money transfer not allowed when Account is on {accountStatus}
            </p>
          )}
        </section>

        <section className="conversion-card" aria-label="Current Market Rates">
          <div className="market-rates-header">
            <div className="widget-title">Today's Market Rates (INR)</div>
            <button
              onClick={() => {
                setLoadingRates(true);
                fetchMarketRates()
                  .then((rates) => {
                    setMarketRates(rates);
                    setLastUpdate(getLastUpdateTime());
                  })
                  .catch(() => { })
                  .finally(() => setLoadingRates(false));
              }}
              disabled={loadingRates}
              className="market-refresh-btn"
              title="Refresh market rates"
            >
              Refresh
            </button>
          </div>
          <div className="market-rates-list">
            {Object.entries(marketRates).map(([key, value]) => (
              <div key={key} className="market-rate-item">
                <strong>{key}</strong>: {"\u20B9"} {value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            ))}
          </div>
          <div className="market-last-update">Last updated {lastUpdate}</div>
        </section>
      </div>

      {/* Overlays */}

      {/* Customer Details Overlay */}
      {activeOverlay === 'details' && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="detailsTitle">
          <div className="overlay-content" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close">
              &times;
            </button>
            <h3 id="detailsTitle">Account Customer Details</h3>
            <div className="details-fields">
              <div className="detail-field">
                <label className="detail-label">Account Number</label>
                <input type="text" readOnly className="detail-input" value={accountInfo.accountNumber} />
              </div>
              <div className="detail-field">
                <label className="detail-label">Customer ID</label>
                <input type="text" readOnly className="detail-input" value={accountInfo.customerId} />
              </div>
              <div className="detail-field">
                <label className="detail-label">Bank Branch Name</label>
                <input type="text" readOnly className="detail-input" value={accountInfo.bankBranch} />
              </div>
              <div className="detail-field">
                <label className="detail-label">IFSC Code</label>
                <input type="text" readOnly className="detail-input" value={accountInfo.ifscCode} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Overlay */}
      {activeOverlay === 'transactions' && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transactionsTitle">
          <div className="overlay-content-large" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close">&times;</button>
            <h3 id="transactionsTitle">Transaction History</h3>

            <div className="transaction-filters">
              <div className="filter-type-selector">
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="predefined"
                    checked={filterType === 'predefined'}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Predefined Duration
                </label>
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="customDate"
                    checked={filterType === 'customDate'}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Custom Date
                </label>
                <label className="filter-radio">
                  <input
                    type="radio"
                    name="filterType"
                    value="customDuration"
                    checked={filterType === 'customDuration'}
                    onChange={(e) => setFilterType(e.target.value)}
                  />
                  Custom Duration
                </label>
              </div>

              {/* Predefined Duration */}
              {filterType === 'predefined' && (
                <div className="predefined-buttons">
                  <button className={predefinedDuration === 'last7' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('last7')}>Last 7 Days</button>
                  <button className={predefinedDuration === 'lastMonth' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('lastMonth')}>Last Month</button>
                  <button className={predefinedDuration === 'last3' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('last3')}>Last 3 Months</button>
                  <button className={predefinedDuration === 'last6' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('last6')}>Last 6 Months</button>
                  <button className={predefinedDuration === 'last9' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('last9')}>Last 9 Months</button>
                  <button className={predefinedDuration === 'last12' ? 'active-btn-small' : 'inactive-btn-small'} onClick={() => setPredefinedDuration('last12')}>Last 12 Months</button>
                </div>
              )}

              {/* Custom Date */}
              {filterType === 'customDate' && (
                <div className="custom-date-filter">
                  <label htmlFor="customDate">Select Date</label>
                  <input
                    type="date"
                    id="customDate"
                    className="date-input"
                    value={customDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={e => setCustomDate(e.target.value)}
                  />
                </div>
              )}

              {/* Custom Duration */}
              {filterType === 'customDuration' && (
                <div className="custom-duration-filter">
                  <div className="date-field">
                    <label htmlFor="fromDate">From Date</label>
                    <input
                      type="date"
                      id="fromDate"
                      className="date-input"
                      value={fromDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={e => setFromDate(e.target.value)}
                    />
                  </div>
                  <div className="date-field">
                    <label htmlFor="toDate">To Date</label>
                    <input
                      type="date"
                      id="toDate"
                      className="date-input"
                      value={toDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={e => setToDate(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="transaction-summary">
              <p><strong>Total Transactions:</strong> {filteredTransactions.length}</p>
              <button className="active-btn-small" onClick={() => {
                if (!filteredTransactions.length) {
                  alert('No transactions to export.');
                  return;
                }
                const headers = ['Date Time', 'Account Number', 'TxnId', 'Type', 'Amount'];
                const rows = filteredTransactions.map((t) => [
                  new Date(t.initiatedTimestamp).toLocaleString(),
                  t.transactionDirection === 'DEBIT' ? t.toAccountId : t.fromAccountId,
                  t.transactionId,
                  t.transactionDirection,
                  (t.transactionDirection === 'DEBIT' ? '-' : '+') + t.amount.toFixed(2)
                ]);
                const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                saveAs(blob, 'transaction_report.csv');
              }}>
                Download CSV
              </button>
            </div>

            {/* Transaction Table */}
            <div className="transaction-table-wrapper" role="table" aria-label="Transaction history">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Date Time</th>
                    <th>Account No.</th>
                    <th>Txn ID</th>
                    <th>Type</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                    <th>Failed Reason</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTransactions.length ? currentTransactions.map((txn, idx) => {
                    let amountCell;
                    if (txn.paymentStatus === "PAYMENT_COMPLETED") {
                      amountCell = (
                        <span className={`text-right ${txn.transactionDirection === "DEBIT" ? "amount-debit" : "amount-credit"}`}>
                          {txn.transactionDirection === "DEBIT" ? "-" : ""}
                          {txn.amount.toFixed(2)}
                        </span>
                      );
                    } else if (txn.paymentStatus === "PAYMENT_FAILED") {
                      amountCell = (
                        <span className="amount-failed text-right">
                          {"+-"}
                          {txn.amount.toFixed(2)}
                        </span>
                      );
                    } else {
                      amountCell = (
                        <span className="amount-failed text-right">
                          {txn.transactionDirection === "DEBIT" ? "-" : ""}
                          {txn.amount.toFixed(2)}
                        </span>
                      );
                    }

                    let statusCell;
                    if (txn.paymentStatus === "PAYMENT_COMPLETED") {
                      statusCell = <span style={{ color: "#27ae60", fontWeight: "600" }}>Completed</span>;
                    } else if (txn.paymentStatus === "PAYMENT_FAILED") {
                      statusCell = <span style={{ color: "#e45858", fontWeight: "600" }}>Failed</span>;
                    } else {
                      statusCell = <span style={{ color: "aaa", fontWeight: "600" }}>Unknown</span>;
                    }

                    return (
                      <tr key={idx}>
                        <td>{new Date(txn.initiatedTimestamp).toLocaleString()}</td>
                        <td>{txn.transactionDirection === "DEBIT" ? txn.toAccountId : txn.fromAccountId}</td>
                        <td>{txn.transactionId}</td>
                        <td>{txn.transactionDirection}</td>
                        <td>{amountCell}</td>
                        <td>{statusCell}</td>
                        <td>{txn.paymentStatus === "PAYMENT_FAILED" ? txn.failedReason : ""}</td>
                        <td>{txn.message || ""}</td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={8} className="no-transactions">
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>

              </table>
            </div>

            {/* Pagination */}
            <div className="pagination" role="navigation" aria-label="Pagination">
              <button
                className="pagination-btn"
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage <= 1}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                <button
                  key={number}
                  className={`pagination-btn ${currentPage === number ? 'active' : ''}`}
                  onClick={() => paginate(number)}
                >
                  {number}
                </button>
              ))}
              <button
                className="pagination-btn"
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage >= totalPages}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Overlay */}
      {activeOverlay === 'profile' && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="profileTitle">
          <div className="overlay-content" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close">
              &times;
            </button>
            <h3 id="profileTitle">Update Profile</h3>
            {loadingProfile ? (
              <div className="loading-message">Loading...</div>
            ) : (
              <form onSubmit={handleProfileSubmit} noValidate>
                <label htmlFor="title">Title</label>
                <select id="title" name="title" value={profileData.title || ''} onChange={handleProfileInputChange} required>
                  <option value="">Select Title</option>
                  <option value="Mr">Mr</option>
                  <option value="Mrs">Mrs</option>
                  <option value="Ms">Ms</option>
                  <option value="Dr">Dr</option>
                </select>
                {profileErrors.title && <div className="error-text">{profileErrors.title}</div>}

                <label htmlFor="firstName">First Name</label>
                <input type="text" id="firstName" name="firstName" value={profileData.firstName || ''} onChange={handleProfileInputChange} placeholder="First Name" required />
                {profileErrors.firstName && <div className="error-text">{profileErrors.firstName}</div>}

                <label htmlFor="middleName">Middle Name</label>
                <input type="text" id="middleName" name="middleName" value={profileData.middleName || ''} onChange={handleProfileInputChange} placeholder="Middle Name" />
                {profileErrors.middleName && <div className="error-text">{profileErrors.middleName}</div>}

                <label htmlFor="lastName">Last Name</label>
                <input type="text" id="lastName" name="lastName" value={profileData.lastName || ''} onChange={handleProfileInputChange} placeholder="Last Name" required />
                {profileErrors.lastName && <div className="error-text">{profileErrors.lastName}</div>}

                <label htmlFor="dob">Date of Birth</label>
                <input type="date" id="dob" name="dob" value={profileData.dob || ''} onChange={handleProfileInputChange} required max={new Date().toISOString().split('T')[0]} />
                {profileErrors.dob && <div className="error-text">{profileErrors.dob}</div>}

                <label htmlFor="mobile">Mobile</label>
                <input type="tel" id="mobile" name="mobile" value={profileData.mobile || ''} onChange={handleProfileInputChange} placeholder="10 digit mobile number" pattern="\d{10}" required />
                {profileErrors.mobile && <div className="error-text">{profileErrors.mobile}</div>}

                <label htmlFor="email">Email</label>
                <input type="email" id="email" name="email" value={profileData.email || ''} onChange={handleProfileInputChange} placeholder="Email address" required />
                {profileErrors.email && <div className="error-text">{profileErrors.email}</div>}

                <label htmlFor="address">Address</label>
                <textarea id="address" name="address" value={profileData.address || ''} onChange={handleProfileInputChange} placeholder="Address" rows={3} required></textarea>
                {profileErrors.address && <div className="error-text">{profileErrors.address}</div>}

                <label htmlFor="aadharCard">Aadhar Card Number (Readonly)</label>
                <input type="text" id="aadharCard" value={profileData.aadharCard || ''} readOnly className="readonly-input" />

                <label htmlFor="panCard">PAN Card Number (Readonly)</label>
                <input type="text" id="panCard" value={profileData.panCard || ''} readOnly className="readonly-input" />

                <label htmlFor="nomineePresent">Nominee Present</label>
                <select id="nomineePresent" name="nomineePresent" value={profileData.nomineePresent || ''} onChange={handleProfileInputChange}>
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>

                {profileData.nomineePresent === 'Yes' && (
                  <>
                    <label htmlFor="nomineeName">Nominee Name</label>
                    <input type="text" id="nomineeName" name="nomineeName" value={profileData.nomineeName || ''} onChange={handleProfileInputChange} placeholder="Nominee Name" />

                    <label htmlFor="nomineeRelation">Nominee Relation</label>
                    <input type="text" id="nomineeRelation" name="nomineeRelation" value={profileData.nomineeRelation || ''} onChange={handleProfileInputChange} placeholder="Nominee Relation" />

                    <label htmlFor="nomineeContact">Nominee Contact</label>
                    <input type="tel" id="nomineeContact" name="nomineeContact" value={profileData.nomineeContact || ''} onChange={handleProfileInputChange} placeholder="10 digit mobile number" pattern="\d{10}" />
                  </>
                )}

                <button type="submit" className="active-btn">Update Profile</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Transfer Overlay */}
      {activeOverlay === 'transfer' && (
        <div className="overlay" onClick={closeOverlay} aria-modal="true" role="dialog" aria-labelledby="transferTitle">
          <div className="overlay-content" onClick={e => e.stopPropagation()} tabIndex={-1}>
            <button className="close-btn" onClick={closeOverlay} aria-label="Close">
              &times;
            </button>
            <h3 id="transferTitle">Fund Transfer</h3>

            {transferStep === 1 && (
              <form onSubmit={handleTransferDetailsSubmit} noValidate>
                <label htmlFor="toAccountId">Account Number (10 digits)</label>
                <input
                  type="text"
                  id="toAccountId"
                  name="toAccountId"
                  maxLength="10"
                  value={transferData.toAccountId}
                  onChange={handleTransferInputChange}
                  required
                />
                {transferErrors.toAccountId && <div className="error-text">{transferErrors.toAccountId}</div>}

                <label htmlFor="toIfscCode">IFSC Code (11 characters)</label>
                <input
                  type="text"
                  id="toIfscCode"
                  name="toIfscCode"
                  maxLength="11"
                  value={transferData.toIfscCode}
                  onChange={handleTransferInputChange}
                  required
                />
                {transferErrors.toIfscCode && <div className="error-text">{transferErrors.toIfscCode}</div>}

                <label htmlFor="amount">Amount (Max 5,00,000)</label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  value={transferData.amount}
                  onChange={handleTransferInputChange}
                  min="1"
                  max="500000"
                  step="0.01"
                  required
                />
                {transferErrors.amount && <div className="error-text">{transferErrors.amount}</div>}

                <label htmlFor="message">Message</label>
                <input
                  type="text"
                  id="message"
                  name="message"
                  maxLength="50"
                  value={transferData.message}
                  onChange={handleTransferInputChange}
                  required
                />
                <div className="character-count">{transferData.message.length} / 50 characters</div>
                {transferErrors.message && <div className="error-text">{transferErrors.message}</div>}

                <button type="submit" className="active-btn">Send OTP</button>
              </form>
            )}

            {transferStep === 2 && (
              <form onSubmit={handleOtpSubmit} noValidate>
                <p className="otp-message">OTP sent to your registered email.</p>
                <label htmlFor="otp">Enter OTP</label>
                <input
                  id="otp"
                  name="otp"
                  type="text"
                  maxLength="6"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                  required
                />
                {otpError && <div className="error-text">{otpError}</div>}

                <div className="otp-footer">
                  <span className="otp-timer">
                    {otpTimer > 0
                      ? `Resend OTP in ${otpTimer} seconds`
                      : 'OTP expired'}
                  </span>
                  <button
                    type="button"
                    className="resend-otp-btn"
                    onClick={handleResendOtp}
                    disabled={!canResendOtp}
                  >
                    Resend OTP
                  </button>
                </div>

                <button type="submit" className="active-btn">Verify & Transfer</button>
              </form>
            )}

            {transferStep === 3 && transactionResult && (
              <div className="transaction-result">
                <div className={`result-icon ${transactionResult.success ? 'success' : 'failed'}`}>
                  {transactionResult.success ? '✔' : '✘'}
                </div>
                <h3 className={`result-title ${transactionResult.success ? 'success' : 'failed'}`}>
                  {transactionResult.success ? 'Payment Completed' : 'Payment Failed'}
                </h3>
                {transactionResult.success && (
                  <div className="result-details">
                    <p><strong>Transaction ID:</strong> {transactionResult.data.transactionId}</p>
                    <p><strong>Amount:</strong> {transactionResult.data.amount}</p>
                    <p><strong>To Account:</strong> {transactionResult.data.toAccountId}</p>
                    <p><strong>Message:</strong> {transactionResult.data.message}</p>
                    <p><strong>Date:</strong> {new Date(transactionResult.data.initiatedTimestamp).toLocaleString()}</p>
                  </div>
                )}
                {!transactionResult.success && (
                  <p className="failed-reason">{transactionResult.message}</p>
                )}

                <button className="active-btn" onClick={closeOverlay}>Done</button>
              </div>
            )}
          </div>
        </div>
      )}
      <Footer />
    </div>
  );
}
