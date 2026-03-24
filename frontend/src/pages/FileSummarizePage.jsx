import React, { useState, useCallback } from "react";
import {
  Box, Button, CircularProgress, Alert, Typography,
  Paper, Slider, Accordion, AccordionSummary, AccordionDetails,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { summarizeFile } from "../services/summarizeApi";
import SummaryResult from "../components/SummaryResult";

export default function FileSummarizePage() {
  const [file, setFile] = useState(null);
  const [maxLength, setMaxLength] = useState(150);
  const [minLength, setMinLength] = useState(40);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) { setFile(f); setResult(null); }
  }, []);

  const handleSummarize = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await summarizeFile(file, maxLength, minLength);
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || "File summarization failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Summarize a Document</Typography>

      <Paper
        variant="outlined"
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        sx={{
          p: 4, mb: 2, textAlign: "center", cursor: "pointer",
          borderStyle: "dashed", borderWidth: 2,
          borderColor: dragging ? "primary.main" : "grey.400",
          bgcolor: dragging ? "primary.50" : "grey.50",
        }}
        onClick={() => document.getElementById("doc-file").click()}
      >
        <UploadFileIcon sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
        <Typography variant="h6">
          {file ? file.name : "Drop your document here or click to upload"}
        </Typography>
        <Typography variant="body2" color="text.secondary">Supports PDF, DOCX, TXT</Typography>
        <input id="doc-file" type="file" accept=".pdf,.docx,.txt" hidden
          onChange={(e) => { setFile(e.target.files[0]); setResult(null); }} />
      </Paper>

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
        disabled={!file || loading} onClick={handleSummarize}
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
      >
        {loading ? "Summarizing..." : "Summarize Document"}
      </Button>

      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      <SummaryResult result={result} />
    </Box>
  );
}
