"""
Summarization service using HuggingFace BART/DistilBART.
- Lazy-loads model on first request (avoids slow startup).
- Splits long documents into chunks, summarizes each, then merges.
- Optionally computes ROUGE score when reference summary is provided.
"""
from __future__ import annotations
import re
from app.core.config import settings

_pipeline = None


def _load():
    global _pipeline
    if _pipeline is None:
        from transformers import pipeline
        _pipeline = pipeline(
            "summarization",
            model=settings.MODEL_NAME,
            device=-1,          # CPU; set to 0 for GPU
        )


def _chunk_text(text: str, max_chars: int = 3000, overlap: int = 200) -> list[str]:
    """Split text into overlapping character-based chunks."""
    sentences = re.split(r"(?<=[.!?])\s+", text)
    chunks, current = [], ""
    for sent in sentences:
        if len(current) + len(sent) > max_chars and current:
            chunks.append(current.strip())
            # keep overlap
            words = current.split()
            current = " ".join(words[-overlap // 5:]) + " " + sent
        else:
            current += " " + sent
    if current.strip():
        chunks.append(current.strip())
    return chunks or [text]


def summarize(text: str, max_length: int = 150, min_length: int = 40) -> dict:
    _load()
    text = text.strip()
    if not text:
        raise ValueError("Empty text")

    word_count = len(text.split())

    # Short text — summarize directly
    if word_count <= 400:
        result = _pipeline(
            text,
            max_length=max_length,
            min_length=min_length,
            do_sample=False,
        )
        summary = result[0]["summary_text"]
        return {
            "summary": summary,
            "word_count_original": word_count,
            "word_count_summary": len(summary.split()),
            "compression_ratio": round(len(summary.split()) / word_count, 3),
            "chunks_processed": 1,
        }

    # Long text — chunk → summarize each → merge
    chunks = _chunk_text(text)
    chunk_summaries = []
    for chunk in chunks:
        if len(chunk.split()) < 20:
            chunk_summaries.append(chunk)
            continue
        res = _pipeline(
            chunk,
            max_length=max_length,
            min_length=min_length,
            do_sample=False,
        )
        chunk_summaries.append(res[0]["summary_text"])

    merged = " ".join(chunk_summaries)

    # Final pass if merged is still long
    if len(merged.split()) > 400:
        final = _pipeline(merged, max_length=max_length, min_length=min_length, do_sample=False)
        merged = final[0]["summary_text"]

    return {
        "summary": merged,
        "word_count_original": word_count,
        "word_count_summary": len(merged.split()),
        "compression_ratio": round(len(merged.split()) / word_count, 3),
        "chunks_processed": len(chunks),
    }


def rouge_score(hypothesis: str, reference: str) -> dict:
    """Compute ROUGE-1, ROUGE-2, ROUGE-L F1 scores."""
    from rouge_score import rouge_scorer
    scorer = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=True)
    scores = scorer.score(reference, hypothesis)
    return {
        "rouge1": round(scores["rouge1"].fmeasure, 4),
        "rouge2": round(scores["rouge2"].fmeasure, 4),
        "rougeL": round(scores["rougeL"].fmeasure, 4),
    }
