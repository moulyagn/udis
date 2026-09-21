import { useState } from "react";
import "./InvoiceVerification.css";

function InvoiceVerification({ onBack }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Please upload a PDF invoice.");
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setResult(null);
    setError("");
  };

  const handleVerify = async () => {
    if (!selectedFile) {
      setError("Please upload an invoice first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("invoice", selectedFile);

      const response = await fetch(
        "http://127.0.0.1:5000/api/verify-invoice",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Invoice verification failed."
        );
      }

      setResult(data.verification);
    } catch (error) {
      console.error("Invoice verification error:", error);
      setError(
        error.message ||
          "Unable to connect to the UDIS backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNewVerification = () => {
    setSelectedFile(null);
    setResult(null);
    setError("");
  };

  return (
    <div className="invoice-page">

      {/* HEADER */}
      <header className="invoice-header">
        <button
          className="invoice-back"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="invoice-brand">
          <img src="/logo.jpg" alt="UDIS Logo" />

          <div>
            <strong>UDIS</strong>
            <span>INVOICE VERIFICATION</span>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="invoice-container">

        {/* HEADING */}
        <div className="invoice-heading">
          <span>✦ DOCUMENT VERIFICATION</span>

          <h1>Invoice Verification</h1>

          <p>
            Upload an invoice and let UDIS verify calculations,
            totals, taxes and possible inconsistencies.
          </p>
        </div>

        {/* UPLOAD CARD */}
        {!result && (
          <>
            <section className="invoice-card">

              <div className="invoice-section-title">
                <span>01</span>
                Upload Invoice
              </div>

              <label className="invoice-upload">

                <div className="invoice-upload-icon">
                  ↑
                </div>

                <h3>
                  {selectedFile
                    ? selectedFile.name
                    : "Drop your invoice PDF here"}
                </h3>

                <p>
                  {selectedFile
                    ? `${(
                        selectedFile.size /
                        1024 /
                        1024
                      ).toFixed(2)} MB`
                    : "or choose an invoice from your computer"}
                </p>

                <div className="invoice-choose">
                  {selectedFile
                    ? "Change Invoice"
                    : "Choose Invoice"}
                </div>

                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                />

              </label>

            </section>

            {/* WHAT WILL BE VERIFIED */}
            <section className="invoice-card">

              <div className="invoice-section-title">
                <span>02</span>
                Verification Checks
              </div>

              <div className="verification-grid">

                <div className="verification-item">
                  <div>₹</div>
                  <section>
                    <strong>Subtotal</strong>
                    <p>Check item calculations</p>
                  </section>
                </div>

                <div className="verification-item">
                  <div>%</div>
                  <section>
                    <strong>Taxes</strong>
                    <p>Verify tax calculations</p>
                  </section>
                </div>

                <div className="verification-item">
                  <div>+</div>
                  <section>
                    <strong>Total Amount</strong>
                    <p>Check final invoice total</p>
                  </section>
                </div>

                <div className="verification-item">
                  <div>✓</div>
                  <section>
                    <strong>Consistency</strong>
                    <p>Identify inconsistencies</p>
                  </section>
                </div>

              </div>

            </section>

            {/* ERROR */}
            {error && (
              <div className="invoice-error">
                {error}
              </div>
            )}

            {/* VERIFY BUTTON */}
            <button
              className="verify-invoice"
              onClick={handleVerify}
              disabled={loading}
            >
              {loading
                ? "Verifying Invoice..."
                : "Verify Invoice →"}
            </button>
          </>
        )}

        {/* RESULT */}
        {result && (
          <section className="invoice-result">

            <div className="result-status">
              <span>✦ VERIFICATION COMPLETE</span>

              <h2>
                {result.message ||
                  "Invoice verification completed"}
              </h2>
            </div>

            <div className="result-grid">

              <div className="result-box">
                <span>Status</span>
                <strong>
                  {result.status || "Verified"}
                </strong>
              </div>

              <div className="result-box">
                <span>Subtotal</span>
                <strong>
                  {result.subtotal ?? "—"}
                </strong>
              </div>

              <div className="result-box">
                <span>Tax</span>
                <strong>
                  {result.taxes ?? result.tax ?? "—"}
                </strong>
              </div>

              <div className="result-box">
                <span>Total</span>
                <strong>
                  {result.total_amount ?? result.total ?? "—"}
                </strong>
              </div>

            </div>

            {result.issues?.length > 0 && (
              <div className="invoice-issues">

                <h3>Issues Detected</h3>

                {result.issues.map((issue, index) => (
                  <p key={index}>
                    • {issue}
                  </p>
                ))}

              </div>
            )}

            <button
              className="new-invoice"
              onClick={handleNewVerification}
            >
              Verify Another Invoice →
            </button>

          </section>
        )}

      </main>
    </div>
  );
}

export default InvoiceVerification;