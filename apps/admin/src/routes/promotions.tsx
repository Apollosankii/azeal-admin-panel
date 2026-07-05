import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  AdminFormDialog,
  fieldClassName,
  FormField,
} from "@/components/shared/AdminFormDialog";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import {
  useAdminPromotions,
  useCreatePromotion,
  useUpdatePromotion,
} from "@/hooks";
import { parseEmailList, resolveUserIdsFromEmails } from "@ride-hailing/core";
import type { AdminPromotionListItem } from "@/lib/api";
import type { PromotionKind } from "@/lib/api/mutations";

export const Route = createFileRoute("/promotions")({
  component: PromotionsPage,
});

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function parseTargetEmails(raw: string): string[] {
  return parseEmailList(raw);
}

async function resolvePromoTargetUserIds(
  raw: string,
  audienceType: "all" | "rider" | "driver"
): Promise<string[] | undefined> {
  const emails = parseTargetEmails(raw);
  if (emails.length === 0) return undefined;

  const requiredRole = audienceType === "all" ? undefined : audienceType;
  const { userIds, notFound } = await resolveUserIdsFromEmails(emails, {
    requiredRole,
  });

  if (notFound.length > 0) {
    throw new Error(`No accounts found for: ${notFound.join(", ")}`);
  }

  return userIds;
}

function PromotionsPage() {
  const toast = useToast();
  const promotionsQuery = useAdminPromotions();
  const createPromotion = useCreatePromotion();
  const updatePromotion = useUpdatePromotion();

  const promotions = promotionsQuery.data ?? [];

  const [createOpen, setCreateOpen] = useState(false);
  const [createKind, setCreateKind] = useState<PromotionKind>("surge");
  const [createName, setCreateName] = useState("");
  const [createMultiplier, setCreateMultiplier] = useState("1.5");
  const [createTripGoal, setCreateTripGoal] = useState("10");
  const [createBonusKes, setCreateBonusKes] = useState("5000");
  const [createCode, setCreateCode] = useState("");
  const [createDiscountPct, setCreateDiscountPct] = useState("20");
  const [createAudienceType, setCreateAudienceType] = useState<"all" | "rider" | "driver">("all");
  const [createTargetEmailsRaw, setCreateTargetEmailsRaw] = useState("");
  const [createEndsAt, setCreateEndsAt] = useState("");

  const [editTarget, setEditTarget] = useState<AdminPromotionListItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editMultiplier, setEditMultiplier] = useState("1.5");
  const [editTripGoal, setEditTripGoal] = useState("10");
  const [editBonusKes, setEditBonusKes] = useState("5000");
  const [editDiscountPct, setEditDiscountPct] = useState("20");
  const [editAudienceType, setEditAudienceType] = useState<"all" | "rider" | "driver">("all");
  const [editTargetEmailsRaw, setEditTargetEmailsRaw] = useState("");
  const [editEndsAt, setEditEndsAt] = useState("");
  const [editActive, setEditActive] = useState(true);

  const openEdit = (promo: AdminPromotionListItem) => {
    setEditTarget(promo);
    setEditName(promo.name);
    setEditMultiplier(String(promo.multiplierValue ?? 1.5));
    setEditTripGoal(String(promo.tripGoal ?? 10));
    setEditBonusKes(String((promo.bonusKes ?? 0) / 100));
    setEditDiscountPct(String(promo.discountPct ?? 20));
    setEditAudienceType(promo.audienceType ?? "all");
    setEditTargetEmailsRaw("");
    setEditEndsAt(toDatetimeLocal(promo.endsAt));
    setEditActive(promo.isActive);
  };

  const handleCreate = async () => {
    if (!createName.trim()) {
      toast.error("Name is required.");
      return;
    }
    const endsAt = createEndsAt ? new Date(createEndsAt).toISOString() : undefined;
    let targetUserIds: string[] | undefined;
    try {
      targetUserIds = await resolvePromoTargetUserIds(
        createTargetEmailsRaw,
        createAudienceType
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid target emails.");
      return;
    }
    const onSuccess = () => {
      setCreateOpen(false);
      setCreateName("");
      setCreateCode("");
      toast.success("Promotion created.");
    };
    const onError = (err: Error) => toast.error(err.message);

    if (createKind === "surge") {
      createPromotion.mutate(
        {
          kind: "surge",
          name: createName,
          multiplier: Number(createMultiplier) || 1,
          active_until: endsAt ?? null,
        },
        { onSuccess, onError }
      );
    } else if (createKind === "quest") {
      createPromotion.mutate(
        {
          kind: "quest",
          title: createName,
          trip_goal: Number(createTripGoal) || 1,
          bonus_kes: Math.round(Number(createBonusKes) * 100) || 0,
          ends_at: endsAt ?? new Date(Date.now() + 7 * 86400000).toISOString(),
        },
        { onSuccess, onError }
      );
    } else {
      if (!createCode.trim()) {
        toast.error("Coupon code is required.");
        return;
      }
      createPromotion.mutate(
        {
          kind: "coupon",
          code: createCode,
          name: createName,
          audience_type: createAudienceType,
          target_user_ids: targetUserIds,
          discount_pct: Number(createDiscountPct) || 0,
          ends_at: endsAt ?? null,
        },
        { onSuccess, onError }
      );
    }
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    const endsAt = editEndsAt ? new Date(editEndsAt).toISOString() : null;
    let targetUserIds: string[] | undefined;
    try {
      targetUserIds = await resolvePromoTargetUserIds(
        editTargetEmailsRaw,
        editAudienceType
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid target emails.");
      return;
    }

    if (editTarget.kind === "surge") {
      updatePromotion.mutate({
        kind: "surge",
        id: editTarget.id,
        patch: {
          name: editName,
          multiplier: Number(editMultiplier) || 1,
          active_until: endsAt,
          is_active: editActive,
        },
      }, updateHandlers);
    } else if (editTarget.kind === "quest") {
      updatePromotion.mutate({
        kind: "quest",
        id: editTarget.id,
        patch: {
          title: editName,
          trip_goal: Number(editTripGoal) || 1,
          bonus_kes: Math.round(Number(editBonusKes) * 100) || 0,
          ends_at: endsAt ?? undefined,
          is_active: editActive,
        },
      }, updateHandlers);
    } else {
      updatePromotion.mutate({
        kind: "coupon",
        id: editTarget.id,
        patch: {
          name: editName,
          audience_type: editAudienceType,
          target_user_ids: targetUserIds,
          discount_pct: Number(editDiscountPct) || 0,
          ends_at: endsAt,
          is_active: editActive,
        },
      }, updateHandlers);
    }
  };

  const updateHandlers = {
    onSuccess: () => {
      setEditTarget(null);
      toast.success("Promotion updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Promotions"
        description="Surge zones, coupons, and driver quests"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            Create promotion
          </Button>
        }
      />

      <AdminFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create promotion"
        submitLabel="Create"
        loading={createPromotion.isPending}
        onSubmit={handleCreate}
      >
        <FormField label="Type">
          <select
            className={fieldClassName}
            value={createKind}
            onChange={(e) => setCreateKind(e.target.value as PromotionKind)}
          >
            <option value="surge">Surge zone</option>
            <option value="quest">Driver quest</option>
            <option value="coupon">Coupon</option>
          </select>
        </FormField>
        <FormField label={createKind === "quest" ? "Quest title" : "Name"}>
          <input
            className={fieldClassName}
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
          />
        </FormField>
        {createKind === "surge" ? (
          <FormField label="Multiplier">
            <input
              className={fieldClassName}
              type="number"
              step="0.1"
              min="1"
              value={createMultiplier}
              onChange={(e) => setCreateMultiplier(e.target.value)}
            />
          </FormField>
        ) : null}
        {createKind === "quest" ? (
          <>
            <FormField label="Trip goal">
              <input
                className={fieldClassName}
                type="number"
                min="1"
                value={createTripGoal}
                onChange={(e) => setCreateTripGoal(e.target.value)}
              />
            </FormField>
            <FormField label="Bonus (KES)">
              <input
                className={fieldClassName}
                type="number"
                min="0"
                value={createBonusKes}
                onChange={(e) => setCreateBonusKes(e.target.value)}
              />
            </FormField>
          </>
        ) : null}
        {createKind === "coupon" ? (
          <>
            <FormField label="Code">
              <input
                className={fieldClassName}
                value={createCode}
                onChange={(e) => setCreateCode(e.target.value.toUpperCase())}
              />
            </FormField>
            <FormField label="Discount %">
              <input
                className={fieldClassName}
                type="number"
                min="0"
                max="100"
                value={createDiscountPct}
                onChange={(e) => setCreateDiscountPct(e.target.value)}
              />
            </FormField>
            <FormField label="Audience">
              <select
                className={fieldClassName}
                value={createAudienceType}
                onChange={(e) =>
                  setCreateAudienceType(e.target.value as "all" | "rider" | "driver")
                }
              >
                <option value="all">All users</option>
                <option value="rider">Riders only</option>
                <option value="driver">Drivers only</option>
              </select>
            </FormField>
            <FormField label="Target emails (optional, comma/newline separated)">
              <textarea
                className={fieldClassName}
                value={createTargetEmailsRaw}
                onChange={(e) => setCreateTargetEmailsRaw(e.target.value)}
                rows={3}
                placeholder="rider@example.com, driver@example.com"
              />
            </FormField>
          </>
        ) : null}
        <FormField label="Ends (optional)">
          <input
            className={fieldClassName}
            type="datetime-local"
            value={createEndsAt}
            onChange={(e) => setCreateEndsAt(e.target.value)}
          />
        </FormField>
      </AdminFormDialog>

      <AdminFormDialog
        open={editTarget !== null}
        onOpenChange={(open) => !open && setEditTarget(null)}
        title="Edit promotion"
        loading={updatePromotion.isPending}
        onSubmit={handleUpdate}
      >
        {editTarget ? (
          <>
            <p className="text-sm text-muted-foreground">{editTarget.type}</p>
            <FormField label={editTarget.kind === "quest" ? "Quest title" : "Name"}>
              <input
                className={fieldClassName}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </FormField>
            {editTarget.kind === "surge" ? (
              <FormField label="Multiplier">
                <input
                  className={fieldClassName}
                  type="number"
                  step="0.1"
                  min="1"
                  value={editMultiplier}
                  onChange={(e) => setEditMultiplier(e.target.value)}
                />
              </FormField>
            ) : null}
            {editTarget.kind === "quest" ? (
              <>
                <FormField label="Trip goal">
                  <input
                    className={fieldClassName}
                    type="number"
                    min="1"
                    value={editTripGoal}
                    onChange={(e) => setEditTripGoal(e.target.value)}
                  />
                </FormField>
                <FormField label="Bonus (KES)">
                  <input
                    className={fieldClassName}
                    type="number"
                    min="0"
                    value={editBonusKes}
                    onChange={(e) => setEditBonusKes(e.target.value)}
                  />
                </FormField>
              </>
            ) : null}
            {editTarget.kind === "coupon" ? (
              <>
                <FormField label="Discount %">
                  <input
                    className={fieldClassName}
                    type="number"
                    min="0"
                    max="100"
                    value={editDiscountPct}
                    onChange={(e) => setEditDiscountPct(e.target.value)}
                  />
                </FormField>
                <FormField label="Audience">
                  <select
                    className={fieldClassName}
                    value={editAudienceType}
                    onChange={(e) =>
                      setEditAudienceType(e.target.value as "all" | "rider" | "driver")
                    }
                  >
                    <option value="all">All users</option>
                    <option value="rider">Riders only</option>
                    <option value="driver">Drivers only</option>
                  </select>
                </FormField>
                <FormField label="Target emails (optional, comma/newline separated)">
                  <textarea
                    className={fieldClassName}
                    value={editTargetEmailsRaw}
                    onChange={(e) => setEditTargetEmailsRaw(e.target.value)}
                    rows={3}
                    placeholder="rider@example.com, driver@example.com"
                  />
                </FormField>
              </>
            ) : null}
            <FormField label="Ends">
              <input
                className={fieldClassName}
                type="datetime-local"
                value={editEndsAt}
                onChange={(e) => setEditEndsAt(e.target.value)}
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editActive}
                onChange={(e) => setEditActive(e.target.checked)}
              />
              Active
            </label>
          </>
        ) : null}
      </AdminFormDialog>

      <QueryState
        isLoading={promotionsQuery.isLoading}
        isError={promotionsQuery.isError}
        error={promotionsQuery.error}
        onRetry={() => promotionsQuery.refetch()}
        isEmpty={promotions.length === 0}
        emptyMessage="No promotions configured."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {promotions.map((p) => (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex justify-between items-start gap-2">
                  <CardTitle className="text-base">{p.name}</CardTitle>
                  <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground font-medium">Type</span>
                  <span>{p.type}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground font-medium">Value</span>
                  <span>{p.multiplier}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground font-medium">Ends</span>
                  <span>{p.ends}</span>
                </div>
                {p.kind === "coupon" ? (
                  <>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground font-medium">Audience</span>
                      <span className="capitalize">{p.audienceType}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-muted-foreground font-medium">Targets</span>
                      <span>{p.assignmentCount}</span>
                    </div>
                  </>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2 w-full"
                  onClick={() => openEdit(p)}
                >
                  Edit
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </QueryState>
    </>
  );
}
