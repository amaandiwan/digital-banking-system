import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  // State for form fields
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [captchaInput, setCaptchaInput] = useState(""); // input by user
  const [captchaValue, setCaptchaValue] = useState(""); // generated captcha
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Generate a random captcha string
  const generateCaptcha = () => {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let captcha = "";
    for (let i = 0; i < 6; i++) {
      captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return captcha;
  };

  // Initialize captcha on load
  useEffect(() => {
    setCaptchaValue(generateCaptcha());
  }, []);

  const handleRegisterClick = () => {
    navigate("/CreateNewAccount");
  };

  // Refresh captcha on button click
  const handleCaptchaRefresh = () => {
    setCaptchaValue(generateCaptcha());
    setCaptchaInput("");
    setError(null);
  };

  // Handle login form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (captchaInput !== captchaValue) {
      setError("Invalid captcha code.");
      handleCaptchaRefresh();
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/identity/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username,
          password: password,
          captcha: captchaInput,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Login failed.");
        setLoading(false);
        handleCaptchaRefresh();
        return;
      }

      const responseData = {
        userId: "12345",
        username,
        token: "dummy-token-xyz",
      };
      console.log("Received:", responseData);
      navigate("/dashboard");
    } catch (err) {
      setError("Network error. Please try again.");
      setLoading(false);
      handleCaptchaRefresh();
    }
  };

  return (
    <div className="au-bg">
      <div className="au-card">
        <div className="au-tabs">
          <span className="au-active">Login</span>
          <span
            onClick={handleRegisterClick}
            style={{ cursor: "pointer", color: "#692483" }}
          >
            Create New Account
          </span>
        </div>
        <form className="au-login-form" onSubmit={handleSubmit}>
          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Customer ID"
            required
          />
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter Password"
            required
          />
          <label>Enter Captcha Code</label>
          <div className="au-captcha-row">
            <input
              type="text"
              value={captchaInput}
              onChange={(e) => setCaptchaInput(e.target.value)}
              required
              autoComplete="off"
            />
            <div className="au-captcha-img" aria-label="captcha">
              {captchaValue}
            </div>
            <button
              className="au-captcha-refresh"
              type="button"
              onClick={handleCaptchaRefresh}
              aria-label="Refresh captcha"
            >
              &#x21bb;
            </button>
          </div>
          {error && (
            <div
              style={{
                color: "red",
                marginBottom: "1rem",
                fontWeight: "600",
              }}
            >
              {error}
            </div>
          )}
          <button className="au-btn" type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
          <div className="au-links">
            <a href="/retrieve-username">Forgot Username</a>
            <a href="/forgot-password">Forgot/Unlock Password</a>
          </div>
        </form>
        <div className="au-important">
          <strong>Important</strong>
          <p>
            Existing DFCL NetBanking customer: Login using your Username and
            Password. You will be redirect to the Dashboard.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;