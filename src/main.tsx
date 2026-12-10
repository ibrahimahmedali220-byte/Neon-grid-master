import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Automatically recover once if Vite hits a stale hashed chunk after a fresh deploy
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  try {
    if (sessionStorage.getItem("ngm-preload-reloaded") !== "1") {
      sessionStorage.setItem("ngm-preload-reloaded", "1");
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Prevent stray background network/audio rejections from crashing the game session
window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  const msg = reason instanceof Error ? reason.message : String(reason || "");
  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("AbortError") ||
    msg.includes("NotAllowedError") ||
    msg.includes("placeholder.supabase.co")
  ) {
    event.preventDefault();
  }
});

createRoot(document.getElementById("root")!).render(<App />);

// Register PWA Service Worker for offline support and PWABuilder/TWA readiness
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        registration.update().catch(() => {});
      })
      .catch(() => {
        // Ignore registration errors in restricted preview frames or private contexts
      });
  });
}
