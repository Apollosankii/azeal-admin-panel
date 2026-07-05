import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createRideService,
  listRideServices,
  updateRideService,
  deleteRideService,
  type RideServiceRow,
} from "@ride-hailing/core";
import { DataSourceBanner } from "@/components/shared/DataSourceBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { QueryState } from "@/components/shared/QueryState";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/ride-services")({
  component: RideServicesPage,
});

const VEHICLE_OPTIONS = ["sedan", "suv", "van", "motorcycle"];
const ICON_OPTIONS = ["car", "car-premium", "van", "motorcycle"];

function RideServicesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const servicesQuery = useQuery({
    queryKey: ["ride-services"],
    queryFn: () => listRideServices(),
    staleTime: 30_000,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [slug, setSlug] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [multiplier, setMultiplier] = useState("1");
  const [iconKey, setIconKey] = useState("car");
  const [sortOrder, setSortOrder] = useState("0");
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(["sedan", "suv"]);

  const createMutation = useMutation({
    mutationFn: () =>
      createRideService({
        slug: slug.trim().toLowerCase(),
        display_name: displayName.trim(),
        description: description.trim(),
        icon_key: iconKey,
        sort_order: Number(sortOrder) || 0,
        price_multiplier: Number(multiplier) || 1,
        vehicle_types: vehicleTypes,
        is_active: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ride-services"] });
      setCreateOpen(false);
      toast.success("Ride service created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      updateRideService(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ride-services"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const services = servicesQuery.data ?? [];

  const toggleVehicle = (type: string) => {
    setVehicleTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  return (
    <>
      <DataSourceBanner />
      <PageHeader
        title="Ride services"
        description="Manage bookable products (ChapChap, Luxury, XL). Riders only see tiers with nearby eligible drivers. Dispatch matches drivers by vehicle type — set vehicle types per service and assign each driver’s type on the Vehicles page."
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add service
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New ride service</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <Input placeholder="Slug (e.g. boda)" value={slug} onChange={(e) => setSlug(e.target.value)} />
                <Input placeholder="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                <Input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
                <Input placeholder="Price multiplier" value={multiplier} onChange={(e) => setMultiplier(e.target.value)} />
                <Input placeholder="Sort order" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={iconKey}
                  onChange={(e) => setIconKey(e.target.value)}
                >
                  {ICON_OPTIONS.map((icon) => (
                    <option key={icon} value={icon}>{icon}</option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-2">
                  {VEHICLE_OPTIONS.map((type) => (
                    <Button
                      key={type}
                      type="button"
                      size="sm"
                      variant={vehicleTypes.includes(type) ? "default" : "outline"}
                      onClick={() => toggleVehicle(type)}
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button
                  onClick={() => createMutation.mutate()}
                  disabled={!slug.trim() || !displayName.trim() || createMutation.isPending}
                >
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Service catalog</CardTitle>
        </CardHeader>
        <CardContent>
          <QueryState
            isLoading={servicesQuery.isLoading}
            isError={servicesQuery.isError}
            error={servicesQuery.error}
            onRetry={() => servicesQuery.refetch()}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Multiplier</TableHead>
                  <TableHead>Vehicles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((service: RideServiceRow) => (
                  <TableRow key={service.id}>
                    <TableCell className="font-medium">{service.display_name}</TableCell>
                    <TableCell>{service.slug}</TableCell>
                    <TableCell>{service.price_multiplier}x</TableCell>
                    <TableCell className="text-xs">{service.vehicle_types.join(", ")}</TableCell>
                    <TableCell>
                      <Badge variant={service.is_active ? "open" : "neutral"}>
                        {service.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          toggleMutation.mutate({
                            id: service.id,
                            is_active: !service.is_active,
                          })
                        }
                      >
                        {service.is_active ? "Disable" : "Enable"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </QueryState>
        </CardContent>
      </Card>
    </>
  );
}
