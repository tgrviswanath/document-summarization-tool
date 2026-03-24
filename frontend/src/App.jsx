import React, { useState } from "react";
import { Container, Box, Tabs, Tab } from "@mui/material";
import Header from "./components/Header";
import TextSummarizePage from "./pages/TextSummarizePage";
import FileSummarizePage from "./pages/FileSummarizePage";
import UrlSummarizePage from "./pages/UrlSummarizePage";

export default function App() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <Header />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
          <Tab label="Text" />
          <Tab label="File Upload" />
          <Tab label="URL" />
        </Tabs>
        <Box>
          {tab === 0 && <TextSummarizePage />}
          {tab === 1 && <FileSummarizePage />}
          {tab === 2 && <UrlSummarizePage />}
        </Box>
      </Container>
    </>
  );
}
