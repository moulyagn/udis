import React, { useState } from "react";
import "./SmartQA.css";

function SmartQA({ onBack, documentId }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
  if (!question.trim()) {
    return;
  }

  setLoading(true);
  setAnswer("");

  try {
    const response = await fetch(
      "http://127.0.0.1:5000/api/smart-qa",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document_id: documentId,
          question: question.trim(),
        }),
      }
    );

    const data = await response.json();

    if (data.success) {
      setAnswer(data.answer);
    } else {
      setAnswer(
        data.message ||
        "Unable to answer the question."
      );
    }

  } catch (error) {

    console.error(
      "Smart Q&A error:",
      error
    );

    setAnswer(
      "Unable to connect to the Smart Q&A service."
    );

  } finally {
    setLoading(false);
  }
};

  return (
    <div className="smart-qa-page">

      <header className="smart-qa-header">

        <button
          className="smart-qa-back"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="smart-qa-brand">

          <div className="smart-qa-logo">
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

      <main className="smart-qa-container">

        <div className="smart-qa-hero">

          <span className="smart-qa-badge">
            ✦ INTELLIGENT DOCUMENT Q&A
          </span>

          <h1>
            Smart Q&A
          </h1>

          <p>
            Ask questions about your uploaded documents
            and get intelligent answers based on their content.
          </p>

        </div>

        <section className="smart-qa-card">

          <div className="smart-qa-card-title">
            <span>✦</span>
            Ask Your Document
          </div>

          <textarea
            value={question}
            onChange={(event) =>
              setQuestion(event.target.value)
            }
            placeholder="Ask a question about your document..."
          />

          <button
            className="smart-qa-button"
            onClick={handleAsk}
            disabled={loading}
          >
            {loading
              ? "Thinking..."
              : "Ask UDIS →"}
          </button>

        </section>

        {answer && (

          <section className="smart-qa-answer">

            <div className="smart-qa-card-title">
              <span>✦</span>
              UDIS Answer
            </div>

            <p>
              {answer}
            </p>

          </section>

        )}

      </main>

    </div>
  );
}

export default SmartQA;