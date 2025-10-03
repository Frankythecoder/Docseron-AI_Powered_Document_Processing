# Docseron-AI

A comprehensive AI-powered full-stack web application for processing exam documents and evaluating student submissions. Features OCR text extraction, text analysis, comparison, evaluation, and enhancement capabilities. Built with Django (backend), Celery (async processing), Redis (task broker), and a modern React (Vite, Material-UI) frontend.

---

## Features
- **Document Upload & OCR**: Upload images or PDF documents and extract text using AWS Textract
- **Document Management**: View, list, delete, and download processed documents with extracted text as PDF
- **Text Comparison**: Compare two texts to determine which is more professional and better using AI analysis
- **Document Evaluation**: Evaluate student submissions against reference texts, identify differences, and assign marks out of custom total marks
- **Text Enhancement**: Improve text to be more professional, grammatically correct, and well-structured using AI
- **Asynchronous Processing**: All AI operations run asynchronously using Celery and Redis
- **Modern UI**: Responsive React frontend with Material-UI components
- **S3 Integration**: Optional cloud storage support for uploaded files

---

## Tech Stack
- **Backend:** Django, Celery, Redis, Pillow, AWS-Textract, PyPDF2, django-cors-headers, boto3, OpenAI
- **Frontend:** React, Vite, TypeScript, Material-UI, Axios, React Router

---

## Requirements

### Backend
- Python 3.9+
- pip
- Redis (for Celery broker & result backend)
- AWS Account (for Textract OCR)
- OpenAI API Key (for text analysis, evaluation, and enhancement)

### Frontend
- Node.js 18+
- npm 9+

---

## Backend Setup

1. **Clone the repository and navigate to the backend root:**
   ```bash
   cd ai_exams
   ```
2. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```
3. **Start Redis server:**
   ```bash
   redis-server
   ```
4. **Apply Django migrations:**
   ```bash
   python manage.py migrate
   ```
5. **Start Django development server:**
   ```bash
   python manage.py runserver
   ```
6. **Install and run Docker Desktop**
   - Download, install and keep Docker desktop running on your local machnie for celery to task properly.
7. **Start Celery worker (in a new terminal):**
   ```bash
   celery -A ai_exams worker --loglevel=info
   ```

---

## Frontend Setup

1. **Navigate to the frontend directory:**
   ```bash
   cd frontend
   ```
2. **Install Node dependencies:**
   ```bash
   npm install
   ```
3. **Start the Vite development server:**
   ```bash
   npm run dev
   ```
   The app will be available at [http://localhost:5173](http://localhost:5173)

---

## Usage
- **Document Upload**: Go to `/upload` to upload images or PDFs and extract text using OCR
- **Document Management**: Browse documents in `/list`, view details and previews, download extracted text as PDF, delete documents
- **Text Comparison**: Use `/text-analysis` to compare two texts and determine which is better using AI
- **Document Evaluation**: Access `/document-evaluator` to evaluate student submissions against reference texts, find differences, and assign marks
- **Text Enhancement**: Visit `/document-enhancer` to improve text for professionalism, grammar, and structure using AI
- **History**: View history of analyses, evaluations, and enhancements in respective list pages

---

## Folder Structure
```
ai_exams/
  ai_exams/         # Django project settings and configuration
  scanner/          # Django app (models for documents/analysis/evaluation/enhancement, views, async tasks)
  media/            # Uploaded files and extracted content
  db.sqlite3        # SQLite database
  manage.py         # Django entrypoint
frontend/
  src/              # React app source code (upload, analysis, evaluation, enhancement components)
  public/           # Static assets
  package.json      # Frontend dependencies
  vite.config.ts    # Vite config (proxies /scanner and /media)
```

---

## Troubleshooting
- **CORS/CSRF errors:** Ensure `django-cors-headers` is installed and settings are correct in `settings.py`.
- **Media files 404:** Make sure Vite proxy for `/media` is set and Django is serving media in development.
- **Celery not processing:** Ensure Redis is running and Celery worker is started.
- **AWS Textract errors:** Verify AWS credentials and region are correctly set in environment variables.
- **OpenAI API errors:** Check that OPENAI_API_KEY is set and has sufficient credits.
- **Text analysis tasks failing:** Ensure Celery worker is running and can access OpenAI API.

---

## Requirements Summary

### Backend (`requirements.txt`)
```
Django>=4.2,<5.0
celery>=5.3.0
redis>=4.5.0
django-celery-results>=2.5.0
Pillow>=10.0.0
PyPDF2>=3.0.0
boto3>=1.28.0
django-cors-headers>=4.0.0
openai>=1.0.0
```

### Frontend (`package.json`)
- See `package.json` for full list, including:
  - `@mui/material`, `@mui/icons-material`, `react`, `react-dom`, `react-router-dom`, `axios`, `vite`, `typescript`

---

## License
MIT (or specify your license)
