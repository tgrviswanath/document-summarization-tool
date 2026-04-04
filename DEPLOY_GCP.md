# GCP Deployment Guide — Project 07 Document Summarization Tool

---

## GCP Services for Document Summarization

### 1. Ready-to-Use AI (No Model Needed)

| Service                              | What it does                                                                 | When to use                                        |
|--------------------------------------|------------------------------------------------------------------------------|----------------------------------------------------|
| **Vertex AI Gemini**                 | Gemini Pro for high-quality abstractive summarization via prompt             | Replace your BART/DistilBART pipeline              |
| **Cloud Document AI**                | Extract text from PDF/DOCX/images before summarization                       | Replace your PyMuPDF + python-docx pipeline        |
| **Cloud Natural Language API**       | Key phrase extraction as lightweight extractive summarization                | When you need fast extractive summaries            |

> **Vertex AI Gemini Pro** is the direct replacement for your HuggingFace BART model — no GPU, no model download, one API call with better quality.

### 2. Host Your Own Model (Keep Current Stack)

| Service                    | What it does                                                        | When to use                                           |
|----------------------------|---------------------------------------------------------------------|-------------------------------------------------------|
| **Cloud Run**              | Run backend + nlp-service containers — serverless, scales to zero   | Best match for your current microservice architecture |
| **Artifact Registry**      | Store your Docker images                                            | Used with Cloud Run or GKE                            |

### 3. Train and Manage Your Model

| Service                      | What it does                                                              | When to use                                           |
|------------------------------|---------------------------------------------------------------------------|-------------------------------------------------------|
| **Vertex AI**                | Fine-tune T5/BART on domain-specific documents                            | When you need domain-specific summarization           |
| **Vertex AI Endpoints**      | Serve your fine-tuned summarization model as a REST endpoint              | Replace nlp-service with a managed inference endpoint |

### 4. Frontend Hosting

| Service                    | What it does                                                              |
|----------------------------|---------------------------------------------------------------------------|
| **Firebase Hosting**       | Host your React frontend — free tier, auto CI/CD from GitHub              |

### 5. Supporting Services

| Service                        | Purpose                                                                   |
|--------------------------------|---------------------------------------------------------------------------|
| **Cloud Storage**              | Store uploaded documents and generated summaries                          |
| **Secret Manager**             | Store API keys and connection strings instead of .env files               |
| **Cloud Monitoring + Logging** | Track summarization latency, document sizes, request volume               |

---

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Firebase Hosting — React Frontend                          │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────────────────────┐
│  Cloud Run — Backend (FastAPI :8000)                        │
└──────────────────────┬──────────────────────────────────────┘
                       │ Internal HTTPS
        ┌──────────────┴──────────────┐
        │ Option A                    │ Option B
        ▼                             ▼
┌───────────────────┐    ┌────────────────────────────────────┐
│ Cloud Run         │    │ Vertex AI Gemini Pro               │
│ NLP Service :8001 │    │ + Cloud Document AI                │
│ HuggingFace BART  │    │ No model download needed           │
└───────────────────┘    └────────────────────────────────────┘
```

---

## Prerequisites

```bash
gcloud auth login
gcloud projects create docsumm-project --name="Document Summarization"
gcloud config set project docsumm-project
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com aiplatform.googleapis.com \
  documentai.googleapis.com storage.googleapis.com cloudbuild.googleapis.com
```

---

## Step 1 — Create Artifact Registry and Push Images

```bash
GCP_REGION=europe-west2
gcloud artifacts repositories create docsumm-repo \
  --repository-format=docker --location=$GCP_REGION
gcloud auth configure-docker $GCP_REGION-docker.pkg.dev
AR=$GCP_REGION-docker.pkg.dev/docsumm-project/docsumm-repo
docker build -f docker/Dockerfile.nlp-service -t $AR/nlp-service:latest ./nlp-service
docker push $AR/nlp-service:latest
docker build -f docker/Dockerfile.backend -t $AR/backend:latest ./backend
docker push $AR/backend:latest
```

---

## Step 2 — Deploy to Cloud Run

```bash
gcloud run deploy nlp-service \
  --image $AR/nlp-service:latest --region $GCP_REGION \
  --port 8001 --no-allow-unauthenticated \
  --min-instances 1 --max-instances 3 --memory 4Gi --cpu 2

NLP_URL=$(gcloud run services describe nlp-service --region $GCP_REGION --format "value(status.url)")

gcloud run deploy backend \
  --image $AR/backend:latest --region $GCP_REGION \
  --port 8000 --allow-unauthenticated \
  --min-instances 1 --max-instances 5 --memory 1Gi --cpu 1 \
  --set-env-vars NLP_SERVICE_URL=$NLP_URL
```

---

## Option B — Use Vertex AI Gemini Pro

```python
import vertexai
from vertexai.generative_models import GenerativeModel

vertexai.init(project="docsumm-project", location="europe-west2")
model = GenerativeModel("gemini-pro")

def summarize(text: str, max_words: int = 150) -> dict:
    prompt = f"Summarize the following document in {max_words} words:\n\n{text[:10000]}"
    response = model.generate_content(prompt)
    summary = response.text.strip()
    return {"summary": summary, "compression_ratio": round(len(summary) / len(text) * 100, 1)}
```

Add to requirements.txt: `google-cloud-aiplatform>=1.50.0`

---

## Estimated Monthly Cost

| Service                    | Tier                  | Est. Cost          |
|----------------------------|-----------------------|--------------------|
| Cloud Run (backend)        | 1 vCPU / 1 GB         | ~$10–15/month      |
| Cloud Run (nlp-service)    | 2 vCPU / 4 GB         | ~$20–30/month      |
| Artifact Registry          | Storage               | ~$1–2/month        |
| Firebase Hosting           | Free tier             | $0                 |
| Vertex AI Gemini           | Pay per token         | ~$5–15/month       |
| **Total (Option A)**       |                       | **~$31–47/month**  |
| **Total (Option B)**       |                       | **~$16–32/month**  |

For exact estimates → https://cloud.google.com/products/calculator

---

## Teardown

```bash
gcloud run services delete backend --region $GCP_REGION --quiet
gcloud run services delete nlp-service --region $GCP_REGION --quiet
gcloud artifacts repositories delete docsumm-repo --location=$GCP_REGION --quiet
gcloud projects delete docsumm-project
```
