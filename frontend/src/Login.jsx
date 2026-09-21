import { useState } from "react";
import "./Login.css";

function EyeIcon({ visible }) {
  return visible ? (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3.1 3.8" />
      <path d="M6.6 6.6C3.6 8.7 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 3.4-.6" />
    </svg>
  );
}

function Login({ onBack, onRegister, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email,
            password: password,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        onLoginSuccess(data.user);
      } else {
        alert(data.message);
      }
    } catch (error) {
      console.error(error);

      alert(
        "Unable to connect to the UDIS server. Please make sure the Flask backend is running."
      );
    }
  };

  return (
    <div className="login-page">

      <div className="login-background"></div>

      <div className="login-container">

        {/* Back Button */}
        <button
          className="back-button"
          onClick={onBack}
        >
          ← Back
        </button>

        {/* Logo */}
        <div className="login-logo">
          <img
            src="/logo.jpg"
            alt="UDIS Logo"
          />
        </div>

        {/* Heading */}
        <h1>WELCOME</h1>

        <p className="login-subtitle">
          Sign in to your UDIS account
        </p>

        {/* Login Form */}
        <form onSubmit={handleLogin}>

          {/* Email */}
          <div className="input-group">

            <label>
              Email Address
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
            />

          </div>


          {/* Password */}
          <div className="input-group">

            <label>
              Password
            </label>

            <div className="password-wrapper">

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label="Show or hide password"
              >
                <EyeIcon
                  visible={showPassword}
                />
              </button>

            </div>

          </div>


          {/* Login Options */}
          <div className="login-options">

            <label>
              <input type="checkbox" />
              Remember me
            </label>

            <button
              type="button"
              className="forgot-password"
            >
              Forgot Password?
            </button>

          </div>


          {/* Login Button */}
          <button
            type="submit"
            className="login-submit"
          >
            Sign In
            <span>→</span>
          </button>

        </form>


        {/* Register */}
        <p className="register-text">

          Don't have an account?

          <button
            type="button"
            onClick={onRegister}
          >
            Create Account
          </button>

        </p>

      </div>

    </div>
  );
}

export default Login;