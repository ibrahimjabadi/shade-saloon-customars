import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { initAutoUpdate } from "./lib/autoUpdate";
import { installDigitNormalizer } from "./lib/digits";
import { initInstall } from "./lib/install";
import { initPlatform } from "./lib/platform";
import "./styles/app.css";
import "./styles/screens.css";
import "./styles/platform.css";

initPlatform();
installDigitNormalizer();
initInstall();
initAutoUpdate();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
