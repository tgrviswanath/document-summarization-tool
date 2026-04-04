# Azure Deployment Guide — Project 07 Document Summarization Tool

---

## Azure Services for Document Summarization

### 1. Ready-to-Use AI (No Model Needed)

| Service                              | What it does                                                                 | When to use                                        |
|--------------------------------------|------------------------------------------------------------------------------|----------------------------------------------------|
| **Azure AI Language — Summarization** | Extractive and abstractive summarization of documents                       | Replace your BART/DistilBART pipeline              |
| **Azure OpenAI Service**             | GPT-4 for high-quality abstractive summarization via prompt                  | When you need best-quality summaries               |
| **Azure AI Document Intelligence**   | Extract text from PDF/DOCX before summarization                              | Replace your PyMuPDF + python-docx pipeline        |

> **Azure AI Language Abstractive Summarization** is the direct replacement for your HuggingFace BART model — no GPU, no model download, one API call.

### 2. Host Your Own Model (Keep Current Stack)

| Service                        | What it does                                                        | When to use                                           |
|--------------------------------|---------------------------------------------------------------------|-------------------------------------------------------|
| **Azure Container Apps**       | Run your 3 Docker containers (frontend, backend, nlp-service)       | Best match for your current microservice architecture |
| **Azure Container Registry**   | Store your Docker images                                            | Used with Container Apps or AKS                       |

### 3. Train and Manage Your Model

| Service                        | What it does                                                              | When to use                                           |
|--------------------------------|---------------------------------------------------------------------------|-------------------------------------------------------|
| **Azure Machine Learning**     | Fine-tune BART/T5 on domain-specific documents                            | When you need domain-specific summarization           |
| **Azure ML Managed Endpoints** | Serve your fine-tuned summarization model as a REST endpoint              | Replace nlp-service with a managed inference endpoint |

### 4. Frontend Hosting

| Service                   | What it does                                                               |
|---------------------------|----------------------------------------------------------------------------|
| **Azure Static Web Apps** | Host your React frontend — free tier available, auto CI/CD from GitHub     |

### 5. Supporting Services

| Service                       | Purpose                                                                  |
|-------------------------------|--------------------------------------------------------------------------|
| **Azure Blob Storage**        | Store uploaded documents and generated summaries                         |
| **Azure Key Vault**           | Store API keys and connection strings instead of .env files              |
| **Azure Monitor + App Insights** | Track summarization latency, document sizes, request volume           |

---

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Azure Static Web Apps — React Frontend                     │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────────────────────┐
│  Azure Container Apps — Backend (FastAPI :8000)             │
└──────────────────────┬──────────────────────────────────────┘
                       │ Internal
        ┌──────────────┴──────────────┐
        │ Option A                    │ Option B
        ▼                             ▼
┌───────────────────┐    ┌────────────────────────────────────┐
│ Container Apps    │    │ Azure AI Language Summarization    │
│ NLP Service :8001 │    │ + Azure OpenAI GPT-4               │
│ HuggingFace BART  │    │ No model download needed           │
└───────────────────┘    └────────────────────────────────────┘
```

---

## Prerequisites

```bash
az login
az group create --name rg-doc-summarization --location uksouth
az extension add --name containerapp --upgrade
```

---

## Step 1 — Create Container Registry and Push Images

```bash
az acr create --resource-group rg-doc-summarization --name docsummarizationacr --sku Basic --admin-enabled true
az acr login --name docsummarizationacr
ACR=docsummarizationacr.azurecr.io
docker build -f docker/Dockerfile.nlp-service -t $ACR/nlp-service:latest ./nlp-service
docker push $ACR/nlp-service:latest
docker build -f docker/Dockerfile.backend -t $ACR/backend:latest ./backend
docker push $ACR/backend:latest
```

---

## Step 2 — Deploy Container Apps

```bash
az containerapp env create --name docsumm-env --resource-group rg-doc-summarization --location uksouth

az containerapp create \
  --name nlp-service --resource-group rg-doc-summarization \
  --environment docsumm-env --image $ACR/nlp-service:latest \
  --registry-server $ACR --target-port 8001 --ingress internal \
  --min-replicas 1 --max-replicas 3 --cpu 2 --memory 4.0Gi

az containerapp create \
  --name backend --resource-group rg-doc-summarization \
  --environment docsumm-env --image $ACR/backend:latest \
  --registry-server $ACR --target-port 8000 --ingress external \
  --min-replicas 1 --max-replicas 5 --cpu 0.5 --memory 1.0Gi \
  --env-vars NLP_SERVICE_URL=http://nlp-service:8001
```

---

## Option B — Use Azure AI Language Summarization

```bash
az cognitiveservices account create \
  --name docsumm-language \
  --resource-group rg-doc-summarization \
  --kind TextAnalytics --sku S --location uksouth --yes
```

```python
from azure.ai.textanalytics import TextAnalyticsClient, AbstractiveSummaryAction
from azure.core.credentials import AzureKeyCredential

client = TextAnalyticsClient(
    endpoint=os.getenv("AZURE_LANGUAGE_ENDPOINT"),
    credential=AzureKeyCredential(os.getenv("AZURE_LANGUAGE_KEY"))
)

def summarize(text: str) -> dict:
    poller = client.begin_abstract_summary([text])
    results = poller.result()
    for result in results:
        if not result.is_error:
            summary = " ".join([s.text for s in result.summaries])
            return {"summary": summary, "compression_ratio": round(len(summary) / len(text) * 100, 1)}
```

---

## Estimated Monthly Cost

| Service                  | Tier      | Est. Cost         |
|--------------------------|-----------|-------------------|
| Container Apps (backend) | 0.5 vCPU  | ~$10–15/month     |
| Container Apps (nlp-svc) | 2 vCPU    | ~$25–35/month     |
| Container Registry       | Basic     | ~$5/month         |
| Static Web Apps          | Free      | $0                |
| Azure AI Language        | S tier    | Pay per call      |
| **Total (Option A)**     |           | **~$40–55/month** |
| **Total (Option B)**     |           | **~$15–20/month** |

For exact estimates → https://calculator.azure.com

---

## Teardown

```bash
az group delete --name rg-doc-summarization --yes --no-wait
```
