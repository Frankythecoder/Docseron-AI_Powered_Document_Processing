# AI Exams Document Scanner

A full-stack web application for uploading, processing, and extracting text from images and PDF documents using AI (OCR). Built with Django (backend), Celery (async processing), Redis (task broker), and a modern React (Vite, Material-UI) frontend.

---

## Features
- Upload images or PDF documents
- Asynchronous text extraction using Celery
- View, list, and delete processed documents
- Modern, responsive UI with Material-UI
- PDF and image preview in browser
- S3 upload support (if configured in backend)

---

## Tech Stack
- **Backend:** Django, Celery, Redis, Pillow, AWS-Textract, PyPDF2, django-cors-headers, boto3
- **Frontend:** React, Vite, TypeScript, Material-UI, Axios, React Router

---

## Requirements

### Backend
- Python 3.9+
- pip
- Redis (for Celery broker & result backend)
- Tesseract OCR (for image text extraction)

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
3. **Install Tesseract OCR:**
   - Windows: Download from https://github.com/tesseract-ocr/tesseract
   - Ubuntu: `sudo apt-get install tesseract-ocr`
4. **Start Redis server:**
   ```bash
   redis-server
   ```
5. **Apply Django migrations:**
   ```bash
   python manage.py migrate
   ```
6. **Start Django development server:**
   ```bash
   python manage.py runserver
   ```
3. **Install and run Docker Desktop**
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
- Go to `/upload` to upload a new document (image or PDF)
- View processing status and extracted text
- Browse all documents in `/list`
- View details and preview for each document
- Delete documents as needed

---

## Folder Structure
```
ai_exams/
  ai_exams/         # Django project
  scanner/          # Django app (models, views, tasks, templates)
  media/            # Uploaded files
  db.sqlite3        # SQLite database
  manage.py         # Django entrypoint
frontend/
  src/              # React app source code
  public/           # Static assets
  package.json      # Frontend dependencies
  vite.config.ts    # Vite config (proxies /scanner and /media)
```

---

## Troubleshooting
- **CORS/CSRF errors:** Ensure `django-cors-headers` is installed and settings are correct in `settings.py`.
- **Media files 404:** Make sure Vite proxy for `/media` is set and Django is serving media in development.
- **Celery not processing:** Ensure Redis is running and Celery worker is started.
- **Tesseract not found:** Make sure Tesseract is installed and in your system PATH.

---

## Requirements Summary

### Backend (`requirements.txt`)
```
Django>=4.2,<5.0
celery>=5.3.0
redis>=4.5.0
django-celery-results>=2.5.0
Pillow>=10.0.0
pytesseract>=0.3.10
PyPDF2>=3.0.0
boto3>=1.28.0
django-cors-headers>=4.0.0
```

### Frontend (`package.json`)
- See `package.json` for full list, including:
  - `@mui/material`, `@mui/icons-material`, `react`, `react-dom`, `react-router-dom`, `axios`, `vite`, `typescript`

---

## License
MIT (or specify your license)
