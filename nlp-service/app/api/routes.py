import asyncio
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from app.core.summarizer import summarize, rouge_score
from app.core.extractor import extract_text, extract_from_url

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB

router = APIRouter(prefix="/api/v1/nlp", tags=["summarization"])


class TextInput(BaseModel):
    text: str
    max_length: int = 150
    min_length: int = 40
    reference: str = ""


class UrlInput(BaseModel):
    url: str
    max_length: int = 150
    min_length: int = 40


@router.post("/summarize/text")
async def summarize_text(body: TextInput):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="text cannot be empty")
    try:
        loop = asyncio.get_running_loop()
        result = await loop.run_in_executor(None, summarize, body.text, body.max_length, body.min_length)
        if body.reference.strip():
            result["rouge"] = rouge_score(result["summary"], body.reference)
        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/summarize/file")
async def summarize_file(file: UploadFile = File(...), max_length: int = 150, min_length: int = 40):
    allowed = {".pdf", ".docx", ".txt"}
    ext = "." + file.filename.rsplit(".", 1)[-1].lower()
    if ext not in allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Max 20MB")
    try:
        loop = asyncio.get_running_loop()
        text = await loop.run_in_executor(None, extract_text, content, file.filename)
        if not text.strip():
            raise HTTPException(status_code=422, detail="Could not extract text from file")
        result = await loop.run_in_executor(None, summarize, text, max_length, min_length)
        result["filename"] = file.filename
        return result
    except HTTPException:
        raise
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/summarize/url")
async def summarize_url(body: UrlInput):
    try:
        loop = asyncio.get_running_loop()
        text = await loop.run_in_executor(None, extract_from_url, body.url)
        if not text.strip():
            raise HTTPException(status_code=422, detail="Could not extract text from URL")
        result = await loop.run_in_executor(None, summarize, text, body.max_length, body.min_length)
        result["url"] = body.url
        return result
    except HTTPException:
        raise
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
