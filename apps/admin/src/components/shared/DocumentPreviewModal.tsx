import { useEffect, useMemo, useState } from "react";
import { X, Loader2, FileWarning, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getDriverDocumentMediaKind,
  getDriverDocumentSignedUrl,
  type DriverDocumentMediaKind,
} from "@ride-hailing/core";

interface DocumentPreviewModalProps {
  label: string;
  storagePath: string | null;
  open: boolean;
  onClose: () => void;
}

export function DocumentPreviewModal({
  label,
  storagePath,
  open,
  onClose,
}: DocumentPreviewModalProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const mediaKind = useMemo<DriverDocumentMediaKind | null>(() => {
    if (!storagePath?.trim()) return null;
    return getDriverDocumentMediaKind(storagePath);
  }, [storagePath]);

  useEffect(() => {
    if (!open || !storagePath?.trim()) {
      setSignedUrl(null);
      setError(null);
      setPreviewError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPreviewError(null);

    getDriverDocumentSignedUrl(storagePath, 3600)
      .then((url) => {
        if (!cancelled) {
          setSignedUrl(url);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load document");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, storagePath]);

  if (!open) return null;

  const canEmbed = mediaKind === "image" || mediaKind === "pdf";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview: ${label}`}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-white shadow-xl dark:bg-gray-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b px-4 py-3 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {label}
          </h3>
          <div className="flex items-center gap-1">
            {signedUrl ? (
              <Button variant="ghost" size="sm" asChild className="h-8 gap-1.5 px-2">
                <a href={signedUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open
                </a>
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex min-h-[320px] flex-1 items-center justify-center overflow-auto p-4">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-gray-500">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="text-sm">Loading document…</span>
            </div>
          ) : error ? (
            <div className="flex max-w-md flex-col items-center gap-2 text-center text-red-500">
              <FileWarning className="h-8 w-8" />
              <span className="text-sm">{error}</span>
              <p className="text-xs text-muted-foreground">
                The file may be missing from storage or your account may not have access.
              </p>
            </div>
          ) : !storagePath?.trim() ? (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <FileWarning className="h-8 w-8" />
              <span className="text-sm">Not uploaded</span>
            </div>
          ) : signedUrl && mediaKind === "image" && !previewError ? (
            <img
              src={signedUrl}
              alt={label}
              className="max-h-[75vh] max-w-full rounded object-contain"
              onError={() =>
                setPreviewError("Could not render this image. Try opening it in a new tab.")
              }
            />
          ) : signedUrl && mediaKind === "pdf" && !previewError ? (
            <iframe
              title={label}
              src={signedUrl}
              className="h-[75vh] w-full rounded border border-gray-200 dark:border-gray-700"
              onError={() =>
                setPreviewError("Could not render this PDF. Try opening it in a new tab.")
              }
            />
          ) : signedUrl && canEmbed && previewError ? (
            <div className="flex max-w-md flex-col items-center gap-3 text-center text-gray-500">
              <FileWarning className="h-10 w-10" />
              <p className="text-sm">{previewError}</p>
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Open in new tab
              </a>
            </div>
          ) : signedUrl ? (
            <div className="flex max-w-md flex-col items-center gap-3 text-center text-gray-500">
              <FileWarning className="h-10 w-10" />
              <p className="text-sm">
                Inline preview is not available for this file type.
              </p>
              <a
                href={signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Open in new tab
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
