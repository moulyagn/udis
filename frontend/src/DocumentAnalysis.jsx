import React from "react";
import "./DocumentAnalysis.css";

function DocumentAnalysis({ analysis, onBack, onUpload }) {
  if (!analysis) {
    return (
      <div className="document-analysis-page">
        <div className="document-analysis-header">
          <button onClick={onBack}>← Dashboard</button>
        </div>

        <div className="document-analysis-hero">
          <span>✦ INTELLIGENT PROCESSING</span>
          <h1>Document Analysis</h1>
          <p>
            Analyze agreements, contracts, property documents and
            other important documents using AI.
          </p>

          <button
            className="document-upload-button"
            onClick={onUpload}
          >
            Upload Document →
          </button>
        </div>
      </div>
    );
  }

  const data = typeof (analysis.analysis || analysis.verification || analysis) === "string"
  ? JSON.parse((analysis.analysis || analysis.verification || analysis).replace(/```json|```/g, "").trim())
  : (analysis.analysis || analysis.verification || analysis);

  return (
    <div className="document-analysis-page">

      {/* HEADER */}
      <header className="document-analysis-header">
        <button onClick={onBack}>
          ← Dashboard
        </button>

        <div className="document-analysis-brand">
          <img src="/logo.jpg" alt="UDIS Logo" />
          <div>
            <strong>UDIS</strong>
            <span>DOCUMENT INTELLIGENCE</span>
          </div>
        </div>
      </header>

      {/* HERO */}
      <main className="document-analysis-container">

        <div className="document-analysis-hero">
          <span>✦ AI DOCUMENT ANALYSIS</span>

          <h1>
            {data.title || "Document Analysis"}
          </h1>

          <div className="document-type-badge">
            {data.document_type || "Document"}
          </div>
        </div>

        {/* SUMMARY */}
        {data.summary && (
          <section className="analysis-card">
            <div className="analysis-card-title">
              <span>✦</span>
              AI Summary
            </div>

            <p className="analysis-summary">
              {data.summary}
            </p>
          </section>
        )}

        {/* DYNAMIC SECTIONS */}
        {Array.isArray(data.sections) &&
          data.sections.length > 0 && (
            <section className="analysis-card">
              <div className="analysis-card-title">
                <span>01</span>
                Document Details
              </div>

              <div className="analysis-sections">
                {data.sections.map((section, index) => (
                  <div
                    className="analysis-section"
                    key={index}
                  >
                    <h3>
                      {section.heading}
                    </h3>

                    <p>
                      {section.content}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

        {/* IMPORTANT POINTS */}
        {Array.isArray(data.important_points) &&
          data.important_points.length > 0 && (
            <section className="analysis-card">
              <div className="analysis-card-title">
                <span>02</span>
                Important Points
              </div>

              <div className="analysis-list">
                {data.important_points.map(
                  (point, index) => (
                    <div
                      className="analysis-list-item"
                      key={index}
                    >
                      <span>✓</span>
                      <p>{point}</p>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

        {/* CONCERNS */}
        {Array.isArray(data.concerns) &&
          data.concerns.length > 0 && (
            <section className="analysis-card concern-card">
              <div className="analysis-card-title">
                <span>03</span>
                Important Concerns
              </div>

              <div className="analysis-list">
                {data.concerns.map(
                  (concern, index) => (
                    <div
                      className="analysis-list-item"
                      key={index}
                    >
                      <span>!</span>
                      <p>{concern}</p>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

        {/* RECOMMENDATIONS */}
        {Array.isArray(data.recommendations) &&
          data.recommendations.length > 0 && (
            <section className="analysis-card">
              <div className="analysis-card-title">
                <span>04</span>
                Recommendations
              </div>

              <div className="analysis-list">
                {data.recommendations.map(
                  (recommendation, index) => (
                    <div
                      className="analysis-list-item"
                      key={index}
                    >
                      <span>→</span>
                      <p>{recommendation}</p>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

        {/* ACTION */}
        <button
          className="document-upload-button bottom-button"
          onClick={onUpload}
        >
          Analyze Another Document →
        </button>

      </main>
    </div>
  );
}

export default DocumentAnalysis;