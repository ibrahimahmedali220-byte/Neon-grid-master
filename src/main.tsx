import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Attempt to lock portrait orientation on mobile PWA / TWA / fullscreen
function lockPortraitOrientation(): void {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    orientation?.lock?.("portrait")?.catch(() => {});
  } catch {
    // Ignore browsers that restrict orientation lock outside fullscreen/TWA
  }
}

lockPortraitOrientation();

// Re-attempt portrait lock on first user interaction and fullscreen / orientation changes
const handleFirstInteractionForOrientation = () => {
  lockPortraitOrientation();
  window.removeEventListener("pointerdown", handleFirstInteractionForOrientation);
  window.removeEventListener("touchstart", handleFirstInteractionForOrientation);
  window.removeEventListener("click", handleFirstInteractionForOrientation);
};

window.addEventListener("pointerdown", handleFirstInteractionForOrientation, { passive: true });
window.addEventListener("touchstart", handleFirstInteractionForOrientation, { passive: true });
window.addEventListener("click", handleFirstInteractionForOrientation, { passive: true });
document.addEventListener("fullscreenchange", lockPortraitOrientation);
window.addEventListener("orientationchange", lockPortraitOrientation);

// Prevent accidental text selection (suppresses Chrome "Touch to Search") & image drag outside inputs
document.addEventListener("selectstart", (event) => {
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
    return;
  }
  event.preventDefault();
});

document.addEventListener("dragstart", (event) => {
  const target = event.target as HTMLElement | null;
  if (target && (target.tagName === "IMG" || target.tagName === "SVG")) {
    event.preventDefault();
  }
});

// Automatically recover once if Vite hits a stale hashed chunk after a fresh deploy (only when online)
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return;
  }
  try {
    if (sessionStorage.getItem("ngm-preload-reloaded") !== "1") {
      sessionStorage.setItem("ngm-preload-reloaded", "1");
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Prevent stray background network/audio/realtime rejections from crashing the game session
window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  const msg = reason instanceof Error ? reason.message : String(reason || "");
  if (
    msg.includes("Failed to fetch") ||
    msg.includes("NetworkError") ||
    msg.includes("AbortError") ||
    msg.includes("NotAllowedError") ||
    msg.includes("Load failed") ||
    msg.includes("WebSocket") ||
    msg.includes("placeholder.supabase.co")
  ) {
    event.preventDefault();
  }
});

createRoot(document.getElementById("root")!).render(<App />);

// Register PWA Service Worker for web/PWA/TWA (native Capacitor serves bundled dist/ assets directly)
const isCapacitorNative = Boolean(
  (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
);

if ("serviceWorker" in navigator && !isCapacitorNative) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        if (navigator.onLine) {
          registration.update().catch(() => {});
        }
      })
      .catch(() => {
        // Ignore registration errors in restricted preview frames or private contexts
      });
  });
}
