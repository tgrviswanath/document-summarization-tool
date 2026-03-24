import pytest
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

MOCK_RESULT = {
    "summary": "AI is transforming industries.",
    "word_count_original": 100,
    "word_count_summary": 6,
    "compression_ratio": 0.06,
    "chunks_processed": 1,
}


@patch("app.core.service.summarize_text", new_callable=AsyncMock)
def test_summarize_text_endpoint(mock_fn):
    mock_fn.return_value = MOCK_RESULT
    response = client.post("/api/v1/summarize/text", json={"text": "Artificial intelligence is transforming industries."})
    assert response.status_code == 200
    assert "summary" in response.json()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
