import axios from "axios";

const api = axios.create({ baseURL: process.env.REACT_APP_API_URL });

export const summarizeText = (text, maxLength, minLength, reference = "") =>
  api.post("/api/v1/summarize/text", { text, max_length: maxLength, min_length: minLength, reference });

export const summarizeFile = (file, maxLength, minLength) => {
  const form = new FormData();
  form.append("file", file);
  return api.post(`/api/v1/summarize/file?max_length=${maxLength}&min_length=${minLength}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const summarizeUrl = (url, maxLength, minLength) =>
  api.post("/api/v1/summarize/url", { url, max_length: maxLength, min_length: minLength });
