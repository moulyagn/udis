import React, { useEffect, useState } from "react";
import "./SecureDocumentVault.css";

function SecureDocumentVault({ onBack }) {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const loadDocuments = async () => {
    try {
      const response = await fetch(
        "http://127.0.0.1:5000/api/vault"
      );

      const data = await response.json();

      if (response.ok) {
        setDocuments(data.documents || []);
      }
    } catch (error) {
      console.error("Vault loading error:", error);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) {
      return;
    }

    setFile(selectedFile);
    setMessage("");
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a document first.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://127.0.0.1:5000/api/vault",
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Upload failed."
        );
      }

      setMessage(
        data.message || "Document securely stored."
      );

      setFile(null);

      await loadDocuments();

    } catch (error) {
      console.error("Vault upload error:", error);

      setMessage(
        error.message ||
        "Unable to store the document."
      );

    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (filename) => {
    const confirmed = window.confirm(
      `Delete "${filename}" from the secure vault?`
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/api/vault/${encodeURIComponent(
          filename
        )}`,
        {
          method: "DELETE"
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Delete failed."
        );
      }

      setMessage(
        data.message || "Document deleted."
      );

      await loadDocuments();

    } catch (error) {
      console.error("Vault delete error:", error);

      setMessage(
        error.message ||
        "Unable to delete the document."
      );
    }
  };

  return (
    <div className="vault-page">

      {/* HEADER */}
      <header className="vault-header">

        <button
          className="vault-back-button"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="vault-brand">

          <div className="vault-logo">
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
      <main className="vault-container">

        <section className="vault-hero">

          <span className="vault-badge">
            ◇ DOCUMENT SECURITY
          </span>

          <h1>
            Secure Document Vault
          </h1>

          <p>
            Securely store and manage your important
            documents in one protected workspace.
          </p>

        </section>


        {/* UPLOAD */}
        <section className="vault-upload-card">

          <div className="vault-card-title">
            <span>＋</span>
            Add Secure Document
          </div>

          <label className="vault-upload-area">

            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={handleFileChange}
            />

            <div className="vault-upload-icon">
              🔐
            </div>

            <h3>
              {file
                ? file.name
                : "Choose a document"}
            </h3>

            <p>
              PDF, PNG, JPG, JPEG or TXT
            </p>

          </label>

          <button
            className="vault-upload-button"
            onClick={handleUpload}
            disabled={loading}
          >
            {loading
              ? "Securing..."
              : "Store Securely →"}
          </button>

          {message && (
            <div className="vault-message">
              {message}
            </div>
          )}

        </section>


        {/* DOCUMENT LIST */}
        <section className="vault-documents-card">

          <div className="vault-card-heading">

            <div>
              <span className="vault-small-label">
                ◇ PROTECTED STORAGE
              </span>

              <h2>
                My Secure Documents
              </h2>
            </div>

            <span className="vault-count">
              {documents.length} Documents
            </span>

          </div>


          {documents.length === 0 ? (

            <div className="vault-empty">

              <div className="vault-empty-icon">
                🔒
              </div>

              <h3>
                No secure documents yet
              </h3>

              <p>
                Upload an important document above
                to store it securely.
              </p>

            </div>

          ) : (

            <div className="vault-document-list">

              {documents.map((document, index) => (

                <div
                  className="vault-document-item"
                  key={index}
                >

                  <div className="vault-document-icon">
                    📄
                  </div>

                  <div className="vault-document-info">

                    <strong>
                      {document.filename}
                    </strong>

                    <span>
                      {document.size || "Document"} •
                      Securely stored
                    </span>

                  </div>

                  <button
                    className="vault-delete-button"
                    onClick={() =>
                      handleDelete(
                        document.filename
                      )
                    }
                  >
                    Delete
                  </button>

                </div>

              ))}

            </div>

          )}

        </section>

      </main>

    </div>
  );
}

export default SecureDocumentVault;