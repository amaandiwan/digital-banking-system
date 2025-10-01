import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";  // Assuming React Router is used
import "./Dashboard.css";
import profileIcon from "../images/profile-icon.png"; // import image from src/images
import transferIcon from "../images/transfer-icon.png";

export default function Dashboard() {
  const navigate = useNavigate();
  const [balance, setBalance] = useState({ amount: "5750.20" });
  const [transactions, setTransactions] = useState([
    { id: 1, merchant: "Starbucks New York LLP", amount: -5.3, date: "12.01.2020 09:34" },
    { id: 2, merchant: "Walmart Marketplace", amount: -135, date: "11.01.2020 21:34" },
    { id: 3, merchant: "From Catherine Pierce", amount: 250, date: "11.01.2020 18:08" }
  ]);
  const [transferCard, setTransferCard] = useState("9876 8774 0000");

  useEffect(() => {
    // Fetch data from your Spring Boot API endpoints here
  }, []);

  // Navigation + Existing handlers preserved
  const handleTransactionClick = txn => {
    // Any existing logic can go here (example: logging)
    // Then navigate to transaction details page or list page
    navigate(`/transactions/${txn.id}`); // Example dynamic route for transaction details
  };

  const handleTransferCardClick = () => {
    // Existing logic preserved — now navigate to transfer page
    navigate("/transfer");
  };

  // Prevent form submit inside transfer card from triggering section click
  const handleTransferFormClick = e => {
    e.stopPropagation();
  };

  return (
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
            onClick={() => navigate("/profile")} // Example: navigate to profile page
            style={{ cursor: "pointer" }}
          />
        </div>
      </header>


      <div className="dashboard-toprow">
        <section className="current-balance-card">
          <div className="cbg-gradient"></div>
          <div className="card-details">
            <div className="cbg-title">Current Balance</div>
            <div className="cbg-amount">${balance.amount}</div>
            <div class="widget-title">Account Number</div>
            <div class="cbg-accountnum">**** **** **** 1234</div>
          </div>
        </section>
      </div>
      <div className="dashboard-mainrow">
        <section className="transactions-card">
          <div className="widget-title">Transactions</div>
          <ul>
            {transactions.map(txn => (
              <li
                key={txn.id}
                className="widget-listitem"
                onClick={() => handleTransactionClick(txn)}
                style={{ cursor: "pointer" }}
              >
                <span className={`txn-arrow ${txn.amount < 0 ? "debit" : "credit"}`}>
                  {txn.amount < 0 ? "↗" : "↙"}
                </span>
                <span className="txn-merchant">{txn.merchant}</span>
                <span className={`txn-amount ${txn.amount < 0 ? "debit" : "credit"}`}>
                  {txn.amount < 0 ? `-$${Math.abs(txn.amount)}` : `+$${txn.amount}`}
                </span>
                <span className="txn-date">{txn.date}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="transfer-card"
          onClick={handleTransferCardClick}
          style={{ cursor: "pointer" }}
        >
          <div className="widget-title">Fund Transfer</div>
          <form onClick={handleTransferFormClick}>
            <img src={transferIcon} className="cbg-tranferlogo" alt="card" />
            <button type="submit" className="circle-btn">→</button>
          </form>
        </section>
        <section className="conversion-card">
          <div className="widget-title">Conversion</div>
          <form>
            <div className="conversion-fields">
              <select>
                <option>PLN</option>
              </select>
              <input type="number" value={5100} readOnly />
              <span className="conv-arrow">⇄</span>
              <select>
                <option>USD</option>
              </select>
              <input type="number" value={1000} readOnly />
            </div>
            <div className="conversion-rate">Rate = 5.01 (Jun 21, 13:99 UTC)</div>
          </form>
        </section>
      </div>
    </div>
  );
}