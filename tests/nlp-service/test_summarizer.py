import pytest
from unittest.mock import patch, MagicMock
from app.core.summarizer import _chunk_text, rouge_score


def test_chunk_short_text():
    text = "This is a short sentence."
    chunks = _chunk_text(text, max_chars=3000)
    assert len(chunks) == 1
    assert chunks[0] == text


def test_chunk_long_text():
    # Build a text longer than max_chars
    text = ("This is a sentence. " * 200).strip()
    chunks = _chunk_text(text, max_chars=500)
    assert len(chunks) > 1
    for chunk in chunks:
        assert len(chunk) > 0


def test_rouge_score():
    hyp = "The cat sat on the mat."
    ref = "The cat sat on the mat."
    scores = rouge_score(hyp, ref)
    assert scores["rouge1"] == 1.0
    assert scores["rougeL"] == 1.0


def test_rouge_partial():
    hyp = "The cat sat."
    ref = "The cat sat on the mat."
    scores = rouge_score(hyp, ref)
    assert 0 < scores["rouge1"] < 1.0


@patch("app.core.summarizer._pipeline")
@patch("app.core.summarizer._load")
def test_summarize_short(mock_load, mock_pipeline):
    mock_pipeline.return_value = [{"summary_text": "AI is transforming industries."}]
    import app.core.summarizer as svc
    svc._pipeline = mock_pipeline

    result = svc.summarize("Artificial intelligence is transforming many industries worldwide.")
    assert "summary" in result
    assert result["word_count_original"] > 0
