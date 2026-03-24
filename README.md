# Project 07 - Document Summarization Tool

Microservice NLP project that summarizes text, PDF/DOCX files, and web URLs using HuggingFace BART/DistilBART with automatic chunking for long documents.

## Architecture

```
Frontend :3000  →  Backend :8000  →  NLP Service :8001
  React/MUI        FastAPI/httpx      FastAPI/HuggingFace BART
```

## Local Run

```bash
# Terminal 1 - NLP Service (model downloads on first request ~300MB)
cd nlp-service && python -m venv venv && venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001

# Terminal 2 - Backend
cd backend && python -m venv venv && venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 3 - Frontend
cd frontend && npm install && npm start
```

## Docker

```bash
docker-compose up --build
```

## Stack

| Layer | Tools |
|-------|-------|
| NLP Service | HuggingFace Transformers (DistilBART/BART), PyMuPDF, python-docx, BeautifulSoup, rouge-score |
| Backend | FastAPI, httpx, python-multipart |
| Frontend | React, MUI, Recharts |

## Models

| Model | Size | Speed | Quality |
|-------|------|-------|---------|
| `sshleifer/distilbart-cnn-12-6` | ~300MB | Fast (CPU ok) | Good |
| `facebook/bart-large-cnn` | ~1.6GB | Slow on CPU | Best |

Change model in `nlp-service/.env` → `MODEL_NAME=facebook/bart-large-cnn`

## Features

- **3 input modes**: raw text, file upload (PDF/DOCX/TXT), web URL
- **Auto-chunking**: handles documents of any length
- **Adjustable length**: max/min summary word sliders
- **ROUGE scoring**: compare against a reference summary
- **Compression ratio**: visual progress bar showing reduction
