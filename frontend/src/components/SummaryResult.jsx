import React from "react";
import { Box, Paper, Typography, Chip, Divider, LinearProgress } from "@mui/material";
import CompressIcon from "@mui/icons-material/Compress";

export default function SummaryResult({ result }) {
  if (!result) return null;
  const compressionPct = Math.round(result.compression_ratio * 100);

  return (
    <Paper elevation={2} sx={{ mt: 3, p: 3 }}>
      {/* Stats row */}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
        <Chip label={`Original: ${result.word_count_original} words`} variant="outlined" size="small" />
        <Chip label={`Summary: ${result.word_count_summary} words`} color="primary" size="small" />
        <Chip
          icon={<CompressIcon />}
          label={`${compressionPct}% of original`}
          color={compressionPct < 30 ? "success" : "warning"}
          size="small"
        />
        {result.chunks_processed > 1 && (
          <Chip label={`${result.chunks_processed} chunks processed`} variant="outlined" size="small" />
        )}
        {result.filename && (
          <Chip label={result.filename} variant="outlined" size="small" />
        )}
      </Box>

      {/* Compression bar */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="caption" color="text.secondary">
          Compression ratio
        </Typography>
        <LinearProgress
          variant="determinate"
          value={compressionPct}
          color={compressionPct < 30 ? "success" : "warning"}
          sx={{ height: 8, borderRadius: 4, mt: 0.5 }}
        />
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* Summary text */}
      <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
        Summary
      </Typography>
      <Typography variant="body1" sx={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
        {result.summary}
      </Typography>

      {/* ROUGE scores */}
      {result.rouge && (
        <>
          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" gutterBottom>ROUGE Scores (vs reference)</Typography>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            {Object.entries(result.rouge).map(([k, v]) => (
              <Chip key={k} label={`${k.toUpperCase()}: ${(v * 100).toFixed(1)}%`}
                color="info" variant="outlined" size="small" />
            ))}
          </Box>
        </>
      )}
    </Paper>
  );
}
