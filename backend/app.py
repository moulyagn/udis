from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
import os
import hashlib
from werkzeug.utils import secure_filename
import PyPDF2
from dotenv import load_dotenv
from google import genai
from PIL import Image
import pytesseract

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    print("WARNING: GEMINI_API_KEY was not found in .env")


# =========================================================
# GEMINI CLIENT
# =========================================================
GEMINI_MODEL = "gemini-3.6-flash"
gemini_client = None

if GEMINI_API_KEY:
    gemini_client = genai.Client(
        api_key=GEMINI_API_KEY
    )


# =========================================================
# FLASK APP
# =========================================================

app = Flask(__name__)

CORS(app)


# =========================================================
# DATABASE
# =========================================================

DATABASE = os.path.join(
    os.path.dirname(__file__),
    "database",
    "udis.db"
)


def get_db():

    os.makedirs(
        os.path.dirname(DATABASE),
        exist_ok=True
    )

    connection = sqlite3.connect(
        DATABASE
    )

    connection.row_factory = sqlite3.Row

    return connection


def create_table():

    connection = get_db()

    # USERS TABLE
    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    # DOCUMENTS TABLE
    connection.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            original_filename TEXT NOT NULL,
            saved_filename TEXT NOT NULL,
            file_path TEXT NOT NULL,
            file_type TEXT,
            file_size INTEGER,
            uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    connection.commit()

    connection.close()


# =========================================================
# UPLOAD CONFIGURATION
# =========================================================

UPLOAD_FOLDER = os.path.join(
    os.path.dirname(__file__),
    "uploads"
)

ALLOWED_EXTENSIONS = {
    "pdf",
    "png",
    "jpg",
    "jpeg"
}

os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER


def allowed_file(filename):

    return (
        "." in filename
        and filename.rsplit(
            ".",
            1
        )[1].lower()
        in ALLOWED_EXTENSIONS
    )


# =========================================================
# HOME / SERVER TEST
# =========================================================

@app.route("/")
def home():

    return jsonify({
        "message": "UDIS Backend is running successfully!",
        "status": "online"
    })


# =========================================================
# REGISTER
# =========================================================

@app.route(
    "/api/register",
    methods=["POST"]
)
def register():

    data = request.get_json()

    if not data:

        return jsonify({
            "success": False,
            "message": "Invalid request."
        }), 400

    full_name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")

    if not full_name or not email or not password:

        return jsonify({
            "success": False,
            "message": "All fields are required."
        }), 400

    connection = get_db()

    existing_user = connection.execute(
        """
        SELECT id
        FROM users
        WHERE email = ?
        """,
        (email,)
    ).fetchone()

    if existing_user:

        connection.close()

        return jsonify({
            "success": False,
            "message": "An account with this email already exists."
        }), 409

    hashed_password = hashlib.sha256(
        password.encode("utf-8")
    ).hexdigest()

    connection.execute(
        """
        INSERT INTO users (
            full_name,
            email,
            password
        )
        VALUES (?, ?, ?)
        """,
        (
            full_name,
            email,
            hashed_password
        )
    )

    connection.commit()

    connection.close()

    return jsonify({
        "success": True,
        "message": "Account created successfully!"
    }), 201


# =========================================================
# LOGIN
# =========================================================

@app.route(
    "/api/login",
    methods=["POST"]
)
def login():

    data = request.get_json()

    if not data:

        return jsonify({
            "success": False,
            "message": "Invalid request."
        }), 400

    email = data.get("email")
    password = data.get("password")

    if not email or not password:

        return jsonify({
            "success": False,
            "message": "Email and password are required."
        }), 400

    hashed_password = hashlib.sha256(
        password.encode("utf-8")
    ).hexdigest()

    connection = get_db()

    user = connection.execute(
        """
        SELECT
            id,
            full_name,
            email
        FROM users
        WHERE email = ?
        AND password = ?
        """,
        (
            email,
            hashed_password
        )
    ).fetchone()

    connection.close()

    if user:

        return jsonify({
            "success": True,
            "message": "Login successful!",
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"]
            }
        })

    return jsonify({
        "success": False,
        "message": "Invalid email or password."
    }), 401


# =========================================================
# UPLOAD DOCUMENT
# =========================================================

@app.route(
    "/api/upload",
    methods=["POST"]
)
def upload_document():

    if "file" not in request.files:

        return jsonify({
            "success": False,
            "message": "No document was received."
        }), 400

    file = request.files["file"]

    if file.filename == "":

        return jsonify({
            "success": False,
            "message": "No document was selected."
        }), 400

    if not allowed_file(file.filename):

        return jsonify({
            "success": False,
            "message": (
                "Unsupported file type. "
                "Please upload PDF, PNG or JPG."
            )
        }), 400

    original_filename = secure_filename(
        file.filename
    )

    file_extension = (
        original_filename
        .rsplit(".", 1)[1]
        .lower()
    )

    unique_filename = (
        hashlib.sha256(
            os.urandom(16)
        ).hexdigest()[:16]
        + "."
        + file_extension
    )

    save_path = os.path.join(
        app.config["UPLOAD_FOLDER"],
        unique_filename
    )

    file.save(save_path)

    file_size = os.path.getsize(
        save_path
    )

    connection = get_db()

    cursor = connection.execute(
        """
        INSERT INTO documents (
            user_id,
            original_filename,
            saved_filename,
            file_path,
            file_type,
            file_size
        )
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            None,
            original_filename,
            unique_filename,
            save_path,
            file_extension,
            file_size
        )
    )

    document_id = cursor.lastrowid

    connection.commit()

    connection.close()

    return jsonify({
        "success": True,
        "message": "Document uploaded successfully!",
        "document": {
            "id": document_id,
            "filename": original_filename,
            "file_type": file_extension,
            "file_size": file_size
        }
    }), 201


# =========================================================
# EXTRACT TEXT FROM PDF
# =========================================================

@app.route(
    "/api/extract/<int:document_id>",
    methods=["GET"]
)
def extract_text(document_id):

    connection = get_db()

    document = connection.execute(
        """
        SELECT
            id,
            original_filename,
            file_path,
            file_type
        FROM documents
        WHERE id = ?
        """,
        (document_id,)
    ).fetchone()

    connection.close()

    if not document:

        return jsonify({
            "success": False,
            "message": "Document not found."
        }), 404

    if document["file_type"] != "pdf":

        return jsonify({
            "success": False,
            "message": (
                "Text extraction currently "
                "supports PDF files."
            )
        }), 400

    file_path = document["file_path"]

    if not os.path.exists(file_path):

        return jsonify({
            "success": False,
            "message": (
                "Uploaded file could not be found."
            )
        }), 404

    try:

        extracted_text = ""

        with open(
            file_path,
            "rb"
        ) as pdf_file:

            pdf_reader = PyPDF2.PdfReader(
                pdf_file
            )

            total_pages = len(
                pdf_reader.pages
            )

            for page in pdf_reader.pages:

                page_text = page.extract_text()

                if page_text:

                    extracted_text += (
                        page_text + "\n"
                    )

        extracted_text = extracted_text.strip()

        if not extracted_text:

            return jsonify({
                "success": False,
                "message": (
                    "No readable text was found "
                    "in this PDF."
                )
            }), 422

        return jsonify({

            "success": True,

            "message": (
                "Text extracted successfully!"
            ),

            "document": {

                "id": document["id"],

                "filename": (
                    document["original_filename"]
                ),

                "pages": total_pages,

                "characters": len(
                    extracted_text
                )
            },

            "text": extracted_text

        }), 200

    except Exception as error:

        print(
            "PDF extraction error:",
            error
        )

        return jsonify({
            "success": False,
            "message": (
                "An error occurred while "
                "extracting text from the PDF."
            )
        }), 500

# =========================================================
# AI DOCUMENT ANALYSIS
# =========================================================

@app.route(
    "/api/analyze/<int:document_id>",
    methods=["GET"]
)
def analyze_document(document_id):

    # -----------------------------------------------------
    # Check Gemini
    # -----------------------------------------------------

    if gemini_client is None:

        return jsonify({
            "success": False,
            "message": (
                "Gemini API is not configured. "
                "Check your .env file."
            )
        }), 500

    # -----------------------------------------------------
    # Get document
    # -----------------------------------------------------

    connection = get_db()

    document = connection.execute(
        """
        SELECT
            id,
            original_filename,
            file_path,
            file_type
        FROM documents
        WHERE id = ?
        """,
        (document_id,)
    ).fetchone()

    connection.close()

    if not document:

        return jsonify({
            "success": False,
            "message": "Document not found."
        }), 404

    file_path = document["file_path"]

    if not os.path.exists(file_path):

        return jsonify({
            "success": False,
            "message": (
                "Uploaded document could not be found."
            )
        }), 404

    # -----------------------------------------------------
    # Extract document text
    # Supports PDF + PNG + JPG + JPEG
    # -----------------------------------------------------

    try:

        extracted_text = ""
        total_pages = 1

        file_type = (
            document["file_type"] or ""
        ).lower()

        # -------------------------------------------------
        # PDF
        # -------------------------------------------------

        if file_type == "pdf":

            with open(
                file_path,
                "rb"
            ) as pdf_file:

                pdf_reader = PyPDF2.PdfReader(
                    pdf_file
                )

                total_pages = len(
                    pdf_reader.pages
                )

                for page in pdf_reader.pages:

                    page_text = page.extract_text()

                    if page_text:

                        extracted_text += (
                            page_text + "\n"
                        )

            extracted_text = (
                extracted_text.strip()
            )

            # -------------------------------------------------
            # OCR fallback for scanned/image-based PDFs
            # -------------------------------------------------

            if len(extracted_text) < 30:

                try:

                    import fitz
                    import pytesseract
                    from PIL import Image
                    import io

                    ocr_text = []

                    pdf_document = fitz.open(
                        file_path
                    )

                    for page_number in range(
                        len(pdf_document)
                    ):

                        page = pdf_document.load_page(
                            page_number
                        )

                        matrix = fitz.Matrix(
                            2,
                            2
                        )

                        pixmap = page.get_pixmap(
                            matrix=matrix,
                            alpha=False
                        )

                        image = Image.open(
                            io.BytesIO(
                                pixmap.tobytes("png")
                            )
                        )

                        page_text = (
                            pytesseract.image_to_string(
                                image,
                                config="--psm 6"
                            )
                        )

                        if page_text.strip():

                            ocr_text.append(
                                page_text.strip()
                            )

                    pdf_document.close()

                    if ocr_text:

                        extracted_text = (
                            "\n\n".join(
                                ocr_text
                            )
                        )

                except Exception as ocr_error:

                    print(
                        "PDF OCR fallback error:",
                        ocr_error
                    )

        # -------------------------------------------------
        # IMAGE DOCUMENT
        # -------------------------------------------------

        elif file_type in [
            "png",
            "jpg",
            "jpeg"
        ]:

            try:

                import pytesseract
                from PIL import Image

                image = Image.open(
                    file_path
                )

                extracted_text = (
                    pytesseract.image_to_string(
                        image,
                        config="--psm 6"
                    ).strip()
                )

            except Exception as image_error:

                print(
                    "Image OCR error:",
                    image_error
                )

                return jsonify({
                    "success": False,
                    "message": (
                        "Could not read the uploaded "
                        "image document."
                    ),
                    "error": str(image_error)
                }), 500

        else:

            return jsonify({
                "success": False,
                "message": (
                    "This document format is not "
                    "supported for AI analysis."
                )
            }), 400

    except Exception as error:

        print(
            "Document text extraction error:",
            error
        )

        return jsonify({
            "success": False,
            "message": (
                "Could not extract readable text "
                "from the document."
            ),
            "error": str(error)
        }), 500

    # -----------------------------------------------------
    # Check extracted text
    # -----------------------------------------------------

    if not extracted_text:

        return jsonify({
            "success": False,
            "message": (
                "No readable text was found "
                "in this document."
            )
        }), 422

    # -----------------------------------------------------
    # Prevent extremely large documents from
    # making Gemini processing unnecessarily slow
    # -----------------------------------------------------

    if len(extracted_text) > 50000:

        extracted_text = (
            extracted_text[:30000]
            + "\n\n"
            + "[Middle portion omitted for AI processing]"
            + "\n\n"
            + extracted_text[-20000:]
        )

    # -----------------------------------------------------
    # Gemini prompt
    # -----------------------------------------------------

    prompt = f"""
You are UDIS (Unified Document Intelligence System),
an AI document analysis system.

Analyze the uploaded document carefully.

FIRST identify the actual document type.

Possible document types include:

- Resume / CV
- Rental Agreement
- Legal Agreement / Contract
- Property Document
- Research Paper
- Academic Document
- Notes / Study Material
- Business Document
- Financial Document
- Invoice
- Identity Document
- Certificate
- Letter / Application
- Report
- Other

IMPORTANT:

Do NOT treat every document as a resume.

Do NOT generate resume sections such as:
Skills, Education, Experience, Projects or Certifications
unless the uploaded document is actually a resume.

Analyze the document according to its actual content.

For a RESUME / CV:
Provide relevant information such as:
summary, skills, education, experience, projects,
certifications, strengths and improvements.

For a RENTAL AGREEMENT / LEGAL AGREEMENT / CONTRACT:
Provide:
parties involved, dates, property details,
financial terms, obligations, important clauses,
termination conditions, concerns and recommendations.

For a PROPERTY DOCUMENT:
Provide:
property details, owners/parties, dates,
registration information, financial information,
important clauses and possible concerns.

For a RESEARCH PAPER:
Provide:
title, authors, research problem, objectives,
methodology, key findings, conclusion,
limitations and summary.

For ACADEMIC DOCUMENTS / NOTES:
Provide:
topic, subject, important concepts,
key information, definitions, important facts,
dates, names and a useful summary.

For BUSINESS OR FINANCIAL DOCUMENTS:
Identify:
purpose, parties involved, financial information,
important dates, key terms, important information,
concerns and recommendations where applicable.

For INVOICES:
Identify the important invoice information,
but do not perform the specialized invoice verification
available in the separate Invoice Verification feature.

For CERTIFICATES:
Identify:
certificate type, issuing organization,
person/entity mentioned, dates, certificate details
and other important information present.

For OTHER DOCUMENT TYPES:
Identify the important information actually present
and create suitable analysis sections.

IMPORTANT RULES:

- Use ONLY information found in the uploaded document.
- Do NOT invent information.
- If information is unavailable, say "Not found".
- Identify the document type accurately.
- Create sections appropriate for the actual document.
- Do NOT force resume-style sections on non-resume documents.
- Keep the analysis clear and useful.
- Important points should contain the most useful facts.
- Concerns should only contain actual concerns or limitations
  supported by the document.
- Recommendations should be practical and based on the document.
- If there are no obvious concerns, return an empty concerns array.
- If there are no recommendations, return an empty recommendations array.

Return ONLY valid JSON.

Use exactly this structure:

{{
    "document_type": "",
    "title": "",
    "summary": "",
    "sections": [
        {{
            "heading": "",
            "content": ""
        }}
    ],
    "important_points": [],
    "concerns": [],
    "recommendations": []
}}

DOCUMENT TEXT:
-------------------------
{extracted_text}
-------------------------
"""

    # -----------------------------------------------------
    # Send text to Gemini
    # -----------------------------------------------------

    try:

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        ai_analysis = response.text or ""

        if not ai_analysis.strip():

            return jsonify({
                "success": False,
                "message": (
                    "Gemini returned an empty response."
                )
            }), 500

        # Remove accidental Markdown JSON fences
        ai_analysis = (
            ai_analysis
            .replace("```json", "")
            .replace("```", "")
            .strip()
        )

        return jsonify({

            "success": True,

            "message": (
                "AI document analysis completed!"
            ),

            "document": {

                "id": document["id"],

                "filename": (
                    document["original_filename"]
                ),

                "pages": total_pages,

                "characters": len(
                    extracted_text
                )
            },

            "analysis": ai_analysis

        }), 200

    except Exception as error:

        print(
            "Gemini analysis error:",
            error
        )

        return jsonify({

            "success": False,

            "message": (
                "Gemini AI analysis failed."
            ),

            "error": str(error)

        }), 500


# =========================================================
# START SERVER
# =========================================================
# =========================================================
# AI DOCUMENT SUMMARIZATION
# =========================================================

@app.route(
    "/api/summarize/<int:document_id>",
    methods=["GET"]
)
def summarize_document(document_id):

    if gemini_client is None:
        return jsonify({
            "success": False,
            "message": "Gemini API is not configured."
        }), 500

    # Get user's summarization instruction
    user_prompt = request.args.get(
        "prompt",
        "Summarise this document briefly."
    ).strip()

    if not user_prompt:
        user_prompt = "Summarise this document briefly."

    connection = get_db()

    document = connection.execute(
        """
        SELECT
            id,
            original_filename,
            file_path,
            file_type
        FROM documents
        WHERE id = ?
        """,
        (document_id,)
    ).fetchone()

    connection.close()

    if not document:
        return jsonify({
            "success": False,
            "message": "Document not found."
        }), 404

    if document["file_type"] != "pdf":
        return jsonify({
            "success": False,
            "message": "Summarization currently supports PDF documents."
        }), 400

    file_path = document["file_path"]

    if not os.path.exists(file_path):
        return jsonify({
            "success": False,
            "message": "Uploaded document could not be found."
        }), 404

    # ---------------------------------------------------------
    # Extract PDF text
    # ---------------------------------------------------------

    try:

        extracted_text = ""

        with open(file_path, "rb") as pdf_file:

            pdf_reader = PyPDF2.PdfReader(pdf_file)

            for page in pdf_reader.pages:

                page_text = page.extract_text()

                if page_text:
                    extracted_text += page_text + "\n"

        extracted_text = extracted_text.strip()

        if not extracted_text:
            return jsonify({
                "success": False,
                "message": "No readable text was found in this document."
            }), 422

    except Exception as error:

        print(
            "Summarization extraction error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Could not extract text from the document."
        }), 500

    # ---------------------------------------------------------
    # Limit very large documents
    # ---------------------------------------------------------

    if len(extracted_text) > 50000:

        extracted_text = (
            extracted_text[:30000]
            + "\n\n"
            + "[Middle portion omitted for summarization]"
            + "\n\n"
            + extracted_text[-20000:]
        )

    # ---------------------------------------------------------
    # Gemini summarization prompt
    # ---------------------------------------------------------

    prompt = f"""
You are UDIS, a professional AI document summarization system.

The user has provided the following instruction:

USER INSTRUCTION:
{user_prompt}

Follow the user's instruction carefully.

IMPORTANT RULES:

- Actually summarize the document.
- Do NOT reproduce the entire document.
- Do NOT unnecessarily repeat information.
- Do NOT invent information.
- Use ONLY information found in the uploaded document.
- Keep the response concise unless the user explicitly asks for more detail.
- If the user asks for a specific number of lines, approximately follow that limit.
- If the user asks for key points, provide only the important key points.
- If the user asks for a short summary, keep it short.
- If the user asks for simple language, use simple language.
- Follow any other reasonable summarization instruction given by the user.

DOCUMENT:
-------------------------
{extracted_text}
-------------------------

Now provide ONLY the requested summary.
"""

    # ---------------------------------------------------------
    # Gemini call with automatic retry
    # ---------------------------------------------------------

    import time

    max_attempts = 4
    summary = ""

    for attempt in range(max_attempts):

        try:

            response = gemini_client.models.generate_content(
                model=GEMINI_MODEL,
                contents=prompt
            )

            summary = (response.text or "").strip()

            if summary:
                break

            print(
                f"Gemini returned empty summary "
                f"(attempt {attempt + 1}/{max_attempts})"
            )

        except Exception as error:

            error_text = str(error)

            print(
                f"Gemini summarization attempt "
                f"{attempt + 1}/{max_attempts} failed:",
                error
            )

            # Retry temporary Gemini availability errors
            if "503" in error_text or "UNAVAILABLE" in error_text:

                if attempt < max_attempts - 1:

                    wait_time = 2 ** attempt

                    print(
                        f"Gemini temporarily unavailable. "
                        f"Retrying in {wait_time} seconds..."
                    )

                    time.sleep(wait_time)
                    continue

            # Non-temporary error
            return jsonify({
                "success": False,
                "message": "Gemini summarization failed.",
                "error": error_text
            }), 500

        # Empty response — retry
        if not summary and attempt < max_attempts - 1:

            wait_time = 2 ** attempt

            print(
                f"Retrying empty Gemini response "
                f"in {wait_time} seconds..."
            )

            time.sleep(wait_time)

    # ---------------------------------------------------------
    # Final check
    # ---------------------------------------------------------

    if not summary:

        return jsonify({
            "success": False,
            "message": (
                "Gemini is temporarily unavailable. "
                "Please try the summary again."
            )
        }), 503

    # ---------------------------------------------------------
    # Successful response
    # ---------------------------------------------------------

    return jsonify({
        "success": True,
        "message": "Summary generated successfully!",
        "document": {
            "id": document["id"],
            "filename": document["original_filename"]
        },
        "prompt": user_prompt,
        "summary": summary
    }), 200
# =========================================================
# RESUME SKILL-BASED SHORTLISTING
# =========================================================

from docx import Document


def extract_resume_text(file):
    filename = file.filename.lower()

    # PDF
    if filename.endswith(".pdf"):
        try:
            reader = PyPDF2.PdfReader(file)
            text = ""

            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"

            return text.strip()

        except Exception:
            return ""

    # DOCX
    if filename.endswith(".docx"):
        try:
            document = Document(file)
            text = []

            for paragraph in document.paragraphs:
                if paragraph.text.strip():
                    text.append(paragraph.text)

            return "\n".join(text).strip()

        except Exception:
            return ""

    return ""


@app.route(
    "/api/shortlist",
    methods=["POST"]
)
def shortlist_resumes():

    if gemini_client is None:
        return jsonify({
            "success": False,
            "message": "Gemini API is not configured."
        }), 500

    job_skills = request.form.get(
        "job_skills",
        ""
    ).strip()

    resume_files = request.files.getlist(
        "resumes"
    )

    if not job_skills:
        return jsonify({
            "success": False,
            "message": "Required job skills are missing."
        }), 400

    if not resume_files:
        return jsonify({
            "success": False,
            "message": "No resumes were uploaded."
        }), 400

    candidates = []

    for resume_file in resume_files:

        if not resume_file.filename:
            continue

        filename = secure_filename(
            resume_file.filename
        )

        resume_text = extract_resume_text(
            resume_file
        )

        if not resume_text:
            candidates.append({
                "candidate": filename,
                "match_score": 0,
                "matched_skills": [],
                "missing_skills": [],
                "recommendation": "Unable to extract resume text."
            })
            continue

        prompt = f"""
You are UDIS, an AI recruitment intelligence system.

Evaluate this candidate resume against the required
skills for a job.

REQUIRED JOB SKILLS:
{job_skills}

CANDIDATE RESUME:
{resume_text}

Return ONLY valid JSON in exactly this structure:

{{
  "match_score": 0,
  "matched_skills": [],
  "missing_skills": [],
  "recommendation": "",
  "summary": ""
}}

Rules:

- match_score must be a number from 0 to 100.
- matched_skills must contain only skills found in both
  the job requirements and the candidate resume.
- missing_skills must contain required skills that are
  not clearly present in the resume.
- recommendation should be one of:
  "Strong Match",
  "Good Match",
  "Moderate Match",
  "Low Match".
- Do not invent skills or experience.
- Evaluate the candidate based primarily on the required
  skills.
"""

        try:

            response = gemini_client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt
            )

            ai_text = response.text.strip()

            # Remove accidental markdown fences
            ai_text = (
                ai_text
                .replace("```json", "")
                .replace("```", "")
                .strip()
            )

            import json

            result = json.loads(ai_text)

            candidates.append({
                "candidate": filename,
                "match_score": result.get(
                    "match_score",
                    0
                ),
                "matched_skills": result.get(
                    "matched_skills",
                    []
                ),
                "missing_skills": result.get(
                    "missing_skills",
                    []
                ),
                "recommendation": result.get(
                    "recommendation",
                    "Moderate Match"
                ),
                "summary": result.get(
                    "summary",
                    ""
                )
            })

        except Exception as error:

            print(
                "Resume analysis error:",
                error
            )

            candidates.append({
                "candidate": filename,
                "match_score": 0,
                "matched_skills": [],
                "missing_skills": [],
                "recommendation": "Analysis failed",
                "summary": "Unable to analyze this resume."
            })

    # Highest score first
    candidates.sort(
        key=lambda item: float(
            item.get("match_score", 0)
        ),
        reverse=True
    )

    # Add ranking
    for index, candidate in enumerate(
        candidates,
        start=1
    ):
        candidate["rank"] = index

    return jsonify({
        "success": True,
        "message": "Resume shortlisting completed successfully.",
        "required_skills": job_skills,
        "total_candidates": len(candidates),
        "candidates": candidates
    }), 200
# =========================================================
# INVOICE VERIFICATION
# Supports both text-based PDFs and scanned/image PDFs
# =========================================================

import io
import json
import re
import fitz  # PyMuPDF
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
from PIL import Image


def extract_invoice_text(invoice_file):
    """
    Extract invoice text in two stages:
    1. Try normal PDF text extraction.
    2. If the PDF is scanned/image-based, render each page and use OCR.
    """
    filename = invoice_file.filename.lower()

    if not filename.endswith(".pdf"):
        raise ValueError("Please upload a PDF invoice.")

    pdf_bytes = invoice_file.read()

    if not pdf_bytes:
        raise ValueError("The invoice file is empty.")

    # -----------------------------------------------------
    # STEP 1: Normal text extraction
    # -----------------------------------------------------
    extracted_text = ""

    try:
        pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_bytes))

        for page in pdf_reader.pages:
            page_text = page.extract_text()
            if page_text:
                extracted_text += page_text + "\n"

        extracted_text = extracted_text.strip()

    except Exception as error:
        print("Normal PDF extraction failed:", error)

    # If enough text was found, use it directly.
    if len(extracted_text) >= 30:
        return extracted_text, "PDF text extraction"

    # -----------------------------------------------------
    # STEP 2: OCR fallback for scanned/image PDFs
    # -----------------------------------------------------
    print("No usable PDF text found. Starting OCR...")

    ocr_text = []

    try:
        pdf_document = fitz.open(stream=pdf_bytes, filetype="pdf")

        for page_number in range(len(pdf_document)):
            page = pdf_document.load_page(page_number)

            # Render page at a good resolution for OCR.
            matrix = fitz.Matrix(2.5, 2.5)
            pixmap = page.get_pixmap(
                matrix=matrix,
                alpha=False
            )

            image = Image.open(
                io.BytesIO(pixmap.tobytes("png"))
            )

            page_text = pytesseract.image_to_string(
                image,
                config="--psm 6"
            )

            if page_text.strip():
                ocr_text.append(
                    f"--- Page {page_number + 1} ---\n"
                    f"{page_text.strip()}"
                )

        pdf_document.close()

    except Exception as error:
        print("OCR extraction error:", error)
        raise RuntimeError(
            "The PDF could not be read. Make sure Tesseract OCR "
            "is installed and available in your system PATH."
        )

    final_text = "\n\n".join(ocr_text).strip()

    if not final_text:
        raise ValueError(
            "Could not extract readable text from this invoice, "
            "even after OCR."
        )

    return final_text, "OCR"


def clean_invoice_ai_json(ai_text):
    """
    Remove common Markdown formatting around Gemini's JSON response.
    """
    ai_text = ai_text.strip()

    ai_text = re.sub(
        r"^```(?:json)?\s*",
        "",
        ai_text,
        flags=re.IGNORECASE
    )

    ai_text = re.sub(
        r"\s*```$",
        "",
        ai_text
    )

    # If Gemini returned extra text around the JSON,
    # keep only the outermost JSON object.
    start = ai_text.find("{")
    end = ai_text.rfind("}")

    if start != -1 and end != -1 and end > start:
        ai_text = ai_text[start:end + 1]

    return ai_text.strip()


@app.route(
    "/api/verify-invoice",
    methods=["POST"]
)
def verify_invoice():

    if gemini_client is None:
        return jsonify({
            "success": False,
            "message": "Gemini API is not configured."
        }), 500

    if "invoice" not in request.files:
        return jsonify({
            "success": False,
            "message": "No invoice file was received."
        }), 400

    invoice_file = request.files["invoice"]

    if invoice_file.filename == "":
        return jsonify({
            "success": False,
            "message": "No invoice was selected."
        }), 400

    if not invoice_file.filename.lower().endswith(".pdf"):
        return jsonify({
            "success": False,
            "message": "Please upload a PDF invoice."
        }), 400

    try:
        # -------------------------------------------------
        # Extract text from either a normal or scanned PDF
        # -------------------------------------------------
        extracted_text, extraction_method = extract_invoice_text(
            invoice_file
        )

        # -------------------------------------------------
        # Gemini invoice verification
        # -------------------------------------------------
        prompt = f"""
You are UDIS Invoice Verification AI.

Analyze the following invoice carefully.

The invoice text was obtained using:
{extraction_method}

IMPORTANT:
- Treat the extracted invoice text as the source of truth.
- Do not invent missing values.
- If a value is unclear or unavailable, use "Not found".
- Check the arithmetic independently.
- Check every line item's quantity × unit price where possible.
- Check subtotal against line-item totals.
- Check taxes/GST against the stated taxable amount where possible.
- Check the final total against subtotal + taxes + other charges - discounts.
- If the invoice contains multiple tax components such as CGST and SGST,
  evaluate them separately when possible.
- Do not mark an invoice fraudulent merely because OCR formatting is imperfect.
- Report uncertainty clearly.

Return ONLY valid JSON in exactly this structure:

{{
    "invoice_number": "",
    "invoice_date": "",
    "vendor": "",
    "customer": "",
    "currency": "",
    "subtotal": "",
    "discount": "",
    "taxes": "",
    "tax_breakdown": [],
    "other_charges": "",
    "total_amount": "",
    "line_item_check": {{
        "status": "Verified",
        "details": []
    }},
    "calculation_status": "Consistent",
    "tax_status": "Verified",
    "consistency_status": "Consistent",
    "issues": [],
    "overall_status": "Verified",
    "summary": ""
}}

Allowed status values:
- calculation_status: "Consistent" or "Inconsistent" or "Unable to Verify"
- tax_status: "Verified" or "Inconsistent" or "Unable to Verify"
- consistency_status: "Consistent" or "Inconsistent" or "Unable to Verify"
- overall_status: "Verified" or "Inconsistent" or "Unable to Verify"

Invoice text:
-------------------------
{extracted_text}
-------------------------
"""

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        ai_text = response.text or ""

        if not ai_text.strip():
            return jsonify({
                "success": False,
                "message": "Gemini returned an empty verification result."
            }), 500

        ai_text = clean_invoice_ai_json(ai_text)

        result = json.loads(ai_text)

        return jsonify({
            "success": True,
            "message": "Invoice verification completed successfully.",
            "extraction_method": extraction_method,
            "verification": result
        }), 200

    except json.JSONDecodeError as error:
        print("Invoice JSON parsing error:", error)

        return jsonify({
            "success": False,
            "message": (
                "Gemini returned an invalid verification format. "
                "Please try the invoice again."
            ),
            "error": str(error)
        }), 500

    except ValueError as error:
        print("Invoice validation error:", error)

        return jsonify({
            "success": False,
            "message": str(error)
        }), 422

    except RuntimeError as error:
        print("Invoice OCR error:", error)

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    except Exception as error:
        print("Invoice verification error:", error)

        return jsonify({
            "success": False,
            "message": "Invoice verification failed.",
            "error": str(error)
        }), 500

# =========================================================
# SMART Q&A
# =========================================================

@app.route(
    "/api/smart-qa",
    methods=["POST"]
)
def smart_qa():

    if gemini_client is None:
        return jsonify({
            "success": False,
            "message": "Gemini API is not configured."
        }), 500

    data = request.get_json()

    if not data:
        return jsonify({
            "success": False,
            "message": "Invalid request."
        }), 400

    document_id = data.get("document_id")
    question = data.get("question", "").strip()

    if not document_id:
        return jsonify({
            "success": False,
            "message": "Document ID is required."
        }), 400

    if not question:
        return jsonify({
            "success": False,
            "message": "Please enter a question."
        }), 400

    # -----------------------------------------------------
    # GET DOCUMENT
    # -----------------------------------------------------

    connection = get_db()

    document = connection.execute(
        """
        SELECT
            id,
            original_filename,
            file_path,
            file_type
        FROM documents
        WHERE id = ?
        """,
        (document_id,)
    ).fetchone()

    connection.close()

    if not document:
        return jsonify({
            "success": False,
            "message": "Document not found."
        }), 404

    file_path = document["file_path"]

    if not os.path.exists(file_path):
        return jsonify({
            "success": False,
            "message": "Uploaded document could not be found."
        }), 404

    # -----------------------------------------------------
    # EXTRACT DOCUMENT TEXT
    # Supports PDF + PNG + JPG + JPEG
    # -----------------------------------------------------

    try:

        extracted_text = ""

        file_type = (
            document["file_type"] or ""
        ).lower()

        # -------------------------------------------------
        # PDF
        # -------------------------------------------------

        if file_type == "pdf":

            with open(
                file_path,
                "rb"
            ) as pdf_file:

                pdf_reader = PyPDF2.PdfReader(
                    pdf_file
                )

                for page in pdf_reader.pages:

                    page_text = page.extract_text()

                    if page_text:
                        extracted_text += (
                            page_text + "\n"
                        )

            extracted_text = extracted_text.strip()

            # OCR fallback for scanned PDFs
            if len(extracted_text) < 30:

                try:

                    import fitz
                    import pytesseract
                    from PIL import Image
                    import io

                    ocr_text = []

                    pdf_document = fitz.open(
                        file_path
                    )

                    for page_number in range(
                        len(pdf_document)
                    ):

                        page = pdf_document.load_page(
                            page_number
                        )

                        matrix = fitz.Matrix(
                            2,
                            2
                        )

                        pixmap = page.get_pixmap(
                            matrix=matrix,
                            alpha=False
                        )

                        image = Image.open(
                            io.BytesIO(
                                pixmap.tobytes("png")
                            )
                        )

                        page_text = (
                            pytesseract.image_to_string(
                                image,
                                config="--psm 6"
                            )
                        )

                        if page_text.strip():

                            ocr_text.append(
                                page_text.strip()
                            )

                    pdf_document.close()

                    if ocr_text:
                        extracted_text = (
                            "\n\n".join(ocr_text)
                        )

                except Exception as ocr_error:

                    print(
                        "Smart Q&A PDF OCR error:",
                        ocr_error
                    )

        # -------------------------------------------------
        # IMAGE
        # -------------------------------------------------

        elif file_type in [
            "png",
            "jpg",
            "jpeg"
        ]:

            try:

                import pytesseract
                from PIL import Image

                image = Image.open(
                    file_path
                )

                extracted_text = (
                    pytesseract.image_to_string(
                        image,
                        config="--psm 6"
                    ).strip()
                )

            except Exception as image_error:

                print(
                    "Smart Q&A image OCR error:",
                    image_error
                )

                return jsonify({
                    "success": False,
                    "message": (
                        "Could not read the uploaded "
                        "image document."
                    ),
                    "error": str(image_error)
                }), 500

        else:

            return jsonify({
                "success": False,
                "message": (
                    "This document format is not "
                    "supported for Smart Q&A."
                )
            }), 400

    except Exception as error:

        print(
            "Smart Q&A text extraction error:",
            error
        )

        return jsonify({
            "success": False,
            "message": (
                "Could not extract readable text "
                "from the document."
            ),
            "error": str(error)
        }), 500

    # -----------------------------------------------------
    # CHECK TEXT
    # -----------------------------------------------------

    if not extracted_text:

        return jsonify({
            "success": False,
            "message": (
                "No readable text was found "
                "in this document."
            )
        }), 422

    # -----------------------------------------------------
    # LIMIT VERY LARGE DOCUMENTS
    # -----------------------------------------------------

    if len(extracted_text) > 50000:

        extracted_text = (
            extracted_text[:30000]
            + "\n\n"
            + "[Middle portion omitted for AI processing]"
            + "\n\n"
            + extracted_text[-20000:]
        )

    # -----------------------------------------------------
    # GEMINI SMART Q&A PROMPT
    # -----------------------------------------------------

    prompt = f"""
You are UDIS Smart Q&A, an AI assistant that answers
questions about uploaded documents.

DOCUMENT NAME:
{document["original_filename"]}

DOCUMENT CONTENT:
-------------------------
{extracted_text}
-------------------------

USER QUESTION:
{question}

IMPORTANT RULES:

- Answer the user's question using ONLY the information
  contained in the uploaded document.
- Do not invent information.
- Do not assume information that is not present.
- If the answer cannot be found in the document, clearly say:
  "This information was not found in the document."
- Give a direct and useful answer.
- Keep the answer concise but provide enough explanation.
- If the question asks for multiple points, use bullet points.
- If the document contains dates, names, numbers or other
  important details relevant to the question, preserve them
  accurately.
- Do not answer unrelated questions using general knowledge.
- Do not claim that information exists when it does not.

Now answer the user's question.
"""

    # -----------------------------------------------------
    # SEND QUESTION TO GEMINI
    # -----------------------------------------------------

    try:

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        answer = response.text or ""

        if not answer.strip():

            return jsonify({
                "success": False,
                "message": (
                    "Gemini returned an empty answer."
                )
            }), 500

        return jsonify({
            "success": True,
            "message": "Question answered successfully.",
            "document": {
                "id": document["id"],
                "filename": document["original_filename"]
            },
            "question": question,
            "answer": answer.strip()
        }), 200

    except Exception as error:

        print(
            "Smart Q&A Gemini error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Smart Q&A failed.",
            "error": str(error)
        }), 500
# =====================================================
# FRAUD DETECTION
# =====================================================

@app.route("/api/fraud-detection", methods=["POST"])
def fraud_detection():

    try:

        # -------------------------------------------------
        # Check uploaded file
        # -------------------------------------------------

        if "file" not in request.files:

            return jsonify({
                "success": False,
                "message": "No document was uploaded."
            }), 400

        uploaded_file = request.files["file"]

        if uploaded_file.filename == "":

            return jsonify({
                "success": False,
                "message": "Please select a document."
            }), 400


        # -------------------------------------------------
        # Save temporary file
        # -------------------------------------------------

        fraud_upload_folder = os.path.join(
            app.root_path,
            "uploads"
        )

        os.makedirs(
            fraud_upload_folder,
            exist_ok=True
        )

        file_path = os.path.join(
            fraud_upload_folder,
            uploaded_file.filename
        )

        uploaded_file.save(file_path)


        # -------------------------------------------------
        # Extract text
        # -------------------------------------------------

        extracted_text = ""

        file_extension = os.path.splitext(
            uploaded_file.filename
        )[1].lower()


        if file_extension == ".pdf":

            try:

                with open(
                    file_path,
                    "rb"
                ) as pdf_file:

                    pdf_reader = PyPDF2.PdfReader(
                        pdf_file
                    )

                    for page in pdf_reader.pages:

                        page_text = (
                            page.extract_text()
                        )

                        if page_text:

                            extracted_text += (
                                page_text + "\n"
                            )

            except Exception as error:

                print(
                    "PDF extraction error:",
                    error
                )


        elif file_extension in [
            ".txt"
        ]:

            with open(
                file_path,
                "r",
                encoding="utf-8",
                errors="ignore"
            ) as text_file:

                extracted_text = (
                    text_file.read()
                )


        else:

            extracted_text = (
                "Text extraction from this "
                "image format is limited. "
                "Analyze the available document "
                "information and visible indicators."
            )


        extracted_text = (
            extracted_text.strip()
        )


        # -------------------------------------------------
        # Check Gemini
        # -------------------------------------------------

        if gemini_client is None:

            return jsonify({
                "success": False,
                "message": (
                    "Gemini API is not configured. "
                    "Check your .env file."
                )
            }), 500


        # -------------------------------------------------
        # Limit very large text
        # -------------------------------------------------

        if len(extracted_text) > 25000:

            extracted_text = (
                extracted_text[:25000]
            )


        # -------------------------------------------------
        # Fraud Detection Prompt
        # -------------------------------------------------

        prompt = f"""
You are UDIS (Unified Document Intelligence System),
an AI-assisted document fraud detection system.

Analyze the uploaded certificate or document for meaningful
evidence that it may have been manipulated, altered, fabricated,
or contain contradictory information.

IMPORTANT:
This system is an AI-assisted screening tool. It must NOT claim
that a document is legally genuine or legally fraudulent.

Your analysis must focus on meaningful evidence of possible
document manipulation, not harmless OCR or formatting artifacts.

CHECK CAREFULLY FOR:

1. Contradictory information within the document.
2. Clearly altered names, certificate numbers, marks, grades,
   dates, amounts, or other important fields.
3. Text indicating that the document is fake, fictional,
   invalid, a test document, or intentionally fabricated.
4. Clearly suspicious or invalid verification information.
5. Duplicate, conflicting, or impossible document details when
   the contradiction is clearly supported by the document.
6. Strong evidence of editing or manipulation of important fields.
7. Other concrete indicators that reasonably suggest possible
   document manipulation.

IMPORTANT RULES:

- Use ONLY information available in the uploaded document.
- Do NOT invent facts.
- Do NOT assume a document is fraudulent simply because of its date.
- A certificate can have any legitimate issue or completion date.
- Do NOT treat a future date alone as evidence of fraud.
- Do NOT treat spelling mistakes alone as evidence of fraud.
- Do NOT treat missing spaces as evidence of fraud.
- Do NOT treat line breaks as evidence of fraud.
- Do NOT treat OCR extraction errors as evidence of fraud.
- Do NOT treat unusual fonts, formatting, layout, or text
  extraction artifacts alone as evidence of fraud.
- Do NOT treat missing information as fraud unless the missing
  information creates a clear and meaningful contradiction or
  suspicious condition.
- Do NOT treat a document as fraudulent merely because it looks
  different from a typical certificate.
- Do NOT claim that a document is authentic with absolute certainty.
- If the document contains no meaningful suspicious indicators,
  give a positive low-risk result.
- If there are only minor OCR, spacing, formatting, or extraction
  issues, ignore them and give a low-risk result.
- A low-risk result means that no significant signs of manipulation
  were detected in the available document content. It does NOT
  guarantee legal authenticity.

RISK SCORE GUIDELINES:

0-20:
No significant suspicious indicators.
The document appears internally consistent based on the available
content.

21-50:
Some unusual or uncertain information exists, but there is not
enough meaningful evidence to indicate manipulation.

51-100:
There are meaningful and concrete indicators of possible
manipulation, fabrication, contradictory information, or clearly
invalid document details.

STATUS RULES:

Use:

"NO SIGNIFICANT MANIPULATION DETECTED"

when there are no meaningful indicators of manipulation.

Use:

"POTENTIAL MANIPULATION DETECTED"

when there is concrete evidence suggesting possible manipulation,
fabrication, alteration, or serious contradiction.

Use:

"INSUFFICIENT EVIDENCE"

only when the available document content is genuinely insufficient
to perform a reasonable assessment.

IMPORTANT:
Do not automatically use "POTENTIAL MANIPULATION DETECTED".
A normal-looking document with no meaningful suspicious evidence
should receive:

"NO SIGNIFICANT MANIPULATION DETECTED"

with a low risk score.

Return ONLY valid JSON in exactly this structure:

{{
    "status": "",
    "risk_score": 0,
    "summary": "",
    "concerns": [],
    "recommendations": []
}}

The "concerns" array should contain only meaningful concerns
supported by the document.

The "recommendations" array should provide sensible next steps.
For a low-risk document, explain that no significant manipulation
was detected and that official verification may be used when
required.

Document filename:
{uploaded_file.filename}

Document text:
-------------------------
{extracted_text}
-------------------------
"""


        # -------------------------------------------------
        # Gemini Analysis
        # -------------------------------------------------

        response = gemini_client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt
        )


        response_text = (
            response.text.strip()
        )


        # -------------------------------------------------
        # Clean JSON response
        # -------------------------------------------------

        if response_text.startswith(
            "```json"
        ):

            response_text = (
                response_text
                .replace("```json", "")
                .replace("```", "")
                .strip()
            )

        elif response_text.startswith(
            "```"
        ):

            response_text = (
                response_text
                .replace("```", "")
                .strip()
            )


        # -------------------------------------------------
        # Convert Gemini response to JSON
        # -------------------------------------------------

        fraud_result = json.loads(
            response_text
        )


        # -------------------------------------------------
        # Return result
        # -------------------------------------------------

        return jsonify({
            "success": True,
            "filename": uploaded_file.filename,
            "status": fraud_result.get(
                "status",
                "INSUFFICIENT EVIDENCE"
            ),
            "risk_score": fraud_result.get(
                "risk_score",
                0
            ),
            "summary": fraud_result.get(
                "summary",
                ""
            ),
            "concerns": fraud_result.get(
                "concerns",
                []
            ),
            "recommendations": fraud_result.get(
                "recommendations",
                []
            )
        }), 200


    except json.JSONDecodeError as error:

        print(
            "Fraud detection JSON error:",
            error
        )

        return jsonify({
            "success": False,
            "message": (
                "AI returned an invalid result. "
                "Please try again."
            )
        }), 500


    except Exception as error:

        print(
            "Fraud detection error:",
            error
        )

        return jsonify({
            "success": False,
            "message": (
                "Fraud detection failed."
            ),
            "error": str(error)
        }), 500

# =====================================================
# SECURE DOCUMENT VAULT
# =====================================================

@app.route("/api/vault", methods=["GET"])
def get_vault_documents():

    try:
        vault_folder = os.path.join(
            app.root_path,
            "vault"
        )

        os.makedirs(
            vault_folder,
            exist_ok=True
        )

        documents = []

        for filename in os.listdir(vault_folder):

            file_path = os.path.join(
                vault_folder,
                filename
            )

            if os.path.isfile(file_path):

                file_size = os.path.getsize(
                    file_path
                )

                documents.append({
                    "filename": filename,
                    "size": f"{round(file_size / 1024, 2)} KB"
                })

        return jsonify({
            "success": True,
            "documents": documents
        }), 200

    except Exception as error:

        print(
            "Vault loading error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Unable to load secure documents."
        }), 500


@app.route("/api/vault", methods=["POST"])
def upload_vault_document():

    try:

        if "file" not in request.files:

            return jsonify({
                "success": False,
                "message": "No document was uploaded."
            }), 400

        uploaded_file = request.files["file"]

        if uploaded_file.filename == "":

            return jsonify({
                "success": False,
                "message": "Please select a document."
            }), 400


        # Secure the filename
        filename = secure_filename(
            uploaded_file.filename
        )

        if not filename:

            return jsonify({
                "success": False,
                "message": "Invalid filename."
            }), 400


        # Create vault folder
        vault_folder = os.path.join(
            app.root_path,
            "vault"
        )

        os.makedirs(
            vault_folder,
            exist_ok=True
        )


        # Save document
        file_path = os.path.join(
            vault_folder,
            filename
        )

        uploaded_file.save(
            file_path
        )


        return jsonify({
            "success": True,
            "message": "Document securely stored.",
            "filename": filename
        }), 200


    except Exception as error:

        print(
            "Vault upload error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Unable to store the document.",
            "error": str(error)
        }), 500


@app.route("/api/vault/<filename>", methods=["DELETE"])
def delete_vault_document(filename):

    try:

        filename = secure_filename(
            filename
        )

        vault_folder = os.path.join(
            app.root_path,
            "vault"
        )

        file_path = os.path.join(
            vault_folder,
            filename
        )

        if not os.path.exists(file_path):

            return jsonify({
                "success": False,
                "message": "Document not found."
            }), 404


        os.remove(file_path)


        return jsonify({
            "success": True,
            "message": "Document deleted successfully."
        }), 200


    except Exception as error:

        print(
            "Vault delete error:",
            error
        )

        return jsonify({
            "success": False,
            "message": "Unable to delete the document.",
            "error": str(error)
        }), 500


# =========================================================
# START SERVER
# =========================================================

if __name__ == "__main__":
    create_table()

    app.run(
        debug=True
    )
