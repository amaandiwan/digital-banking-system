import React, { useState, useEffect } from "react";
import "./Dashboard.css";

export default function Dashboard() {
  const [balance, setBalance] = useState({ amount: "5750.20", cardNumber: "**** 1289", date: "09/25" });
  const [transactions, setTransactions] = useState([
    { id: 1, merchant: "Starbucks New York LLP", amount: -5.3, date: "12.01.2020 09:34" },
    { id: 2, merchant: "Walmart Marketplace", amount: -135, date: "11.01.2020 21:34" },
    { id: 3, merchant: "From Catherine Pierce", amount: 250, date: "11.01.2020 18:08" }
  ]);
  const [quickContacts, setQuickContacts] = useState([
    { id: 1, name: "Anna", img: "/user1.png" },
    { id: 2, name: "Ben", img: "/user2.png" },
    { id: 3, name: "Chris", img: "/user3.png" },
    { id: 4, name: "Diana", img: "/user4.png" },
    { id: 5, name: "Liam", img: "/user5.png" }
  ]);
  const [transferCard, setTransferCard] = useState("9876 8774 5443 0000 1289");

  useEffect(() => {
    // Fetch data from your Spring Boot API endpoints here
  }, []);

  return (
    <div className="dashboard-narrow">
      <header className="header-row">
        <div>
          <h2>Overview</h2>
          <span className="welcome-msg">Welcome back, Oleg! 👋</span>
        </div>
        <div className="header-actions">
          <input type="text" className="search-bar" placeholder="Search" />
          <img src="/user-avatar.png" className="profile-pic" alt="User" />
        </div>
      </header>

      <div className="dashboard-toprow">
        <section className="current-balance-card">
          <div className="cbg-gradient"></div>
          <div className="card-details">
            <div className="cbg-title">Current Balance</div>
            <div className="cbg-amount">${balance.amount}</div>
            <div className="cbg-cardinfo">
              <span>{balance.cardNumber}</span>
              <img src="/mastercard.png" className="cbg-cardlogo" alt="card" />
            </div>
            <div className="cbg-date">{balance.date}</div>
          </div>
        </section>
      </div>

      <div className="dashboard-mainrow">
        <section className="transactions-card">
          <div className="widget-title">Transactions</div>
          <ul>
            {transactions.map(txn => (
              <li key={txn.id} className="widget-listitem">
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

        <section className="transfer-card">
          <div className="widget-title">Transfer</div>
          <form>
            <input type="text" className="cardnum-input" value={transferCard} readOnly />
            <img src="/mastercard.png" className="cbg-cardlogo" alt="card" />
            <button type="submit" className="circle-btn">→</button>
          </form>
          <div className="transfer-card-meta">Visa or MasterCard of any Poland Bank</div>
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

      <div className="quick-transfer-card">
        <div className="widget-title">Quick Transfer</div>
        <div className="quick-contacts">
          {quickContacts.map(user => (
            <img src={user.img} key={user.id} className="qcontact-pic" alt={user.name} />
          ))}
          <div className="qcontact-add">+</div>
        </div>
        <form>
          <input type="text" className="cardnum-input" value={transferCard} readOnly />
          <img src="/mastercard.png" className="cbg-cardlogo" alt="card" />
        </form>
        <div className="quick-transfer-btns">
          <button className="sendmoney-btn">Send money</button>
          <button className="draft-btn">Save as draft</button>
        </div>
      </div>
    </div>
  );
}
