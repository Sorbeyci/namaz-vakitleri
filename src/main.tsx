import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import { IS_NATIVE } from "./lib/platform";
import "./index.css";

// Service worker yalnızca web/PWA içindir; yerel uygulamada gereksiz
if (!IS_NATIVE) registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
