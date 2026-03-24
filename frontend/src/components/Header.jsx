import { AppBar, Toolbar, Typography } from "@mui/material";
import SummarizeIcon from "@mui/icons-material/Summarize";

export default function Header() {
  return (
    <AppBar position="static" color="primary">
      <Toolbar sx={{ gap: 1 }}>
        <SummarizeIcon />
        <Typography variant="h6" fontWeight="bold">
          Document Summarization Tool
        </Typography>
      </Toolbar>
    </AppBar>
  );
}
