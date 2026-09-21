import { useState } from "react";
import "./Dashboard.css";

function Dashboard({
  user,
  onLogout,
  onUpload,
  onResumeShortlisting,
  onSummarization,
  onInvoiceVerification,
  onDocumentAnalysis,
  onSmartQA,
  onFraudDetection,
  onSecurityCenter,
}) {
  const [showSettings, setShowSettings] = useState(false);
  const userName = user?.full_name || "User";
  const [profilePhoto, setProfilePhoto] = useState(null);

  return (
    <div className="dashboard-page">

      {/* ================= SIDEBAR ================= */}
      <aside className="dashboard-sidebar">

        {/* BRAND */}
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <img src="/logo.jpg" alt="UDIS Logo" />
          </div>

          <div>
            <h2>UDIS</h2>
            <span>AI DOCUMENT INTELLIGENCE</span>
          </div>
        </div>

        {/* WORKSPACE */}
        <div className="sidebar-label">
          WORKSPACE
        </div>

        <nav className="sidebar-nav">

          <a href="#dashboard" className="sidebar-link active">
            <span>⌂</span>
            Dashboard
          </a>

          <button
            className="sidebar-link"
            onClick={onUpload}
          >
            <span>↥</span>
            Upload Documents
          </button>


        </nav>

        {/* AI INTELLIGENCE */}
        <div className="sidebar-label">
          AI INTELLIGENCE
        </div>

        <nav className="sidebar-nav">

          <button
            className="sidebar-link"
            onClick={onSummarization}
          >
            <span>✦</span>
            AI Summarization
          </button>

          <a href="#analysis" className="sidebar-link">
            <span>◈</span>
            Document Analysis
          </a>

          <a href="#search" className="sidebar-link">
            <span>⌕</span>
            Smart Q&A
          </a>

          <button
            className="sidebar-link"
            onClick={onResumeShortlisting}
          >
            <span>👥</span>
            Resume Skill Shortlisting
          </button>

        </nav>

        {/* VERIFICATION & SECURITY */}
        <div className="sidebar-label">
          VERIFICATION & SECURITY
        </div>

        <nav className="sidebar-nav">

          <a href="#invoice" className="sidebar-link">
            <span>▣</span>
            Invoice Verification
          </a>

          <a href="#fraud" className="sidebar-link">
            <span>⬢</span>
            Fraud Detection
          </a>

          <button
            className="sidebar-link"
            onClick={() => onSecurityCenter?.()}
          >
            <span>◇</span>
            Secure Document Vault
          </button>

        </nav>

        {/* BOTTOM */}
        <div className="sidebar-bottom">

          <button
            className="sidebar-link"
            onClick={() => setShowSettings(true)}
          >
            <span>⚙</span>
            Settings
          </button>
          <button
            className="sidebar-logout"
            onClick={onLogout}
          >
          <span>↪</span>
            Logout
          </button>

        </div>

      </aside>


      {/* ================= MAIN ================= */}
      <main className="dashboard-main">

        {/* TOP BAR */}
        <header className="dashboard-topbar">

          <div className="topbar-search">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search documents, analysis, activity..."
            />
          </div>

          <div className="topbar-right">

            <button className="notification-button">
              ♢
              <span className="notification-dot"></span>
            </button>

            <div className="profile-mini">

              <div className="profile-avatar">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div>
                <strong>{userName}</strong>
                <span>Active session</span>
              </div>

            </div>

          </div>

        </header>


        {/* ================= DASHBOARD CONTENT ================= */}
        <div
          className="dashboard-content"
          id="dashboard"
        >

          {/* ================= WELCOME ================= */}
          <section className="welcome-section">

            <div>

              <span className="workspace-badge">
                ✦ UDIS INTELLIGENCE WORKSPACE
              </span>

              <h1>
                Welcome back,
                <br />
                <span>{userName}</span>
              </h1>

              <p>
                Your intelligent workspace for analyzing,
                understanding and securing documents.
              </p>

            </div>

            <button
              className="primary-action"
              onClick={onUpload}
            >
              <span>↥</span>
              Upload Document
            </button>

          </section>

          {/* ================= INTELLIGENT TOOLS ================= */}
          <section className="dashboard-module">

            <div className="module-heading">

              <div>

                <span className="module-label">
                  ✦ INTELLIGENT TOOLS
                </span>

                <h2>
                  Quick Actions
                </h2>

                <p>
                  Start working with your documents using
                  UDIS AI capabilities.
                </p>

              </div>

            </div>


            {/* ================= TOOLS GRID ================= */}
            <div className="tools-grid">


              {/* 01 — UPLOAD & ANALYZE */}
              <div className="tool-card featured-tool">

                <div className="tool-top">

                  <div className="tool-icon">
                    ↥
                  </div>

                  <span className="tool-status">
                    READY
                  </span>

                </div>

                <h3>
                  Upload & Analyze
                </h3>

                <p>
                  Upload a document and let UDIS automatically
                  extract and analyze its contents.
                </p>

                <button onClick={onUpload}>
                  Start Analysis →
                </button>

              </div>


              {/* 02 — AI SUMMARIZATION */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ✦
                  </div>

                  <span className="tool-status">
                    AI
                  </span>

                </div>

                <h3>
                  AI Summarization
                </h3>

                <p>
                  Turn lengthy documents and research papers
                  into clear, concise summaries.
                </p>

                <button onClick={onSummarization}>
                  Summarize →
                </button>

              </div>


              {/* 03 — DOCUMENT ANALYSIS */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ◈
                  </div>

                  <span className="tool-status">
                    AI
                  </span>

                </div>

                <h3>
                  Document Analysis
                </h3>

                <p>
                  Analyze agreements, contracts, property papers,
                  certificates and other important documents.
                </p>

                <button onClick={onDocumentAnalysis}>
                  Analyze →
                </button>

              </div>


              {/* 05 — RESUME SHORTLISTING */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    👥
                  </div>

                  <span className="tool-status">
                    AI
                  </span>

                </div>

                <h3>
                  Resume Skill Shortlisting
                </h3>

                <p>
                  Compare multiple resumes against required
                  job skills and rank the strongest candidates.
                </p>

                <button onClick={onResumeShortlisting}>
                  Shortlist Candidates →
                </button>

              </div>
              
              {/* 06 — SMART Q&A */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ?
                  </div>

                  <span className="tool-status">
                    AI Q&A
                  </span>

                </div>

                <h3>
                  Smart Q&A
                </h3>

                <p>
                  Ask questions about your uploaded documents
                  and get intelligent answers based on their content.
                </p>

                <button onClick={onSmartQA}>
                  Ask UDIS →
                </button>

              </div>

          
              {/* 06 — INVOICE VERIFICATION */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ▣
                  </div>

                  <span className="tool-status">
                    VERIFY
                  </span>

                </div>

                <h3>
                  Invoice Verification
                </h3>

                <p>
                  Verify invoice calculations, totals, taxes
                  and identify inconsistencies automatically.
                </p>

                <button onClick={onInvoiceVerification}>
                  Verify →
                </button>

              </div>


              {/* 07 — FRAUD DETECTION */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ⬢
                  </div>

                  <span className="tool-status danger">
                    SECURITY
                  </span>

                </div>

                <h3>
                  Fraud Detection
                </h3>

                <p>
                  Detect suspicious patterns, possible document
                  manipulation and potentially fraudulent documents.
                </p>

                <button onClick={onFraudDetection}>
                  Check Document →
                </button>

              </div>


              {/* 08 — SECURE DOCUMENT VAULT */}
              <div className="tool-card">

                <div className="tool-top">

                  <div className="tool-icon">
                    ◇
                  </div>

                  <span className="tool-status">
                    SECURE
                  </span>

                </div>

                <h3>
                  Secure Document Vault
                </h3>

                <p>
                  Store and manage confidential documents such as
                  identity cards, licences, bank documents and certificates.
                </p>

                <button onClick={() => onSecurityCenter?.()}>
                  Open Vault →
                </button>

              </div>


            </div>

          </section>


          {/* ================= RECENT ACTIVITY ================= */}
          <section className="activity-panel dashboard-panel">

            <div className="panel-heading">

              <div>

                <span className="module-label">
                  AI ACTIVITY
                </span>

                <h2>
                  Recent Intelligence Activity
                </h2>

              </div>

            </div>


            <div className="activity-empty">

              <div className="activity-line"></div>

              <div>

                <h3>
                  No recent activity
                </h3>

                <p>
                  Your document analysis, summaries,
                  verification and other AI activity will
                  appear here.
                </p>

              </div>

            </div>

          </section>


        </div>

      </main>
    {/* SETTINGS POPUP */}
{showSettings && (
  <div className="settings-overlay">
    <div className="settings-box">

      <h2>Account Settings</h2>

      <div className="settings-profile">

        <div className="settings-avatar">
          {userName.charAt(0).toUpperCase()}
        </div>

        <label className="profile-photo-button">
            {profilePhoto ? "Change Profile Photo" : "Add Profile Photo"}

          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) {
                setProfilePhoto(URL.createObjectURL(file));
              }
            }}
          />
        </label>
      </div>

      <div className="settings-info">
        <p>
          <strong>Name</strong>
          <span>{user?.full_name || "User"}</span>
        </p>

        <p>
          <strong>Email</strong>
          <span>{user?.email || "Not available"}</span>
        </p>
      </div>

      <div className="settings-actions">

        <button
          className="settings-logout"
          onClick={onLogout}
        >
          ↪ Logout
        </button>

        <button
          className="settings-close"
          onClick={() => setShowSettings(false)}
        >
          Close
        </button>

      </div>

    </div>
  </div>
)}
    </div>
  );
}

export default Dashboard;