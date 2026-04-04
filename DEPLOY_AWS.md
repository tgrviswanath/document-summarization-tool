# AWS Deployment Guide — Project 07 Document Summarization Tool

---

## AWS Services for Document Summarization

### 1. Ready-to-Use AI (No Model Needed)

| Service                    | What it does                                                                 | When to use                                        |
|----------------------------|------------------------------------------------------------------------------|----------------------------------------------------|
| **Amazon Bedrock**         | Claude/Titan for high-quality abstractive summarization via prompt           | Replace your BART/DistilBART pipeline              |
| **Amazon Textract**        | Extract text from PDF/DOCX/images before summarization                       | Replace your PyMuPDF + python-docx pipeline        |
| **Amazon Comprehend**      | Key phrase extraction as lightweight extractive summarization                | When you need fast extractive summaries            |

> **Amazon Bedrock with Claude** is the direct replacement for your HuggingFace BART model — no GPU, no model download, one API call with better quality.

### 2. Host Your Own Model (Keep Current Stack)

| Service                    | What it does                                                        | When to use                                           |
|----------------------------|---------------------------------------------------------------------|-------------------------------------------------------|
| **AWS App Runner**         | Run backend container — simplest, no VPC or cluster needed          | Quickest path to production                           |
| **Amazon ECS Fargate**     | Run backend + nlp-service containers in a private VPC               | Best match for your current microservice architecture |
| **Amazon ECR**             | Store your Docker images                                            | Used with App Runner, ECS, or EKS                     |

### 3. Train and Manage Your Model

| Service                         | What it does                                                        | When to use                                           |
|---------------------------------|---------------------------------------------------------------------|-------------------------------------------------------|
| **AWS SageMaker**               | Fine-tune BART/T5 on domain-specific documents                      | When you need domain-specific summarization           |
| **SageMaker Managed Endpoints** | Serve your fine-tuned summarization model as a REST endpoint        | Replace nlp-service with a managed inference endpoint |

### 4. Frontend Hosting

| Service               | What it does                                                                  |
|-----------------------|-------------------------------------------------------------------------------|
| **Amazon S3**         | Host your React build as a static website                                     |
| **Amazon CloudFront** | CDN in front of S3 — HTTPS, low latency globally                              |

### 5. Supporting Services

| Service                  | Purpose                                                                   |
|--------------------------|---------------------------------------------------------------------------|
| **Amazon S3**            | Store uploaded documents and generated summaries                          |
| **AWS Secrets Manager**  | Store API keys and connection strings instead of .env files               |
| **Amazon CloudWatch**    | Track summarization latency, document sizes, request volume               |

---

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  S3 + CloudFront — React Frontend                           │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTPS
┌──────────────────────▼──────────────────────────────────────┐
│  AWS App Runner / ECS Fargate — Backend (FastAPI :8000)     │
└──────────────────────┬──────────────────────────────────────┘
                       │ Internal
        ┌──────────────┴──────────────┐
        │ Option A                    │ Option B
        ▼                             ▼
┌───────────────────┐    ┌────────────────────────────────────┐
│ ECS Fargate       │    │ Amazon Bedrock (Claude)            │
│ NLP Service :8001 │    │ + Amazon Textract                  │
│ HuggingFace BART  │    │ No model download needed           │
└───────────────────┘    └────────────────────────────────────┘
```

---

## Prerequisites

```bash
aws configure
AWS_REGION=eu-west-2
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
```

---

## Step 1 — Create ECR and Push Images

```bash
aws ecr create-repository --repository-name docsumm/nlp-service --region $AWS_REGION
aws ecr create-repository --repository-name docsumm/backend --region $AWS_REGION
ECR=$AWS_ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR
docker build -f docker/Dockerfile.nlp-service -t $ECR/docsumm/nlp-service:latest ./nlp-service
docker push $ECR/docsumm/nlp-service:latest
docker build -f docker/Dockerfile.backend -t $ECR/docsumm/backend:latest ./backend
docker push $ECR/docsumm/backend:latest
```

---

## Step 2 — Deploy with App Runner

```bash
aws apprunner create-service \
  --service-name docsumm-backend \
  --source-configuration '{
    "ImageRepository": {
      "ImageIdentifier": "'$ECR'/docsumm/backend:latest",
      "ImageRepositoryType": "ECR",
      "ImageConfiguration": {
        "Port": "8000",
        "RuntimeEnvironmentVariables": {
          "NLP_SERVICE_URL": "http://nlp-service:8001"
        }
      }
    }
  }' \
  --instance-configuration '{"Cpu": "2 vCPU", "Memory": "4 GB"}' \
  --region $AWS_REGION
```

---

## Option B — Use Amazon Bedrock (Claude)

```python
import boto3, json

bedrock = boto3.client("bedrock-runtime", region_name="eu-west-2")

def summarize(text: str, max_words: int = 150) -> dict:
    prompt = f"Summarize the following document in {max_words} words:\n\n{text[:10000]}"
    body = json.dumps({"prompt": prompt, "max_tokens_to_sample": 500})
    response = bedrock.invoke_model(
        modelId="anthropic.claude-v2",
        body=body,
        contentType="application/json"
    )
    summary = json.loads(response["body"].read())["completion"].strip()
    return {"summary": summary, "compression_ratio": round(len(summary) / len(text) * 100, 1)}
```

Add to requirements.txt: `boto3>=1.34.0`

---

## Estimated Monthly Cost

| Service                    | Tier              | Est. Cost          |
|----------------------------|-------------------|--------------------|
| App Runner (backend)       | 2 vCPU / 4 GB     | ~$30–40/month      |
| App Runner (nlp-service)   | 2 vCPU / 4 GB     | ~$30–40/month      |
| ECR + S3 + CloudFront      | Standard          | ~$3–7/month        |
| Amazon Bedrock (Claude)    | Pay per token     | ~$5–15/month       |
| **Total (Option A)**       |                   | **~$63–87/month**  |
| **Total (Option B)**       |                   | **~$18–32/month**  |

For exact estimates → https://calculator.aws

---

## Teardown

```bash
aws ecr delete-repository --repository-name docsumm/backend --force
aws ecr delete-repository --repository-name docsumm/nlp-service --force
```
