import { useState } from "react";
import "./App.css";
import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard";
import UploadDocument from "./UploadDocument";
import ResumeShortlisting from "./ResumeShortlisting";
import Summarization from "./Summarization";
import InvoiceVerification from "./InvoiceVerification";
import DocumentAnalysis from "./DocumentAnalysis";
import SmartQA from "./SmartQA";
import FraudDetection from "./FraudDetection";
import SecureDocumentVault from "./SecureDocumentVault";

/* =========================================================
   AI RESULT SECTIONS
   ========================================================= */

const RESULT_SECTIONS = [
  "DOCUMENT TYPE",
  "PROFESSIONAL SUMMARY",
  "KEY INFORMATION",
  "SKILLS",
  "EDUCATION",
  "EXPERIENCE",
  "PROJECTS",
  "CERTIFICATIONS",
  "STRENGTHS",
  "RECOMMENDATIONS",
];

/* =========================================================
   FORMAT GEMINI ANALYSIS
   ========================================================= */

function formatAnalysis(text) {
  if (!text) return [];

  const cleanText = String(text)
    .replace(/\r/g, "")
    .replace(/\*\*/g, "")
    .replace(/#{1,6}\s*/g, "")
    .trim();

  if (!cleanText) return [];

  /*
   * UDIS must support ANY document.
   *
   * We therefore do NOT force the document into
   * resume-specific sections.
   *
   * The AI response is preserved as much as possible.
   */

  const lines = cleanText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const sections = [];
  let currentTitle = "AI DOCUMENT ANALYSIS";
  let currentContent = [];

  const flushSection = () => {
    const content = currentContent
      .join("\n")
      .trim();

    if (content) {
      sections.push({
        title: currentTitle,
        content,
      });
    }

    currentContent = [];
  };

  for (const line of lines) {
    /*
     * Detect only lines that LOOK like headings.
     *
     * Examples:
     * DOCUMENT TYPE
     * DOCUMENT TYPE:
     * PROFESSIONAL SUMMARY
     * KEY INFORMATION
     *
     * We do NOT search for heading words inside
     * normal sentences.
     */

    const headingMatch = line.match(
      /^([A-Z][A-Z0-9 &/_-]{2,60})(?::)?$/
    );

    if (headingMatch) {
      const possibleHeading =
        headingMatch[1]
          .trim()
          .replace(/\s+/g, " ");

      /*
       * A heading normally contains several words
       * or is explicitly written in uppercase.
       *
       * Ignore very short accidental matches.
       */

      if (
        possibleHeading.length >= 3 &&
        !/^\d+$/.test(possibleHeading)
      ) {
        flushSection();

        currentTitle = possibleHeading;
        continue;
      }
    }

    currentContent.push(line);
  }

  flushSection();

  /*
   * If the AI returned one continuous paragraph
   * without headings, keep ALL of it.
   */

  if (sections.length === 0) {
    return [
      {
        title: "AI DOCUMENT ANALYSIS",
        content: cleanText,
      },
    ];
  }

  /*
   * Remove accidental duplicate sections only when
   * the title AND content are effectively identical.
   *
   * We do NOT merge sections just because their titles
   * happen to be the same.
   */

  const finalSections = [];

  sections.forEach((section) => {
    const duplicate = finalSections.some(
      (existing) =>
        existing.title === section.title &&
        existing.content === section.content
    );

    if (!duplicate) {
      finalSections.push(section);
    }
  });

  return finalSections;
}
/* =========================================================
   SECTION ICONS
   ========================================================= */

function getSectionIcon(title) {
  const icons = {
    "DOCUMENT TYPE": "📄",
    "PROFESSIONAL SUMMARY": "✦",
    "KEY INFORMATION": "◈",
    SKILLS: "⚙",
    EDUCATION: "🎓",
    EXPERIENCE: "💼",
    PROJECTS: "▣",
    CERTIFICATIONS: "🏆",
    STRENGTHS: "◆",
    RECOMMENDATIONS: "✓",
    "AI DOCUMENT ANALYSIS": "✦",
  };

  return icons[title] || "•";
}

/* =========================================================
   SECTION ACCENT
   ========================================================= */

function getSectionAccent(title) {
  if (title === "RECOMMENDATIONS") {
    return "#36d399";
  }

  if (title === "DOCUMENT TYPE") {
    return "#60a5fa";
  }

  return "#7c9cff";
}

/* =========================================================
   RENDER AI CONTENT
   ========================================================= */

function renderSectionContent(
  content,
  title
) {
  if (!content) {
    return (
      <p style={styles.emptyText}>
        No additional information was
        returned for this section.
      </p>
    );
  }

  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  /*
   * KEY INFORMATION
   */

  if (title === "KEY INFORMATION") {
    const information = [];

    lines.forEach((line) => {
      const cleaned = line
        .replace(/^[-•]\s*/, "")
        .trim();

      const match = cleaned.match(
        /^([^:]{2,40}):\s*(.+)$/
      );

      if (match) {
        information.push({
          label: match[1].trim(),
          value: match[2].trim(),
        });
      }
    });

    if (information.length > 0) {
      return (
        <div style={styles.infoGrid}>
          {information.map(
            (item, index) => (
              <div
                key={index}
                style={styles.infoItem}
              >
                <span
                  style={styles.infoLabel}
                >
                  {item.label}
                </span>

                <span
                  style={styles.infoValue}
                >
                  {item.value}
                </span>
              </div>
            )
          )}
        </div>
      );
    }
  }

  /*
   * NORMAL CONTENT
   */

  return (
    <div style={styles.contentBody}>
      {lines.map((line, index) => {
        const bullet =
          /^[-•*]\s+/.test(line);

        const cleanLine = line
          .replace(/^[-•*]\s+/, "")
          .trim();

        const labelMatch =
          cleanLine.match(
            /^([^:]{2,50}):\s*(.+)$/
          );

        if (bullet) {
          return (
            <div
              key={index}
              style={styles.bulletRow}
            >
              <span
                style={styles.bullet}
              >
                •
              </span>

              <span>
                {cleanLine}
              </span>
            </div>
          );
        }

        if (
          labelMatch &&
          title !==
            "PROFESSIONAL SUMMARY" &&
          title !==
            "RECOMMENDATIONS"
        ) {
          return (
            <div
              key={index}
              style={styles.labelRow}
            >
              <strong
                style={
                  styles.inlineLabel
                }
              >
                {labelMatch[1]}:
              </strong>

              <span>
                {labelMatch[2]}
              </span>
            </div>
          );
        }

        return (
          <p
            key={index}
            style={styles.paragraph}
          >
            {cleanLine}
          </p>
        );
      })}
    </div>
  );
}
/* =========================================================
   APP
   ========================================================= */

function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);
  const [analysis, setAnalysis] = useState(null);

  /* =======================================================
     RESULTS PAGE
     ======================================================= */

  if (page === "results") {
    const sections = formatAnalysis(
      analysis?.analysis
    );

    const documentName =
      analysis?.document?.filename ||
      analysis?.document?.original_filename ||
      "Uploaded Document";

    const pages =
      analysis?.document?.pages || "-";

    const characters =
      analysis?.document?.characters || "-";

    const documentTypeSection =
      sections.find(
        (section) =>
          section.title === "DOCUMENT TYPE"
      );

    const documentType =
      documentTypeSection?.content ||
      "Document";

    return (
      <div style={styles.resultsPage}>

        {/* =================================================
            HEADER
            ================================================= */}

        <header style={styles.resultsHeader}>

          <button
            onClick={() =>
              setPage("dashboard")
            }
            style={styles.backButton}
          >
            ← Dashboard
          </button>

          <div style={styles.brand}>

            <div style={styles.brandLogo}>
              <img
                src="/logo.jpg"
                alt="UDIS Logo"
                style={styles.logoImage}
              />
            </div>

            <div>
              <strong
                style={styles.brandName}
              >
                UDIS
              </strong>

              <span
                style={styles.brandSubtitle}
              >
                DOCUMENT INTELLIGENCE
              </span>
            </div>

          </div>

        </header>


        {/* =================================================
            MAIN RESULTS
            ================================================= */}

        <main style={styles.resultsMain}>

          {/* HERO */}

          <section style={styles.heroResult}>

            <div
              style={styles.completeBadge}
            >
              <span>✦</span>
              AI ANALYSIS COMPLETE
            </div>

            <h1 style={styles.mainTitle}>
              Document Analysis
              <span
                style={styles.titleAccent}
              >
                {" "}Results
              </span>
            </h1>

            <p
              style={styles.mainDescription}
            >
              UDIS has analyzed your document
              using AI-powered document
              intelligence and structured the
              extracted information below.
            </p>

          </section>


          {/* DOCUMENT OVERVIEW */}

          <section
            style={styles.overviewCard}
          >

            <div
              style={styles.documentIdentity}
            >

              <div
                style={styles.largeDocumentIcon}
              >
                📄
              </div>

              <div
                style={
                  styles.documentIdentityText
                }
              >

                <span
                  style={styles.smallLabel}
                >
                  ANALYZED DOCUMENT
                </span>

                <h2
                  style={styles.documentName}
                >
                  {documentName}
                </h2>

                <span
                  style={styles.documentType}
                >
                  {documentType}
                </span>

              </div>

            </div>


            <div style={styles.statGrid}>

              <div
                style={styles.statCard}
              >
                <span
                  style={styles.statIcon}
                >
                  📑
                </span>

                <div>
                  <span
                    style={styles.statLabel}
                  >
                    PAGES
                  </span>

                  <strong
                    style={styles.statValue}
                  >
                    {pages}
                  </strong>
                </div>
              </div>


              <div
                style={styles.statCard}
              >
                <span
                  style={styles.statIcon}
                >
                  Aa
                </span>

                <div>
                  <span
                    style={styles.statLabel}
                  >
                    CHARACTERS
                  </span>

                  <strong
                    style={styles.statValue}
                  >
                    {characters}
                  </strong>
                </div>
              </div>


              <div
                style={styles.statCard}
              >
                <span
                  style={styles.statIcon}
                >
                  ✓
                </span>

                <div>
                  <span
                    style={styles.statLabel}
                  >
                    STATUS
                  </span>

                  <strong
                    style={{
                      ...styles.statValue,
                      color: "#36d399",
                    }}
                  >
                    Complete
                  </strong>
                </div>
              </div>

            </div>

          </section>


          {/* AI ANALYSIS HEADER */}

          <div
            style={styles.analysisHeader}
          >

            <div>

              <span
                style={styles.sectionEyebrow}
              >
                ✦ INTELLIGENT PROCESSING
              </span>

              <h2
                style={styles.analysisTitle}
              >
                AI Document Analysis
              </h2>

            </div>

            <div
              style={styles.aiStatus}
            >
              <span
                style={styles.statusDot}
              ></span>

              Gemini AI
            </div>

          </div>


          {/* AI RESULT CARDS */}

          <section
            style={styles.analysisGrid}
          >

            {sections.map(
              (section, index) => {

                const accent =
                  getSectionAccent(
                    section.title
                  );

                const fullWidth =
                  section.title ===
                    "PROFESSIONAL SUMMARY" ||
                  section.title ===
                    "RECOMMENDATIONS";

                return (
                  <article
                    key={index}
                    style={{
                      ...styles.analysisCard,

                      ...(fullWidth
                        ? styles.fullWidthCard
                        : {}),
                    }}
                  >

                    <div
                      style={{
                        ...styles.cardAccent,
                        background: accent,
                      }}
                    ></div>


                    <div
                      style={
                        styles.analysisCardHeader
                      }
                    >

                      <div
                        style={{
                          ...styles.sectionIcon,
                          borderColor:
                            `${accent}55`,
                          color: accent,
                        }}
                      >
                        {getSectionIcon(
                          section.title
                        )}
                      </div>

                      <div>

                        <span
                          style={
                            styles.cardNumber
                          }
                        >
                          {String(
                            index + 1
                          ).padStart(2, "0")}
                        </span>

                        <h3
                          style={
                            styles.analysisCardTitle
                          }
                        >
                          {section.title}
                        </h3>

                      </div>

                    </div>


                    <div
                      style={
                        styles.analysisCardContent
                      }
                    >
                      {renderSectionContent(
                        section.content,
                        section.title
                      )}
                    </div>

                  </article>
                );
              }
            )}

          </section>


          {/* EMPTY RESULT FALLBACK */}

          {!analysis?.analysis && (
            <section
              style={styles.emptyCard}
            >

              <div
                style={styles.emptyIcon}
              >
                ✦
              </div>

              <h3>
                No AI analysis available
              </h3>

              <p>
                The document was uploaded
                successfully, but no analysis
                result is currently available.
              </p>

            </section>
          )}


          {/* PROCESSING PIPELINE */}

          <section
            style={styles.pipelineCard}
          >

            <div
              style={styles.pipelineHeader}
            >

              <div>

                <span
                  style={
                    styles.sectionEyebrow
                  }
                >
                  ✦ UDIS WORKFLOW
                </span>

                <h2
                  style={styles.pipelineTitle}
                >
                  Processing Pipeline
                </h2>

              </div>

              <span
                style={
                  styles.pipelineComplete
                }
              >
                ALL STEPS COMPLETE
              </span>

            </div>


            <div
              style={styles.pipelineSteps}
            >

              <div
                style={styles.pipelineStep}
              >

                <div
                  style={
                    styles.pipelineCircle
                  }
                >
                  ✓
                </div>

                <div>
                  <strong>
                    Upload
                  </strong>

                  <span>
                    Document received
                  </span>
                </div>

              </div>


              <div
                style={
                  styles.pipelineConnector
                }
              ></div>


              <div
                style={styles.pipelineStep}
              >

                <div
                  style={
                    styles.pipelineCircle
                  }
                >
                  ✓
                </div>

                <div>
                  <strong>
                    OCR
                  </strong>

                  <span>
                    Text extracted
                  </span>
                </div>

              </div>


              <div
                style={
                  styles.pipelineConnector
                }
              ></div>


              <div
                style={styles.pipelineStep}
              >

                <div
                  style={
                    styles.pipelineCircle
                  }
                >
                  ✓
                </div>

                <div>
                  <strong>
                    AI Analysis
                  </strong>

                  <span>
                    Document analyzed
                  </span>
                </div>

              </div>


              <div
                style={
                  styles.pipelineConnector
                }
              ></div>


              <div
                style={styles.pipelineStep}
              >

                <div
                  style={
                    styles.pipelineCircle
                  }
                >
                  ✓
                </div>

                <div>
                  <strong>
                    Results
                  </strong>

                  <span>
                    Ready to review
                  </span>
                </div>

              </div>

            </div>

          </section>


          {/* ACTION BUTTONS */}

          <div style={styles.actionArea}>

            <button
              onClick={() =>
                setPage("upload")
              }
              style={styles.primaryAction}
            >
              Analyze Another Document
              <span>→</span>
            </button>

            <button
              onClick={() =>
                setPage("dashboard")
              }
              style={styles.secondaryAction}
            >
              Return to Dashboard
            </button>

          </div>


          <footer
            style={styles.resultsFooter}
          >
            UDIS — Unified Document
            Intelligence System

            <span>•</span>

            AI-powered document processing
          </footer>

        </main>

      </div>
    );
  }


  /* =======================================================
     UPLOAD DOCUMENT
     ======================================================= */
  if (page === "resume-shortlisting") {
  return (
    <ResumeShortlisting
      onBack={() => setPage("dashboard")}
    />
  );
}
if (page === "summarization") {
  return (
    <Summarization
      onBack={() => setPage("dashboard")}
    />
  );
}
if (page === "invoice-verification") {
  return (
    <InvoiceVerification
      onBack={() => setPage("dashboard")}
    />
  );
}
if (page === "document-analysis") {
  return (
    <DocumentAnalysis
      analysis={analysis}
      onBack={() => setPage("dashboard")}
      onUpload={() => {
        setAnalysis(null);
        setPage("upload");
      }}
    />
  );
}
if (page === "smart-qa") {
  return (
    <SmartQA
      onBack={() => setPage("dashboard")}
      documentId={analysis?.document?.id}
    />
  );
}
if (page === "fraud-detection") {
  return (
    <FraudDetection
      onBack={() => setPage("dashboard")}
    />
  );
}
if (page === "secure-vault") {
  return (
    <SecureDocumentVault
      onBack={() => setPage("dashboard")}
    />
  );
}
 if (page === "upload") {
  return (
      <UploadDocument
        onBack={() =>
          setPage("dashboard")
        }
        onAnalysisComplete={(result) => {
          setAnalysis(result);
          setPage("document-analysis");
        }}
      />
    );
  }


  /* =======================================================
     DASHBOARD
     ======================================================= */

  if (page === "dashboard") {
  return (
    <Dashboard
      user={user}
      onLogout={() => {
        setUser(null);
        setPage("home");
      }}
      onUpload={() =>
        setPage("upload")
      }
      onResumeShortlisting={() =>
        setPage("resume-shortlisting")
      }
      onSummarization={() =>
        setPage("summarization")
      }
      onInvoiceVerification={() =>
        setPage("invoice-verification")
      }
      onDocumentAnalysis={() =>
        setPage("document-analysis")
      }
      onSmartQA={() =>
        setPage("smart-qa")
      }
      onFraudDetection={() =>
        setPage("fraud-detection")
      }
      onSecurityCenter={() =>
        setPage("secure-vault")
      }
    />
  );
}


  /* =======================================================
     LOGIN
     ======================================================= */

  if (page === "login") {
    return (
      <Login
        onBack={() =>
          setPage("home")
        }
        onRegister={() =>
          setPage("register")
        }
        onLoginSuccess={(
          loggedInUser
        ) => {
          setUser(loggedInUser);
          setPage("dashboard");
        }}
      />
    );
  }


  /* =======================================================
     REGISTER
     ======================================================= */

  if (page === "register") {
    return (
      <Register
        onBack={() =>
          setPage("home")
        }
        onLogin={() =>
          setPage("login")
        }
      />
    );
  }
    /* =======================================================
     HOME PAGE
     ======================================================= */

  return (
    <div className="app">

      {/* =================================================
          BACKGROUND VIDEO
          ================================================= */}

      <video
        className="background-video"
        autoPlay
        loop
        muted
        playsInline
      >
        <source
          src="/background.mp4"
          type="video/mp4"
        />
      </video>

      <div className="video-overlay"></div>


      {/* =================================================
          NAVBAR
          ================================================= */}

      <header className="navbar">

        <div className="logo">

          <div className="logo-image-box">

            <img
              src="/logo.jpg"
              alt="UDIS Logo"
            />

          </div>

          <span>
            UDIS
          </span>

        </div>


        <nav className="nav-links">

          <a href="#home">
            <span className="nav-icon">
              ⌂
            </span>
            Home
          </a>

          <a href="#features">
            <span className="nav-icon">
              ✦
            </span>
            Features
          </a>

          <a href="#about">
            <span className="nav-icon">
              ⓘ
            </span>
            About
          </a>

          <a href="#contact">
            <span className="nav-icon">
              ✉
            </span>
            Contact
          </a>

        </nav>


        <div className="nav-buttons">

          <button
            className="login-btn"
            onClick={() =>
              setPage("login")
            }
          >
            Login
          </button>

          <button
            className="register-btn"
            onClick={() =>
              setPage("register")
            }
          >
            Register
          </button>

        </div>

      </header>


      {/* =================================================
          HERO
          ================================================= */}

      <main
        className="hero"
        id="home"
      >

        <div className="hero-content">

          <div className="badge">
            ✦ &nbsp; AI POWERED PLATFORM
          </div>

          <h1>
            Unified Document
            <br />
            Intelligence
            <br />
            Platform
          </h1>

          <p>
            Upload. Analyze. Summarize. Search.
            Understand. Everything you need to
            work with documents intelligently
            using Artificial Intelligence in one
            secure platform.
          </p>

          <button
            className="get-started"
            onClick={() =>
              setPage("login")
            }
          >
            Get Started
            <span>
              →
            </span>
          </button>

        </div>


        {/* HERO CARD */}

        <div className="hero-card">

          <div className="card-logo">

            <img
              src="/logo.jpg"
              alt="UDIS Logo"
            />

          </div>

          <h2>
            UDIS
          </h2>

          <p>
            Unified Document Intelligence System
          </p>

          <div className="card-divider"></div>

          <div className="card-items">

            <span>
              AI
            </span>

            <span>
              DOCUMENTS
            </span>

            <span>
              SEARCH
            </span>

            <span>
              ANALYTICS
            </span>

          </div>

        </div>

      </main>


      {/* =================================================
          FEATURES
          ================================================= */}

      <section
        className="features-section"
        id="features"
      >

        <div className="section-heading">

          <span className="section-badge">
            ✦ POWERFUL AI FEATURES
          </span>

          <h2>
            Intelligent Document
            <br />

            <span>
              Processing & Analysis
            </span>
          </h2>

          <p>
            UDIS combines Artificial Intelligence
            with advanced document processing
            to make your documents easier to
            understand, analyze and manage.
          </p>

        </div>


        <div className="features-grid">

          <div className="feature-card">

            <div className="feature-icon">
              📄
            </div>

            <h3>
              Document Analysis
            </h3>

            <p>
              Extract and analyze important
              information from uploaded documents
              using AI-powered processing.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              ✦
            </div>

            <h3>
              AI Summarization
            </h3>

            <p>
              Convert lengthy documents and
              research papers into concise and
              meaningful summaries.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              🔍
            </div>

            <h3>
              Smart Search
            </h3>

            <p>
              Quickly find important information
              inside your documents with
              intelligent document search.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              🛡
            </div>

            <h3>
              Fraud Detection
            </h3>

            <p>
              Detect suspicious or potentially
              fraudulent information in important
              documents.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              📊
            </div>

            <h3>
              Invoice Verification
            </h3>

            <p>
              Analyze invoices and verify
              calculations and important
              financial information automatically.
            </p>

          </div>


          <div className="feature-card">

            <div className="feature-icon">
              🔐
            </div>

            <h3>
              Secure Authentication
            </h3>

            <p>
              Protect sensitive documents with
              secure authentication and biometric
              security features.
            </p>

          </div>

        </div>

      </section>


      {/* =================================================
          ABOUT
          ================================================= */}

      <section
        className="about-section"
        id="about"
      >

        <div className="about-content">

          <span className="section-badge">
            ✦ ABOUT UDIS
          </span>

          <h2>
            One Platform for
            <br />

            <span>
              Smarter Documents
            </span>
          </h2>

          <p>
            Unified Document Intelligence System
            (UDIS) is an AI-powered platform
            designed to upload, process, analyze,
            summarize and secure different types
            of documents in one intelligent
            environment.
          </p>

        </div>

      </section>


      {/* =================================================
          CONTACT
          ================================================= */}

      <section
        className="contact-section"
        id="contact"
      >

        <div className="contact-card">

          <span className="section-badge">
            ✦ CONTACT
          </span>

          <h2>
            Get in Touch
          </h2>

          <p>
            Have questions about UDIS? Connect
            with us and learn more about our
            intelligent document platform.
          </p>

          <button
            className="get-started"
            onClick={() =>
              setPage("login")
            }
          >
            Get Started
            <span>
              →
            </span>
          </button>

        </div>

      </section>


      {/* =================================================
          FOOTER
          ================================================= */}

      <footer className="footer">

        <p>
          © 2026 UDIS — Unified Document
          Intelligence System
        </p>

      </footer>

    </div>
  );
}


/* =========================================================
   PROFESSIONAL RESULTS PAGE STYLES
   ========================================================= */

const styles = {

  resultsPage: {
    minHeight: "100vh",

    background:
      "radial-gradient(circle at 50% 0%, #10264a 0%, #050b16 35%, #02050b 100%)",

    color: "#e8eefc",

    fontFamily:
      "Inter, Segoe UI, Arial, sans-serif",
  },


  /* =======================================================
     HEADER
     ======================================================= */

  resultsHeader: {
    height: "78px",

    padding: "0 5%",

    display: "flex",

    alignItems: "center",

    justifyContent: "space-between",

    borderBottom:
      "1px solid rgba(120,160,220,0.12)",

    background:
      "rgba(3,8,18,0.86)",

    backdropFilter:
      "blur(18px)",

    position: "sticky",

    top: 0,

    zIndex: 20,
  },


  backButton: {
    background:
      "rgba(20,38,67,0.7)",

    border:
      "1px solid rgba(100,150,230,0.22)",

    color: "#dbe8ff",

    borderRadius: "10px",

    padding: "11px 17px",

    cursor: "pointer",

    fontSize: "14px",

    fontWeight: 600,
  },


  brand: {
    display: "flex",

    alignItems: "center",

    gap: "12px",
  },


  brandLogo: {
    width: "42px",

    height: "42px",

    borderRadius: "10px",

    overflow: "hidden",

    background: "#fff",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",
  },


  logoImage: {
    width: "100%",

    height: "100%",

    objectFit: "cover",
  },


  brandName: {
    display: "block",

    fontSize: "17px",

    letterSpacing: "1px",
  },


  brandSubtitle: {
    display: "block",

    fontSize: "8px",

    color: "#68748b",

    letterSpacing: "1.5px",

    marginTop: "3px",
  },


  /* =======================================================
     MAIN
     ======================================================= */

  resultsMain: {
    width: "min(1180px, 92%)",

    margin: "0 auto",

    padding: "55px 0 70px",
  },


  heroResult: {
    textAlign: "center",

    marginBottom: "42px",
  },


  completeBadge: {
    display: "inline-flex",

    alignItems: "center",

    gap: "8px",

    padding: "8px 15px",

    borderRadius: "999px",

    border:
      "1px solid rgba(65,145,255,0.35)",

    background:
      "rgba(30,100,220,0.09)",

    color: "#68aaff",

    fontSize: "11px",

    fontWeight: 700,

    letterSpacing: "1.8px",
  },


  mainTitle: {
    fontSize:
      "clamp(34px, 5vw, 54px)",

    lineHeight: 1.08,

    margin:
      "22px 0 14px",

    fontWeight: 800,

    letterSpacing: "-1.5px",
  },


  titleAccent: {
    color: "#6ea8ff",
  },


  mainDescription: {
    maxWidth: "700px",

    margin: "0 auto",

    color: "#8491a8",

    lineHeight: 1.7,

    fontSize: "15px",
  },


  /* =======================================================
     DOCUMENT OVERVIEW
     ======================================================= */

  overviewCard: {
    background:
      "linear-gradient(145deg, rgba(13,28,52,0.96), rgba(5,14,27,0.96))",

    border:
      "1px solid rgba(91,143,221,0.18)",

    borderRadius: "20px",

    padding: "28px",

    marginBottom: "45px",

    boxShadow:
      "0 25px 70px rgba(0,0,0,0.28)",
  },


  documentIdentity: {
    display: "flex",

    alignItems: "center",

    gap: "18px",

    marginBottom: "25px",
  },


  largeDocumentIcon: {
    width: "62px",

    height: "62px",

    borderRadius: "15px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    fontSize: "28px",

    background:
      "rgba(55,120,255,0.12)",

    border:
      "1px solid rgba(80,140,255,0.22)",
  },


  documentIdentityText: {
    minWidth: 0,
  },


  smallLabel: {
    display: "block",

    color: "#65758f",

    fontSize: "10px",

    fontWeight: 700,

    letterSpacing: "1.5px",

    marginBottom: "5px",
  },


  documentName: {
    margin: 0,

    fontSize: "21px",

    wordBreak: "break-word",
  },


  documentType: {
    display: "inline-block",

    marginTop: "7px",

    color: "#71aaff",

    fontSize: "12px",

    fontWeight: 600,
  },


  statGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(180px, 1fr))",

    gap: "12px",
  },


  statCard: {
    display: "flex",

    alignItems: "center",

    gap: "13px",

    padding: "15px",

    borderRadius: "13px",

    background:
      "rgba(4,12,25,0.62)",

    border:
      "1px solid rgba(100,145,210,0.12)",
  },


  statIcon: {
    width: "38px",

    height: "38px",

    borderRadius: "10px",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    background:
      "rgba(73,126,225,0.11)",

    color: "#73a9ff",

    fontWeight: 700,
  },


  statLabel: {
    display: "block",

    fontSize: "9px",

    color: "#66758c",

    letterSpacing: "1.2px",

    fontWeight: 700,

    marginBottom: "4px",
  },


  statValue: {
    display: "block",

    fontSize: "15px",

    color: "#dce8fb",
  },


  /* =======================================================
     AI HEADER
     ======================================================= */

  analysisHeader: {
    display: "flex",

    justifyContent:
      "space-between",

    alignItems: "end",

    gap: "20px",

    marginBottom: "20px",
  },


  sectionEyebrow: {
    color: "#6da6ff",

    fontSize: "10px",

    fontWeight: 700,

    letterSpacing: "1.7px",
  },


  analysisTitle: {
    margin: "7px 0 0",

    fontSize: "27px",

    color: "#f0f5ff",
  },


  aiStatus: {
    padding: "8px 13px",

    border:
      "1px solid rgba(54,211,153,0.2)",

    background:
      "rgba(54,211,153,0.07)",

    borderRadius: "999px",

    color: "#69dca9",

    fontSize: "11px",

    fontWeight: 700,

    display: "flex",

    alignItems: "center",

    gap: "7px",
  },


  statusDot: {
    width: "7px",

    height: "7px",

    borderRadius: "50%",

    background: "#36d399",

    boxShadow:
      "0 0 10px rgba(54,211,153,0.8)",
  },


  /* =======================================================
     ANALYSIS CARDS
     ======================================================= */

  analysisGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(340px, 1fr))",

    gap: "18px",
  },


  analysisCard: {
    position: "relative",

    overflow: "hidden",

    background:
      "linear-gradient(145deg, rgba(11,24,45,0.96), rgba(5,12,24,0.96))",

    border:
      "1px solid rgba(91,143,221,0.16)",

    borderRadius: "17px",

    minHeight: "180px",

    boxShadow:
      "0 16px 45px rgba(0,0,0,0.18)",
  },


  fullWidthCard: {
    gridColumn: "1 / -1",
  },


  cardAccent: {
    position: "absolute",

    left: 0,

    top: 0,

    width: "3px",

    height: "100%",
  },


  analysisCardHeader: {
    display: "flex",

    alignItems: "center",

    gap: "13px",

    padding:
      "20px 22px 12px",
  },


  sectionIcon: {
    width: "42px",

    height: "42px",

    flexShrink: 0,

    borderRadius: "11px",

    border: "1px solid",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    fontSize: "18px",

    background:
      "rgba(80,130,220,0.07)",
  },


  cardNumber: {
    display: "block",

    color: "#53647e",

    fontSize: "9px",

    letterSpacing: "1.4px",

    fontWeight: 700,

    marginBottom: "2px",
  },


  analysisCardTitle: {
    margin: 0,

    fontSize: "15px",

    letterSpacing: "0.2px",

    color: "#eaf1ff",
  },


  analysisCardContent: {
    padding:
      "5px 22px 23px 77px",

    color: "#aebbd0",

    fontSize: "13.5px",

    lineHeight: 1.75,
  },


  contentBody: {
    width: "100%",
  },


  paragraph: {
    margin:
      "0 0 9px",
  },


  bulletRow: {
    display: "flex",

    alignItems: "flex-start",

    gap: "9px",

    marginBottom: "8px",
  },


  bullet: {
    color: "#6da6ff",

    fontWeight: 900,

    marginTop: "1px",
  },


  labelRow: {
    marginBottom: "9px",
  },


  inlineLabel: {
    color: "#d7e4fb",

    marginRight: "5px",
  },


  infoGrid: {
    display: "grid",

    gridTemplateColumns:
      "repeat(auto-fit, minmax(190px, 1fr))",

    gap: "10px",
  },


  infoItem: {
    padding: "13px",

    borderRadius: "10px",

    background:
      "rgba(3,10,21,0.55)",

    border:
      "1px solid rgba(100,145,210,0.1)",
  },


  infoLabel: {
    display: "block",

    color: "#64748b",

    fontSize: "10px",

    fontWeight: 700,

    textTransform:
      "uppercase",

    letterSpacing: "0.8px",

    marginBottom: "5px",
  },


  infoValue: {
    display: "block",

    color: "#dbe7f9",

    fontSize: "13px",

    lineHeight: 1.5,

    wordBreak: "break-word",
  },


  emptyText: {
    color: "#64748b",

    margin: 0,
  },


  emptyCard: {
    padding: "45px",

    textAlign: "center",

    borderRadius: "17px",

    background:
      "rgba(10,22,40,0.9)",

    border:
      "1px solid rgba(100,145,210,0.15)",

    marginTop: "18px",
  },


  emptyIcon: {
    fontSize: "30px",

    color: "#6da6ff",

    marginBottom: "10px",
  },


  /* =======================================================
     PIPELINE
     ======================================================= */

  pipelineCard: {
    marginTop: "38px",

    padding: "26px",

    borderRadius: "18px",

    background:
      "linear-gradient(145deg, rgba(11,25,46,0.95), rgba(5,13,26,0.95))",

    border:
      "1px solid rgba(91,143,221,0.15)",
  },


  pipelineHeader: {
    display: "flex",

    alignItems: "center",

    justifyContent:
      "space-between",

    gap: "20px",

    marginBottom: "28px",
  },


  pipelineTitle: {
    margin: "6px 0 0",

    fontSize: "21px",
  },


  pipelineComplete: {
    color: "#4fd99f",

    border:
      "1px solid rgba(54,211,153,0.2)",

    background:
      "rgba(54,211,153,0.06)",

    borderRadius: "999px",

    padding: "7px 11px",

    fontSize: "9px",

    fontWeight: 800,

    letterSpacing: "1px",
  },


  pipelineSteps: {
    display: "flex",

    alignItems: "center",

    justifyContent:
      "space-between",

    gap: "12px",
  },


  pipelineStep: {
    display: "flex",

    alignItems: "center",

    gap: "10px",

    minWidth: 0,
  },


  pipelineCircle: {
    width: "36px",

    height: "36px",

    flexShrink: 0,

    borderRadius: "50%",

    display: "flex",

    alignItems: "center",

    justifyContent: "center",

    background:
      "rgba(54,211,153,0.1)",

    border:
      "1px solid rgba(54,211,153,0.35)",

    color: "#51dca3",

    fontWeight: 800,
  },


  pipelineConnector: {
    height: "1px",

    flex: 1,

    minWidth: "25px",

    background:
      "linear-gradient(90deg, rgba(54,211,153,0.4), rgba(90,140,210,0.15))",
  },


  /* =======================================================
     ACTIONS
     ======================================================= */

  actionArea: {
    display: "flex",

    justifyContent:
      "center",

    alignItems: "center",

    flexWrap: "wrap",

    gap: "12px",

    marginTop: "38px",
  },


  primaryAction: {
    border: "none",

    borderRadius: "11px",

    padding: "13px 21px",

    background:
      "linear-gradient(135deg, #3979f6, #5a8cff)",

    color: "#fff",

    fontWeight: 700,

    fontSize: "13px",

    cursor: "pointer",

    boxShadow:
      "0 10px 30px rgba(55,120,246,0.25)",
  },


  secondaryAction: {
    border:
      "1px solid rgba(100,145,210,0.2)",

    borderRadius: "11px",

    padding: "12px 20px",

    background:
      "rgba(15,29,51,0.8)",

    color: "#b9c7db",

    fontWeight: 600,

    fontSize: "13px",

    cursor: "pointer",
  },


  /* =======================================================
     FOOTER
     ======================================================= */

  resultsFooter: {
    textAlign: "center",

    color: "#4f6078",

    fontSize: "11px",

    marginTop: "48px",

    display: "flex",

    justifyContent:
      "center",

    gap: "9px",

    flexWrap: "wrap",
  },
};


export default App;