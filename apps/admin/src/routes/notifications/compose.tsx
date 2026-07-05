import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { getSupabaseClient, resolveUserIdsFromEmails } from "@ride-hailing/core";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/card";
import {
  BulkNotificationForm,
  type BulkFormState,
} from "@/components/notifications/BulkNotificationForm";

export const Route = createFileRoute("/notifications/compose")({
  component: ComposePage,
});

function ComposePage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendResult, setSendResult] = useState<string | null>(null);
  const [userCount, setUserCount] = useState<number | null>(null);

  const handleSubmit = async (state: BulkFormState) => {
    setIsSubmitting(true);
    setSendResult(null);
    setUserCount(null);

    try {
      let body: Record<string, unknown> = {
        title: state.title,
        message: state.message,
      };

      if (state.audience.mode === "all-drivers") {
        body.target_role = "driver";
      } else if (state.audience.mode === "all-riders") {
        body.target_role = "rider";
      } else {
        const { userIds, notFound } = await resolveUserIdsFromEmails(
          state.audience.userEmails
        );
        if (notFound.length > 0) {
          throw new Error(
            `No accounts found for: ${notFound.join(", ")}`
          );
        }
        if (userIds.length === 0) {
          throw new Error("Enter at least one valid email address.");
        }
        body.user_ids = userIds;
      }

      const { data, error } = await getSupabaseClient().functions.invoke<{
        sent: number;
        target_users?: number;
      }>("send-push", { body });

      if (error) {
        const ctx = (error as { context?: Response }).context;
        if (ctx) {
          const errBody = await ctx.json();
          throw new Error(
            (errBody as { error?: string }).error ?? "Send failed"
          );
        }
        throw new Error(error.message || "Send failed");
      }

      if (!data) throw new Error("No response from server");

      setSendResult(
        `Notification sent to ${data.sent} device${data.sent !== 1 ? "s" : ""}`
      );
      if (data.target_users != null) {
        setUserCount(data.target_users);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to send notification";
      setSendResult(`Error: ${message}`);
      setUserCount(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Compose Notification"
        description="Send push notifications to drivers or riders"
      />

      <Card className="p-6 max-w-2xl mx-auto">
        <BulkNotificationForm
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
          sendResult={sendResult}
          userCount={userCount}
          onCancel={() => navigate({ to: "/notifications" })}
        />
      </Card>
    </>
  );
}
