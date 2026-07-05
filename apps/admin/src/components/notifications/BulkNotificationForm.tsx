import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export type BulkAudience =
  | { mode: "all-drivers" }
  | { mode: "all-riders" }
  | { mode: "specific"; userEmails: string[] };

export interface BulkFormState {
  title: string;
  message: string;
  audience: BulkAudience;
}

interface BulkNotificationFormProps {
  onSubmit: (state: BulkFormState) => Promise<void>;
  isSubmitting: boolean;
  sendResult: string | null;
  userCount: number | null;
  onCancel?: () => void;
}

export function BulkNotificationForm({
  onSubmit,
  isSubmitting,
  sendResult,
  userCount,
  onCancel,
}: BulkNotificationFormProps) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audienceMode, setAudienceMode] = useState<
    "all-drivers" | "all-riders" | "specific"
  >("all-drivers");
  const [specificEmails, setSpecificEmails] = useState("");

  const handleSubmit = async () => {
    if (!message.trim()) return;

    let audience: BulkAudience;
    if (audienceMode === "specific") {
      const emails = specificEmails
        .split(/[\n,]+/)
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length > 0 && s.includes("@"));
      audience = { mode: "specific", userEmails: [...new Set(emails)] };
    } else {
      audience = { mode: audienceMode };
    }

    await onSubmit({ title: title.trim() || "AZeal", message: message.trim(), audience });
  };

  const canSend =
    message.trim().length > 0 &&
    !isSubmitting &&
    (audienceMode !== "specific" || specificEmails.trim().length > 0);

  return (
    <div className="space-y-6 max-w-xl">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          placeholder="AZeal"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Message *</Label>
        <Textarea
          id="message"
          placeholder="Notification message..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={4}
          required
        />
        <p className="text-xs text-muted-foreground">{message.length}/500</p>
      </div>

      <div className="space-y-2">
        <Label>Target audience</Label>
        <RadioGroup
          value={audienceMode}
          onValueChange={(v) =>
            setAudienceMode(v as "all-drivers" | "all-riders" | "specific")
          }
        >
          <div className="flex items-center gap-2">
            <RadioGroupItem value="all-drivers" id="all-drivers" />
            <Label htmlFor="all-drivers">All Drivers</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="all-riders" id="all-riders" />
            <Label htmlFor="all-riders">All Riders</Label>
          </div>
          <div className="flex items-center gap-2">
            <RadioGroupItem value="specific" id="specific" />
            <Label htmlFor="specific">Specific users (by email)</Label>
          </div>
        </RadioGroup>

        {audienceMode === "specific" && (
          <Textarea
            placeholder="Enter email addresses (comma or newline separated)"
            value={specificEmails}
            onChange={(e) => setSpecificEmails(e.target.value)}
            rows={3}
            className="mt-2"
          />
        )}
      </div>

      {userCount != null && (
        <p className="text-sm text-muted-foreground">
          Targeting ~{userCount} user{userCount !== 1 ? "s" : ""}
        </p>
      )}

      {sendResult && (
        <p className="text-sm text-green-600 dark:text-green-400">{sendResult}</p>
      )}

      <div className="flex gap-3">
        <Button onClick={handleSubmit} disabled={!canSend || isSubmitting}>
          {isSubmitting ? "Sending…" : "Send notification"}
        </Button>
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
