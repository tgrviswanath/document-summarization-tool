import httpx
from app.core.config import settings

NLP_URL = settings.NLP_SERVICE_URL


async def summarize_text(text: str, max_length: int, min_length: int, reference: str = "") -> dict:
    async with httpx.AsyncClient() as client:
        r = await client.post(
            f"{NLP_URL}/api/v1/nlp/summarize/text",
            json={"text": text, "max_length": max_length, "min_length": min_length, "reference": reference},
            timeout=120.0,
        )
        r.raise_for_status()
        return r.json()


async def summarize_file(file_bytes: bytes, filename: str, max_length: int, min_length: int) -> dict:
    async with httpx.AsyncClient() as client:
        r = await client.post(
            f"{NLP_URL}/api/v1/nlp/summarize/file",
            files={"file": (filename, file_bytes, _mime(filename))},
            params={"max_length": max_length, "min_length": min_length},
            timeout=180.0,
        )
        r.raise_for_status()
        return r.json()


async def summarize_url(url: str, max_length: int, min_length: int) -> dict:
    async with httpx.AsyncClient() as client:
        r = await client.post(
            f"{NLP_URL}/api/v1/nlp/summarize/url",
            json={"url": url, "max_length": max_length, "min_length": min_length},
            timeout=120.0,
        )
        r.raise_for_status()
        return r.json()


def _mime(filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower()
    return {
        "pdf": "application/pdf",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }.get(ext, "text/plain")
