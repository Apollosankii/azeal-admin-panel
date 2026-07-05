import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface PromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  label?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onSubmit: (value: string) => void;
}

export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  label = "Reason",
  placeholder = "Enter a reason…",
  confirmLabel = "Submit",
  cancelLabel = "Cancel",
  loading = false,
  onSubmit,
}: PromptDialogProps) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (open) setValue("");
  }, [open]);

  if (!open) return null;

  const handleSubmit = () => {
    onSubmit(value.trim());
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="presentation"
      onClick={() => !loading && onOpenChange(false)}
    >
      <div className="absolute inset-0 bg-black/50" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="prompt-dialog-title"
        className={cn(
          "relative z-[91] w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl",
          "dark:bg-background"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="prompt-dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <p className="mt-2 text-sm text-[#475569] dark:text-muted-foreground">
          {description}
        </p>
        <div className="mt-4 space-y-2">
          <label
            htmlFor="prompt-dialog-input"
            className="text-sm font-medium"
          >
            {label}
          </label>
          <Textarea
            id="prompt-dialog-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            disabled={loading}
          />
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button type="button" disabled={loading} onClick={handleSubmit}>
            {loading ? "Working…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
