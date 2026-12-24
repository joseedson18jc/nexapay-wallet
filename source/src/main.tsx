import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { startAudit } from "@/lib/audit";
import { app, initHash, replaceState, subscribe } from "@/lib/store";
import type { State } from "@/lib/data";

type Hot = { snapshot?: (f: () => unknown) => void; ready?: (f: (d: unknown) => void) => void; data?: unknown };
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

function start(data?: unknown) {
  const d = data as { S?: State } | undefined;
  if (d && d.S && d.S.v === 5) replaceState(d.S);
  initHash();
  startAudit(subscribe);
  try { hot?.snapshot?.(() => ({ S: app.S })); } catch { /* not hosted */ }
  createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
}
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
