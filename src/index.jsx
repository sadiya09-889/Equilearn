import React from "react";
import { createRoot } from "react-dom/client";
import App from "./components/ui/utils/App";
import "./components/ui/pages/live-recording-dashboard/services/styles/tailwind.css";
import "./components/ui/pages/live-recording-dashboard/services/styles/index.css";

const container = document.getElementById("root");
const root = createRoot(container);

root.render(<App />);
