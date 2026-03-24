from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from pydantic import BaseModel
from app.core.service import summarize_text, summarize_file, summarize_url
import httpx

router = APIRouter(prefix="/api/v1", tags=["summarization"])


class TextInput(BaseModel):
    text: str
    max_length: int = 150
    min_length: int = 40
    reference: str = ""


class UrlInput(BaseModel):
    url: str
    max_length: int = 150
    min_length: int = 40


def _handle(e: Exception):
    if isinstance(e, httpx.ConnectError):
        raise HTTPException(status_code=503, detail="NLP service unavailable")
    if isinstance(e, httpx.HTTPStatusError):
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
    raise HTTPException(status_code=500, detail=str(e))


@router.post("/summarize/text")
async def summarize_text_endpoint(body: TextInput):
    try:
        return await summarize_text(body.text, body.max_length, body.min_length, body.reference)
    except Exception as e:
        _handle(e)


@router.post("/summarize/file")
async def summarize_file_endpoint(
    file: UploadFile = File(...),
    max_length: int = Query(150),
    min_length: int = Query(40),
):
    try:
        content = await file.read()
        return await summarize_file(content, file.filename, max_length, min_length)
    except Exception as e:
        _handle(e)


@router.post("/summarize/url")
async def summarize_url_endpoint(body: UrlInput):
    try:
        return await summarize_url(body.url, body.max_length, body.min_length)
    except Exception as e:
        _handle(e)
