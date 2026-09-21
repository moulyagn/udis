import { useState } from "react";
import "./Summarization.css";

function Summarization({ onBack }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  // Clean and format Gemini's response
  const formatSummary = (text) => {
    if (!text) return null;

    const lines = text
      .replace(/\r/g, "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "---" && line !== "***");

    return lines.map((line, index) => {
      if (!line) {
        return <div className="summary-space" key={index}></div>;
      }

      // Remove markdown heading symbols
      let cleaned = line.replace(/^#{1,6}\s*/, "");

      // Remove markdown bold symbols
      cleaned = cleaned.replace(/\*\*/g, "");

      // Bullet point
      if (/^[-*•]\s+/.test(cleaned)) {
        const bulletText = cleaned.replace(/^[-*•]\s+/, "");

        return (
          <div className="summary-bullet" key={index}>
            <span>•</span>
            <p>{bulletText}</p>
          </div>
        );
      }

      // Numbered point
      if (/^\d+[\.\)]\s+/.test(cleaned)) {
        return (
          <div className="summary-numbered" key={index}>
            <p>{cleaned}</p>
          </div>
        );
      }

      // Heading such as "DOCUMENT TYPE"
      const upperCaseHeading =
        cleaned.length < 60 &&
        cleaned === cleaned.toUpperCase() &&
        /[A-Z]/.test(cleaned);

      if (upperCaseHeading) {
        return (
          <h3 className="summary-subheading" key={index}>
            {cleaned}
          </h3>
        );
      }

      // Heading such as "Course Overview:"
      if (
        cleaned.length < 70 &&
        cleaned.endsWith(":") &&
        !cleaned.includes(".")
      ) {
        return (
          <h3 className="summary-subheading" key={index}>
            {cleaned.replace(/:$/, "")}
          </h3>
        );
      }

      // Normal paragraph
      return (
        <p className="summary-paragraph" key={index}>
          {cleaned}
        </p>
      );
    });
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please upload a PDF document.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setResult("");
    setError("");
  };

  const handleSummarize = async () => {
    if (!selectedFile) {
      setError("Please upload a PDF document first.");
      return;
    }

    if (!prompt.trim()) {
      setError("Please enter an instruction for the summary.");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      // STEP 1: Upload document
      const formData = new FormData();
      formData.append("file", selectedFile);

      const uploadResponse = await fetch(
        "http://127.0.0.1:5000/api/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadResponse.json();

      if (!uploadResponse.ok || !uploadData.success) {
        throw new Error(
          uploadData.message || "Document upload failed."
        );
      }

      const documentId = uploadData.document?.id;

      if (!documentId) {
        throw new Error(
          "Document ID was not returned by the server."
        );
      }

      // STEP 2: Send document + user's instruction
      const summarizeResponse = await fetch(
        `http://127.0.0.1:5000/api/summarize/${documentId}?prompt=${encodeURIComponent(
          prompt
        )}`
      );

      const summarizeData = await summarizeResponse.json();

      if (!summarizeResponse.ok || !summarizeData.success) {
        throw new Error(
          summarizeData.message || "Summarization failed."
        );
      }

      setResult(
        summarizeData.summary || "No summary was generated."
      );
    } catch (error) {
      console.error("Summarization error:", error);

      setError(
        error.message ||
          "Unable to connect to the UDIS backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNewSummary = () => {
    setSelectedFile(null);
    setPrompt("");
    setResult("");
    setError("");
  };

  return (
    <div className="summary-page">

      {/* HEADER */}
      <header className="summary-header">

        <button
          className="summary-back"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="summary-brand">

          <img
            src="/logo.jpg"
            alt="UDIS Logo"
          />

          <div>
            <strong>UDIS</strong>
            <span>AI SUMMARIZATION</span>
          </div>

        </div>

      </header>


      {/* MAIN */}
      <main className="summary-container">

        {/* PAGE HEADING */}
        <div className="summary-heading">

          <span>
            ✦ AI DOCUMENT INTELLIGENCE
          </span>

          <h1>
            AI Document Summarization
          </h1>

          <p>
            Upload a document and provide an instruction
            for how you want UDIS to summarize it.
          </p>

        </div>


        {/* UPLOAD SECTION */}
        <section className="summary-card">

          <div className="summary-section-title">
            <span>01</span>
            Upload Document
          </div>

          <label className="summary-upload">

            <div className="summary-upload-icon">
              ↑
            </div>

            <h3>
              {selectedFile
                ? selectedFile.name
                : "Drop your PDF here"}
            </h3>

            <p>
              {selectedFile
                ? `${(
                    selectedFile.size /
                    1024 /
                    1024
                  ).toFixed(2)} MB`
                : "or choose a PDF from your computer"}
            </p>

            <div className="summary-choose">
              {selectedFile
                ? "Change PDF"
                : "Choose PDF"}
            </div>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
            />

          </label>

        </section>


        {/* PROMPT SECTION */}
        <section className="summary-card">

          <div className="summary-section-title">
            <span>02</span>
            Summarization Instruction
          </div>

          <p className="summary-helper">
            Tell UDIS exactly how you want the document
            summarized.
          </p>

          <textarea
            className="summary-prompt"
            value={prompt}
            onChange={(e) =>
              setPrompt(e.target.value)
            }
            placeholder="Example: Summarize this document in 10-15 lines with the most important points."
          />

          {/* QUICK PROMPTS */}
          <div className="prompt-suggestions">

            <button
              type="button"
              onClick={() =>
                setPrompt(
                  "Summarize this document in 10-15 lines."
                )
              }
            >
              10-15 lines
            </button>

            <button
              type="button"
              onClick={() =>
                setPrompt(
                  "Summarize this document briefly."
                )
              }
            >
              Short summary
            </button>

            <button
              type="button"
              onClick={() =>
                setPrompt(
                  "Give only the key points from this document."
                )
              }
            >
              Key points
            </button>

            <button
              type="button"
              onClick={() =>
                setPrompt(
                  "Explain the important information in this document in simple language."
                )
              }
            >
              Simple explanation
            </button>

          </div>

        </section>


        {/* GENERATE BUTTON */}
        <button
          className="generate-summary"
          onClick={handleSummarize}
          disabled={loading}
        >
          {loading
            ? "Generating Summary..."
            : "Generate Summary →"}
        </button>


        {/* ERROR */}
        {error && (
          <div className="summary-error">
            {error}
          </div>
        )}


        {/* RESULT */}
        {result && (

          <section className="summary-result">

            {/* RESULT HEADER */}
            <div className="result-header">

              <span className="result-label">
                ✦ AI GENERATED SUMMARY
              </span>

              <h2>
                {selectedFile?.name ||
                  "Document Summary"}
              </h2>

            </div>


            {/* RESULT CONTENT */}
            <div className="result-content">
              {formatSummary(result)}
            </div>


            {/* NEW SUMMARY */}
            <div className="result-actions">

              <button
                className="new-summary"
                onClick={handleNewSummary}
              >
                Summarize Another Document →
              </button>

            </div>

          </section>

        )}

      </main>

    </div>
  );
}

export default Summarization;