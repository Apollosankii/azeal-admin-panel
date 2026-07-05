import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  approveDriver,
  cancelRide,
  createPromotion,
  createRider,
  createSupportTicket,
  refundTransaction as apiRefundTransaction,
  rejectDriver,
  reinstateDriver,
  reinstateRider,
  rematchRide,
  requestChangesDriver,
  processPayout,
  suspendDriver,
  suspendRider,
  updatePromotion,
  updateSupportTicket,
  updateVehicle,
} from "@/lib/api/mutations";
import { adminDriverDetailKeys } from "./useAdminDriverDetail";
import { adminDriverKeys } from "./useAdminDrivers";
import { adminLiveKeys } from "./useAdminLiveTracking";
import { adminPendingDriverKeys } from "./useAdminPendingDrivers";
import { adminPromotionKeys } from "./useAdminPromotions";
import { adminRideDetailKeys } from "./useAdminRideDetail";
import { adminRideKeys } from "./useAdminRides";
import { adminRiderDetailKeys } from "./useAdminRiderDetail";
import { adminRiderKeys } from "./useAdminRiders";
import { adminSupportKeys } from "./useAdminSupport";
import { adminVehicleKeys } from "./useAdminVehicles";
import { adminDashboardKeys } from "./useAdminDashboard";
import { adminPaymentsKeys } from "./useAdminPayments";
import { useAdminSession } from "./useAdminAuth";
import type { AdminRole } from "./useAdminAuth";

function assertAdminPermission(
  hasPermission: (roles: AdminRole | AdminRole[]) => boolean,
  roles: AdminRole | AdminRole[]
) {
  if (!hasPermission(roles)) {
    throw new Error("You do not have permission to perform this action.");
  }
}

function useOpsMutationGuard() {
  const { hasPermission } = useAdminSession();
  return () => assertAdminPermission(hasPermission, ["admin", "super_admin"]);
}

function invalidateDriverQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  driverId?: string
) {
  queryClient.invalidateQueries({ queryKey: adminDriverKeys.all });
  queryClient.invalidateQueries({ queryKey: adminPendingDriverKeys.all });
  queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
  if (driverId) {
    queryClient.invalidateQueries({
      queryKey: adminDriverDetailKeys.detail(driverId),
    });
  }
}

function invalidateRideQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  rideId?: string
) {
  queryClient.invalidateQueries({ queryKey: adminRideKeys.all });
  queryClient.invalidateQueries({ queryKey: adminLiveKeys.all });
  if (rideId) {
    queryClient.invalidateQueries({
      queryKey: adminRideDetailKeys.detail(rideId),
    });
  }
}

function invalidateRiderQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  riderId?: string
) {
  queryClient.invalidateQueries({ queryKey: adminRiderKeys.all });
  if (riderId) {
    queryClient.invalidateQueries({
      queryKey: adminRiderDetailKeys.detail(riderId),
    });
  }
}

export function useApproveDriver() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (driverId: string) => {
      guard();
      return approveDriver(driverId);
    },
    onSuccess: (_data, driverId) => invalidateDriverQueries(queryClient, driverId),
  });
}

export function useRejectDriver() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: ({ driverId, reason }: { driverId: string; reason: string }) => {
      guard();
      return rejectDriver(driverId, reason);
    },
    onSuccess: (_data, { driverId }) =>
      invalidateDriverQueries(queryClient, driverId),
  });
}

export function useRequestDriverChanges() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: ({ driverId, reason }: { driverId: string; reason: string }) => {
      guard();
      return requestChangesDriver(driverId, reason);
    },
    onSuccess: (_data, { driverId }) =>
      invalidateDriverQueries(queryClient, driverId),
  });
}

export function useSuspendDriver() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (driverId: string) => {
      guard();
      return suspendDriver(driverId);
    },
    onSuccess: (_data, driverId) => invalidateDriverQueries(queryClient, driverId),
  });
}

export function useReinstateDriver() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (driverId: string) => {
      guard();
      return reinstateDriver(driverId);
    },
    onSuccess: (_data, driverId) => invalidateDriverQueries(queryClient, driverId),
  });
}

export function useSuspendRider() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (riderId: string) => {
      guard();
      return suspendRider(riderId);
    },
    onSuccess: (_data, riderId) => invalidateRiderQueries(queryClient, riderId),
  });
}

export function useReinstateRider() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (riderId: string) => {
      guard();
      return reinstateRider(riderId);
    },
    onSuccess: (_data, riderId) => invalidateRiderQueries(queryClient, riderId),
  });
}

export function useCancelRide() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: ({ rideId, reason }: { rideId: string; reason?: string }) => {
      guard();
      return cancelRide(rideId, reason ?? "admin_cancelled");
    },
    onSuccess: (_data, { rideId }) => invalidateRideQueries(queryClient, rideId),
  });
}

export function useRematchRide() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: (rideId: string) => {
      guard();
      return rematchRide(rideId);
    },
    onSuccess: (_data, rideId) => invalidateRideQueries(queryClient, rideId),
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSupportTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminSupportKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    },
  });
}

export function useCreateRider() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();
  return useMutation({
    mutationFn: (...args: Parameters<typeof createRider>) => {
      guard();
      return createRider(...args);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminRiderKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    },
  });
}

export function useUpdateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ticketId,
      patch,
    }: {
      ticketId: string;
      patch: Parameters<typeof updateSupportTicket>[1];
    }) => updateSupportTicket(ticketId, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminSupportKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    },
  });
}

export function useCreatePromotion() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();
  return useMutation({
    mutationFn: (...args: Parameters<typeof createPromotion>) => {
      guard();
      return createPromotion(...args);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminPromotionKeys.all }),
  });
}

export function useUpdatePromotion() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();
  return useMutation({
    mutationFn: (...args: Parameters<typeof updatePromotion>) => {
      guard();
      return updatePromotion(...args);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: adminPromotionKeys.all }),
  });
}

export function useUpdateVehicle() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();
  return useMutation({
    mutationFn: ({
      driverId,
      patch,
    }: {
      driverId: string;
      patch: Parameters<typeof updateVehicle>[1];
    }) => {
      guard();
      return updateVehicle(driverId, patch);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminVehicleKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDriverKeys.all });
    },
  });
}

export function useRefundTransaction() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: ({
      txId,
      reason,
      adminId,
    }: {
      txId: string;
      reason: string;
      adminId: string;
    }) => {
      guard();
      return apiRefundTransaction(txId, reason, adminId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: adminPaymentsKeys.transactions(),
      });
    },
  });
}

export function useProcessPayout() {
  const queryClient = useQueryClient();
  const guard = useOpsMutationGuard();

  return useMutation({
    mutationFn: ({
      transactionId,
      action,
    }: {
      transactionId: string;
      action: "approve" | "reject";
    }) => {
      guard();
      return processPayout(transactionId, action);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminPaymentsKeys.all });
      queryClient.invalidateQueries({ queryKey: adminDashboardKeys.all });
    },
  });
}
