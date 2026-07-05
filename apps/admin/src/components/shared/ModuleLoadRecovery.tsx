import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Surfaces Vite module preload failures (e.g. stale HMR after file renames)
 * instead of leaving a blank screen with no UI feedback.
 */
export function ModuleLoadRecovery() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const onPreloadError = () => setFailed(true);
    window.addEventListener("vite:preloadError", onPreloadError);
    return () => window.removeEventListener("vite:preloadError", onPreloadError);
  }, []);

  if (!failed) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[200] border-b border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] dark:bg-red-950 dark:text-red-100">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <p>
          The app failed to load a module (often after a dev server update). Reload
          to continue.
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={() => window.location.reload()}
        >
          Reload page
        </Button>
      </div>
    </div>
  );
}
