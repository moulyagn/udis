import React, { useState } from "react";
import "./FraudDetection.css";

function FraudDetection({ onBack }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!file) {
      setResult({
        success: false,
        message: "Please upload a certificate first."
      });
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://127.0.0.1:5000/api/fraud-detection",
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Fraud detection failed."
        );
      }

      setResult(data);

    } catch (error) {
      console.error("Fraud detection error:", error);

      setResult({
        success: false,
        message:
          error.message ||
          "Unable to analyze the document."
      });

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fraud-page">

      {/* HEADER */}

      <header className="fraud-header">

        <button
          className="fraud-back-button"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="fraud-brand">

          <div className="fraud-logo">
            <img
              src="/logo.jpg"
              alt="UDIS Logo"
            />
          </div>

          <div>
            <strong>UDIS</strong>
            <span>DOCUMENT INTELLIGENCE</span>
          </div>

        </div>

      </header>


      {/* MAIN */}

      <main className="fraud-container">

        <section className="fraud-hero">

          <span className="fraud-badge">
            ✦ DOCUMENT SECURITY
          </span>

          <h1>
            Fraud Detection
          </h1>

          <p>
            Upload a certificate or document and
            let UDIS analyze it for suspicious
            patterns and possible manipulation.
          </p>

        </section>


        {/* UPLOAD CARD */}

        <section className="fraud-upload-card">

          <div className="fraud-card-title">
            <span>⬢</span>
            Upload Certificate
          </div>

          <label className="fraud-upload-area">

            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
            />

            <div className="fraud-upload-icon">
              📄
            </div>

            <h3>
              {file
                ? file.name
                : "Choose a certificate"}
            </h3>

            <p>
              PDF, PNG, JPG or JPEG
            </p>

          </label>


          <button
            className="fraud-analyze-button"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading
              ? "Analyzing..."
              : "Analyze for Fraud →"}
          </button>

        </section>


        {/* RESULT */}

        {result && (

          <section
            className={
              result.success
                ? "fraud-result-card"
                : "fraud-error-card"
            }
          >

            <div className="fraud-card-title">
              <span>✦</span>
              Fraud Detection Result
            </div>

            {result.success ? (

              <>

                <div className="fraud-status">
                  {result.status ||
                    "Analysis Complete"}
                </div>

                {result.risk_score !== undefined && (
                  <div className="fraud-risk">
                    Risk Score:{" "}
                    <strong>
                      {result.risk_score}%
                    </strong>
                  </div>
                )}

                {result.summary && (
                  <p className="fraud-summary">
                    {result.summary}
                  </p>
                )}

                {result.concerns &&
                  result.concerns.length > 0 && (

                  <div className="fraud-concerns">

                    <h3>
                      Detected Concerns
                    </h3>

                    <ul>
                      {result.concerns.map(
                        (concern, index) => (
                          <li key={index}>
                            {concern}
                          </li>
                        )
                      )}
                    </ul>

                  </div>

                )}

              </>

            ) : (

              <p className="fraud-error-message">
                {result.message}
              </p>

            )}

          </section>

        )}

      </main>

    </div>
  );
}

export default FraudDetection;