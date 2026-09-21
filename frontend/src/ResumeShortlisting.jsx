import { useState } from "react";
import "./ResumeShortlisting.css";

function ResumeShortlisting({ onBack }) {
  const [jobSkills, setJobSkills] = useState("");
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [message, setMessage] = useState("");
  const [results, setResults] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);

  const handleFiles = (selectedFiles) => {
    const validFiles = Array.from(selectedFiles).filter(
      (file) =>
        file.type === "application/pdf" ||
        file.type === "application/msword" ||
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    if (validFiles.length === 0) {
      setMessage(
        "Please upload PDF, DOC or DOCX resume files."
      );
      return;
    }

    setFiles((previous) => {
      const existingNames = new Set(
        previous.map((file) => file.name)
      );

      const newFiles = validFiles.filter(
        (file) => !existingNames.has(file.name)
      );

      return [...previous, ...newFiles];
    });

    setMessage("");
    setResults([]);
  };

  const handleFileChange = (event) => {
    handleFiles(event.target.files);
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  const removeFile = (index) => {
    setFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );
    setResults([]);
  };

  const clearAll = () => {
    setFiles([]);
    setResults([]);
    setMessage("");
  };

  const startShortlisting = async () => {
    if (!jobSkills.trim()) {
      setMessage(
        "Please enter the required skills for the job."
      );
      return;
    }

    if (files.length === 0) {
      setMessage(
        "Please upload at least one resume."
      );
      return;
    }

    setAnalyzing(true);
    setResults([]);
    setMessage(
      "Analyzing resumes and ranking candidates..."
    );

    try {
      const formData = new FormData();

      formData.append(
        "job_skills",
        jobSkills
      );

      files.forEach((file) => {
        formData.append("resumes", file);
      });

      const response = await fetch(
        "http://127.0.0.1:5000/api/shortlist",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            "Resume shortlisting failed."
        );
      }

      setResults(data.candidates || []);

      setMessage(
        `Analysis completed successfully for ${
          data.total_candidates
        } candidate${
          data.total_candidates !== 1
            ? "s"
            : ""
        }.`
      );

      console.table(data.candidates);

    } catch (error) {
      console.error(
        "Resume Shortlisting Error:",
        error
      );

      setMessage(
        error.message ||
          "Unable to connect to the UDIS backend."
      );

    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="shortlisting-page">

      {/* HEADER */}

      <header className="shortlisting-header">

        <button
          className="shortlisting-back"
          onClick={onBack}
        >
          ← Dashboard
        </button>

        <div className="shortlisting-brand">

          <div className="shortlisting-logo">
            <img
              src="/logo.jpg"
              alt="UDIS Logo"
            />
          </div>

          <div>
            <strong>UDIS</strong>
            <span>
              RESUME INTELLIGENCE
            </span>
          </div>

        </div>

      </header>


      {/* MAIN */}

      <main className="shortlisting-content">

        {/* INTRO */}

        <section className="shortlisting-hero">

          <span className="shortlisting-badge">
            ✦ AI RECRUITMENT INTELLIGENCE
          </span>

          <h1>
            Resume Skill-Based
            <span> Shortlisting</span>
          </h1>

          <p>
            Upload multiple resumes and let UDIS
            compare candidates against the skills
            required for your role.
          </p>

        </section>


        {/* JOB REQUIREMENTS */}

        <section className="shortlisting-card">

          <div className="shortlisting-card-title">

            <div className="card-number">
              01
            </div>

            <div>
              <h2>
                Job Requirements
              </h2>

              <p>
                Enter the skills required for
                the position.
              </p>
            </div>

          </div>

          <label className="field-label">
            Required Skills
          </label>

          <textarea
            className="skills-input"
            value={jobSkills}
            onChange={(event) =>
              setJobSkills(event.target.value)
            }
            placeholder="Example: Python, Machine Learning, SQL, React.js, Flask, TensorFlow"
          />

          <div className="skill-hint">
            💡 Separate skills using commas.
          </div>

        </section>


        {/* RESUME UPLOAD */}

        <section className="shortlisting-card">

          <div className="shortlisting-card-title">

            <div className="card-number">
              02
            </div>

            <div>
              <h2>
                Candidate Resumes
              </h2>

              <p>
                Upload multiple resumes for
                AI-powered comparison.
              </p>
            </div>

          </div>

          <div
            className={`resume-dropzone ${
              dragActive
                ? "resume-drag-active"
                : ""
            }`}
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() =>
              setDragActive(false)
            }
            onDrop={handleDrop}
          >

            <div className="resume-upload-icon">
              ↑
            </div>

            <h3>
              Drop resumes here
            </h3>

            <p>
              or select multiple files from
              your computer
            </p>

            <label className="resume-choose-button">

              Choose Resumes

              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
              />

            </label>

            <span>
              Supported: PDF, DOC, DOCX
            </span>

          </div>


          {/* FILE LIST */}

          {files.length > 0 && (

            <div className="resume-file-section">

              <div className="resume-file-header">

                <strong>
                  {files.length} resume
                  {files.length !== 1
                    ? "s"
                    : ""} selected
                </strong>

                <button
                  onClick={clearAll}
                  className="clear-resumes"
                >
                  Clear All
                </button>

              </div>

              <div className="resume-file-list">

                {files.map(
                  (file, index) => (

                    <div
                      className="resume-file"
                      key={`${file.name}-${index}`}
                    >

                      <div className="resume-file-icon">
                        📄
                      </div>

                      <div className="resume-file-details">

                        <strong>
                          {file.name}
                        </strong>

                        <span>
                          {(
                            file.size /
                            1024 /
                            1024
                          ).toFixed(2)} MB
                        </span>

                      </div>

                      <button
                        className="remove-resume"
                        onClick={() =>
                          removeFile(index)
                        }
                      >
                        ×
                      </button>

                    </div>

                  )
                )}

              </div>

            </div>

          )}

        </section>


        {/* ACTION */}

        <section className="shortlisting-action">

          <button
            className="shortlist-button"
            onClick={startShortlisting}
            disabled={analyzing}
          >
            {analyzing
              ? "Analyzing..."
              : "Analyze & Rank Candidates"}

            {!analyzing && (
              <span>→</span>
            )}
          </button>

          {message && (
            <div className="shortlisting-message">
              {message}
            </div>
          )}

        </section>


        {/* RESULTS */}

        {results.length > 0 && (

          <section className="shortlisting-results">

            <div className="results-header">

              <div>
                <span className="results-label">
                  ✦ UDIS AI RESULTS
                </span>

                <h2>
                  Candidate Ranking
                </h2>

                <p>
                  Candidates ranked according to
                  required job skills.
                </p>
              </div>

              <div className="results-count">
                {results.length} Candidates
              </div>

            </div>


            <div className="results-table-wrapper">

              <table className="results-table">

                <thead>

                  <tr>
                    <th>RANK</th>
                    <th>CANDIDATE</th>
                    <th>MATCH</th>
                    <th>MATCHED SKILLS</th>
                    <th>MISSING SKILLS</th>
                    <th>RECOMMENDATION</th>
                  </tr>

                </thead>

                <tbody>

                  {results.map(
                    (candidate, index) => (

                      <tr
                        key={`${candidate.candidate}-${index}`}
                      >

                        <td>
                          <span className="rank-badge">
                            #{candidate.rank || index + 1}
                          </span>
                        </td>

                        <td>
                          <strong>
                            {candidate.candidate}
                          </strong>
                        </td>

                        <td>
                          <span className="match-score">
                            {candidate.match_score}%
                          </span>
                        </td>

                        <td>
                          {candidate.matched_skills?.length
                            ? candidate.matched_skills.join(
                                ", "
                              )
                            : "—"}
                        </td>

                        <td>
                          {candidate.missing_skills?.length
                            ? candidate.missing_skills.join(
                                ", "
                              )
                            : "None"}
                        </td>

                        <td>
                          <span className="recommendation">
                            {candidate.recommendation}
                          </span>
                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </section>

        )}


        {/* HOW IT WORKS */}

        <section className="shortlisting-process">

          <div className="process-heading">

            <span>
              ✦ UDIS AI WORKFLOW
            </span>

            <h2>
              How Candidate Ranking Works
            </h2>

          </div>


          <div className="process-grid">

            <div className="process-item">

              <div className="process-icon">
                01
              </div>

              <h3>
                Extract
              </h3>

              <p>
                UDIS extracts skills and
                relevant information from
                each resume.
              </p>

            </div>


            <div className="process-item">

              <div className="process-icon">
                02
              </div>

              <h3>
                Compare
              </h3>

              <p>
                Candidate skills are compared
                with the required job skills.
              </p>

            </div>


            <div className="process-item">

              <div className="process-icon">
                03
              </div>

              <h3>
                Score
              </h3>

              <p>
                UDIS calculates a skill-match
                score for every candidate.
              </p>

            </div>


            <div className="process-item">

              <div className="process-icon">
                04
              </div>

              <h3>
                Rank
              </h3>

              <p>
                Candidates are ranked from
                strongest to weakest match.
              </p>

            </div>

          </div>

        </section>

      </main>

    </div>
  );
}

export default ResumeShortlisting;