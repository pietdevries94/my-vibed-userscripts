import { startWindows98Mode } from "./windows-98-mode.ts";
import style from "./style.css";
import win98Tokens from "../../shared/styles/win98/tokens.css";

GM_addStyle(win98Tokens);
GM_addStyle(style);
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    startWindows98Mode(document, location);
  });
} else {
  startWindows98Mode(document, location);
}
