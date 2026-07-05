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
import { Card } from "@/components/ui/card";
import { Badge, statusBadgeVariant } from "@/components/ui/badge";
import { useAdminVehicles, useUpdateVehicle } from "@/hooks";
import type { AdminVehicleListItem } from "@/lib/api";

export const Route = createFileRoute("/vehicles")({
  component: VehiclesPage,
});

const VEHICLE_TYPES = ["sedan", "suv", "van"] as const;

function VehiclesPage() {
  const toast = useToast();
  const vehiclesQuery = useAdminVehicles();
  const updateVehicle = useUpdateVehicle();
  const liveVehicles: AdminVehicleListItem[] = vehiclesQuery.data ?? [];

  const [editTarget, setEditTarget] = useState<AdminVehicleListItem | null>(null);
  const [editPlate, setEditPlate] = useState("");
  const [editType, setEditType] =
    useState<(typeof VEHICLE_TYPES)[number]>("sedan");

  const openEdit = (vehicle: AdminVehicleListItem) => {
    setEditTarget(vehicle);
    setEditPlate(vehicle.plate);
    const normalized = vehicle.type.toLowerCase();
    setEditType(
      VEHICLE_TYPES.includes(normalized as (typeof VEHICLE_TYPES)[number])
        ? (normalized as (typeof VEHICLE_TYPES)[number])
        : "sedan"
    );
  };

  const handleSave = () => {
    if (!editTarget || !editPlate.trim()) {
      toast.error("Plate number is required.");
      return;
    }
    updateVehicle.mutate(
      {
        driverId: editTarget.id,
        patch: { vehicle_reg: editPlate, vehicle_type: editType },
      },
      {
        onSuccess: () => {
          setEditTarget(null);
          toast.success("Vehicle updated.");
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Vehicles"
        description="Fleet registry from approved driver profiles"
      />

      <AdminFormDialog
        open={editTarget !== null}
        onOpenChange={(open) => !open && setEditTarget(null)}
        title="Edit vehicle"
        description={editTarget ? `Driver: ${editTarget.driver}` : undefined}
        loading={updateVehicle.isPending}
        onSubmit={handleSave}
      >
        <FormField label="Plate">
          <input
            className={fieldClassName}
            value={editPlate}
            onChange={(e) => setEditPlate(e.target.value)}
          />
        </FormField>
        <FormField label="Type">
          <select
            className={fieldClassName}
            value={editType}
            onChange={(e) =>
              setEditType(e.target.value as (typeof VEHICLE_TYPES)[number])
            }
          >
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </FormField>
      </AdminFormDialog>

      <QueryState
        isLoading={vehiclesQuery.isLoading}
        isError={vehiclesQuery.isError}
        error={vehiclesQuery.error}
        onRetry={() => vehiclesQuery.refetch()}
        isEmpty={liveVehicles.length === 0}
        emptyMessage="No vehicles registered yet."
      >
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-[#F8FAFC] dark:bg-muted">
                  <th className="text-left p-4 font-medium">Plate</th>
                  <th className="text-left p-4 font-medium">Type</th>
                  <th className="text-left p-4 font-medium">Driver</th>
                  <th className="text-left p-4 font-medium">Status</th>
                  <th className="text-left p-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {liveVehicles.map((v) => (
                  <tr key={v.id} className="border-b last:border-0">
                    <td className="p-4 font-medium">{v.plate}</td>
                    <td className="p-4">{v.type}</td>
                    <td className="p-4">{v.driver}</td>
                    <td className="p-4">
                      <Badge variant={statusBadgeVariant(v.status)}>
                        {v.status}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(v)}
                      >
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </QueryState>
    </>
  );
}
