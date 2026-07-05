import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabaseClient, getSupabaseConfig } from "@ride-hailing/core";
import { useAdminSession } from "./useAdminAuth";
import { adminActivityKeys } from "./useAdminActivityFeed";
import { adminChartsKeys } from "./useAdminDashboardCharts";
import { adminDashboardKeys } from "./useAdminDashboard";
import { adminDriverDetailKeys } from "./useAdminDriverDetail";
import { adminDriverKeys } from "./useAdminDrivers";
import { adminLiveKeys } from "./useAdminLiveTracking";
import { adminNotificationsKeys } from "./useAdminNotifications";
import { adminPaymentsKeys } from "./useAdminPayments";
import { adminPendingDriverKeys } from "./useAdminPendingDrivers";
import { adminRideDetailKeys } from "./useAdminRideDetail";
import { fetchRideDetail, type AdminRideDetail } from "@/lib/api";
import { adminRideKeys } from "./useAdminRides";
import { adminRiderDetailKeys } from "./useAdminRiderDetail";
import { adminRiderKeys } from "./useAdminRiders";

export interface AdminRealtimeState {
  isConnected: boolean;
}

export const AdminRealtimeContext = createContext<AdminRealtimeState>({
  isConnected: false,
});

export function useAdminRealtimeStatus(): AdminRealtimeState {
  return useContext(AdminRealtimeContext);
}

function useAdminRealtimeSubscriptions(): AdminRealtimeState {
  const { data: session } = useAdminSession();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!session || !getSupabaseConfig()) {
      setIsConnected(false);
      return;
    }

    const client = getSupabaseClient();

    const invalidateRides = () => {
      queryClient.invalidateQueries({ queryKey: adminRideKeys.all });
      queryClient.invalidateQueries({ queryKey: adminRideDetailKeys.all });
      queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
      queryClient.invalidateQueries({ queryKey: adminChartsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminActivityKeys.all });
      queryClient.invalidateQueries({ queryKey: adminPaymentsKeys.all });
    };

    const invalidateDrivers = () => {
      queryClient.invalidateQueries({ queryKey: adminDriverKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDriverDetailKeys.all });
      queryClient.invalidateQueries({ queryKey: adminPendingDriverKeys.all });
      queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
    };

    const invalidateLocations = () => {
      queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
    };

    const invalidateNotifications = () => {
      queryClient.invalidateQueries({ queryKey: adminNotificationsKeys.all });
    };

    const invalidateTransactions = () => {
      queryClient.invalidateQueries({ queryKey: adminPaymentsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    };

    const invalidateRiders = () => {
      queryClient.invalidateQueries({ queryKey: adminRiderKeys.all });
      queryClient.invalidateQueries({ queryKey: adminRiderDetailKeys.all });
    };

    const invalidateActivity = () => {
      queryClient.invalidateQueries({ queryKey: adminActivityKeys.all });
      queryClient.invalidateQueries({ queryKey: adminRideDetailKeys.all });
    };

    const invalidateSupport = () => {
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    };

    const invalidateSafety = () => {
      queryClient.invalidateQueries({ queryKey: ["admin-safety"] });
    };

    const channel = client
      .channel("admin-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rides" },
        invalidateRides
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "driver_profiles" },
        invalidateDrivers
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "driver_locations" },
        invalidateLocations
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        invalidateNotifications
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions" },
        invalidateTransactions
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ride_events" },
        invalidateActivity
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "users" },
        invalidateRiders
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "support_tickets" },
        invalidateSupport
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "safety_incidents" },
        invalidateSafety
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      setIsConnected(false);
      void client.removeChannel(channel);
    };
  }, [session, queryClient]);

  return useMemo(() => ({ isConnected }), [isConnected]);
}

/** Provider stays in .ts (no JSX) so Vite module paths remain stable across HMR. */
export function AdminRealtimeProvider({ children }: { children: ReactNode }) {
  const state = useAdminRealtimeSubscriptions();
  return createElement(AdminRealtimeContext.Provider, { value: state }, children);
}

/** Scoped realtime invalidation for a single ride detail page. */
export function useAdminRideDetailRealtime(rideId: string | undefined) {
  const { data: session } = useAdminSession();
  const queryClient = useQueryClient();
  const { data: ride } = useQuery<AdminRideDetail | null>({
    queryKey: adminRideDetailKeys.detail(rideId ?? ""),
    queryFn: () => fetchRideDetail(rideId!),
    enabled: !!session && !!rideId,
    staleTime: 15_000,
  });
  const driverId = ride?.driverId ?? null;

  useEffect(() => {
    if (!session || !rideId || !getSupabaseConfig()) return;

    const client = getSupabaseClient();
    const channel = client
      .channel(`admin-ride:${rideId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "rides",
          filter: `id=eq.${rideId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: adminRideDetailKeys.detail(rideId),
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "ride_events",
          filter: `ride_id=eq.${rideId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: adminRideDetailKeys.detail(rideId),
          });
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [session, rideId, queryClient]);

  useEffect(() => {
    if (!session || !rideId || !driverId || !getSupabaseConfig()) return;

    const client = getSupabaseClient();
    const channel = client
      .channel(`admin-ride-driver:${rideId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "driver_locations",
          filter: `driver_id=eq.${driverId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: adminRideDetailKeys.detail(rideId),
          });
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [session, rideId, driverId, queryClient]);
}
