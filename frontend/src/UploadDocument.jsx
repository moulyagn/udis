import { useState } from "react";
import "./UploadDocument.css";

function UploadDocument({ onBack, onAnalysisComplete }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const handleFile = (file) => {
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage(
        "Unsupported file type. Please upload a PDF, PNG or JPG file."
      );
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setMessage("");
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    handleFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);

    const file = event.dataTransfer.files[0];
    handleFile(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const removeFile = () => {
    setSelectedFile(null);
    setMessage("");
  };

  const uploadFile = async () => {
    if (!selectedFile) {
      setMessage("Please select a document first.");
      return;
    }

    setUploading(true);
    setMessage("Uploading document and analyzing with AI...");

    try {
      // ==========================================
      // STEP 1: UPLOAD DOCUMENT
      // ==========================================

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

      // Get document ID returned by Flask
      const documentId =
        uploadData.document?.id;

      if (!documentId) {
        throw new Error(
          "Document uploaded, but no document ID was returned."
        );
      }

      // ==========================================
      // STEP 2: EXTRACT TEXT
      // ==========================================

      const extractResponse = await fetch(
        `http://127.0.0.1:5000/api/extract/${documentId}`
      );

      const extractData = await extractResponse.json();

      if (!extractResponse.ok || !extractData.success) {
        throw new Error(
          extractData.message ||
          "Unable to extract document text."
        );
      }

      // ==========================================
      // STEP 3: AI ANALYSIS
      // ==========================================

      const analysisResponse = await fetch(
        `http://127.0.0.1:5000/api/analyze/${documentId}`
      );

      const analysisData = await analysisResponse.json();

      if (!analysisResponse.ok || !analysisData.success) {
        throw new Error(
          analysisData.message ||
          "AI analysis failed."
        );
      }

      // ==========================================
      // STEP 4: SEND RESULT TO APP.JSX
      // ==========================================

      setMessage(
        "Document uploaded and AI analysis completed successfully!"
      );

      if (onAnalysisComplete) {
        onAnalysisComplete(analysisData);
      }

    } catch (error) {
      console.error("UDIS Error:", error);

      setMessage(
        error.message ||
        "Unable to connect to the UDIS backend."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-page">

      {/* =========================
          TOP BAR
      ========================= */}

      <header className="upload-header">

        <button
          className="upload-back"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="upload-brand">

          <div className="upload-logo">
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


      {/* =========================
          MAIN CONTENT
      ========================= */}

      <main className="upload-content">

        <div className="upload-heading">

          <span className="upload-badge">
            ✦ DOCUMENT CENTER
          </span>

          <h1>
            Upload a Document
          </h1>

          <p>
            Upload your document to begin intelligent
            analysis, extraction and AI processing.
          </p>

        </div>


        {/* =========================
            UPLOAD BOX
        ========================= */}

        <div
          className={`upload-dropzone ${
            dragActive ? "drag-active" : ""
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >

          {!selectedFile ? (

            <>
              <div className="upload-icon">
                ↥
              </div>

              <h2>
                Drop your document here
              </h2>

              <p>
                or choose a file from your computer
              </p>

              <label className="choose-file">

                Choose Document

                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                />

              </label>

              <span className="upload-format">
                Supported formats: PDF, PNG, JPG
              </span>
            </>

          ) : (

            <div className="selected-file">

              <div className="file-icon">
                📄
              </div>

              <div className="file-details">

                <strong>
                  {selectedFile.name}
                </strong>

                <span>
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </span>

              </div>

              <button
                className="remove-file"
                onClick={removeFile}
              >
                ×
              </button>

            </div>

          )}

        </div>


        {/* =========================
            UPLOAD BUTTON
        ========================= */}

        {selectedFile && (

          <button
            className="upload-submit"
            onClick={uploadFile}
            disabled={uploading}
          >

            {uploading
              ? "Analyzing..."
              : "Upload & Continue →"}

          </button>

        )}


        {/* =========================
            MESSAGE
        ========================= */}

        {message && (

          <div className="upload-message">
            {message}
          </div>

        )}


        {/* =========================
            PROCESSING PIPELINE
        ========================= */}

        <section className="processing-info">

          <div className="processing-title">
            <span>✦</span>
            UDIS PROCESSING PIPELINE
          </div>

          <div className="processing-steps">

            <div className="processing-step active-step">

              <div>1</div>

              <span>Upload</span>

            </div>

            <div className="processing-line"></div>

            <div className="processing-step">

              <div>2</div>

              <span>OCR</span>

            </div>

            <div className="processing-line"></div>

            <div className="processing-step">

              <div>3</div>

              <span>AI Analysis</span>

            </div>

            <div className="processing-line"></div>

            <div className="processing-step">

              <div>4</div>

              <span>Results</span>

            </div>

          </div>

        </section>

      </main>

    </div>
  );
}

export default UploadDocument;