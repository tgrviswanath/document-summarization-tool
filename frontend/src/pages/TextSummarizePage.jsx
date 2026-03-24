import React, { useState } from "react";
import {
  Box, TextField, Button, CircularProgress, Alert,
  Typography, Slider, Accordion, AccordionSummary, AccordionDetails,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { summarizeText } from "../services/summarizeApi";
import SummaryResult from "../components/SummaryResult";

const SAMPLE = `Artificial intelligence (AI) is transforming industries across the globe. From healthcare to finance, 
AI-powered systems are automating complex tasks, improving decision-making, and creating new opportunities. 
In healthcare, AI algorithms can analyze medical images with accuracy comparable to experienced radiologists, 
enabling earlier detection of diseases like cancer. In finance, machine learning models detect fraudulent 
transactions in real time, saving billions of dollars annually. The transportation sector is being revolutionized 
by autonomous vehicles that use AI to navigate roads safely. Natural language processing, a branch of AI, 
powers virtual assistants, translation services, and sentiment analysis tools used by businesses worldwide. 
Despite these advances, AI also raises important ethical questions about privacy, bias, and job displacement. 
Researchers and policymakers are working together to establish frameworks that ensure AI is developed and 
deployed responsibly. The future of AI holds immense promise, but realizing that promise requires careful 
attention to both its technical capabilities and its societal implications.`;

export default function TextSummarizePage() {
  const [text, setText] = useState("");
  const [reference, setReference] = useState("");
  const [maxLength, setMaxLength] = useState(150);
  const [minLength, setMinLength] = useState(40);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSummarize = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await summarizeText(text, maxLength, minLength, reference);
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || "Summarization failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Summarize Text</Typography>

      <Button size="small" variant="text" onClick={() => setText(SAMPLE)} sx={{ mb: 1 }}>
        Load sample text
      </Button>

      <TextField
        fullWidth multiline rows={8}
        label="Paste your text here"
        value={text}
        onChange={(e) => setText(e.target.value)}
        sx={{ mb: 2 }}
        helperText={`${text.split(/\s+/).filter(Boolean).length} words`}
      />

      {/* Advanced options */}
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
            onChange={(_, v) => setMinLength(v)} sx={{ mb: 2 }} />
          <TextField
            fullWidth multiline rows={2}
            label="Reference summary (optional — enables ROUGE scoring)"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </AccordionDetails>
      </Accordion>

      <Button variant="contained" fullWidth size="large"
        disabled={!text.trim() || loading} onClick={handleSummarize}
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {loading ? "Summarizing..." : "Summarize"}
      </Button>

      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      <SummaryResult result={result} />
    </Box>
  );
}
