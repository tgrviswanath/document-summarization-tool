import React, { useState } from "react";
import {
  Box, TextField, Button, CircularProgress, Alert, Typography,
  Slider, Accordion, AccordionSummary, AccordionDetails,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { summarizeUrl } from "../services/summarizeApi";
import SummaryResult from "../components/SummaryResult";

const SAMPLE_URL = "https://en.wikipedia.org/wiki/Natural_language_processing";

export default function UrlSummarizePage() {
  const [url, setUrl] = useState("");
  const [maxLength, setMaxLength] = useState(150);
  const [minLength, setMinLength] = useState(40);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSummarize = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await summarizeUrl(url, maxLength, minLength);
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || "URL summarization failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Summarize a Web Page</Typography>

      <Button size="small" variant="text" onClick={() => setUrl(SAMPLE_URL)} sx={{ mb: 1 }}>
        Use sample URL
      </Button>

      <TextField
        fullWidth
        label="Enter URL (article, Wikipedia page, blog post...)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        sx={{ mb: 2 }}
        placeholder="https://..."
      />

      <Accordion sx={{ mb: 2 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="body2">Advanced Options</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="body2" gutterBottom>Max summary length: {maxLength} words</Typography>
          <Slider value={maxLength} min={50} max={300} step={10}
            onChange={(_, v) => setMaxLength(v)} sx={{ mb: 2 }} />
          <Typography variant="body2" gutterBottom>Min summary length: {minLength} words</Typography>
          <Slider value={minLength} min={10} max={100} step={5}
            onChange={(_, v) => setMinLength(v)} />
        </AccordionDetails>
      </Accordion>

      <Button variant="contained" fullWidth size="large"
        disabled={!url.trim() || loading} onClick={handleSummarize}
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {loading ? "Fetching & Summarizing..." : "Summarize URL"}
      </Button>

      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      <SummaryResult result={result} />
    </Box>
  );
}
