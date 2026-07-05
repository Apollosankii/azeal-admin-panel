import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  callSafetySos,
  deleteTrustedContact,
  getTrustedContacts,
  reportSafetyIncident,
  upsertTrustedContact,
  type Coordinates,
  type SafetyIncidentType,
  type UpsertTrustedContactInput,
} from "@ride-hailing/core";

export const safetyKeys = {
  contacts: ["trusted-contacts"] as const,
};

export function useTrustedContacts() {
  return useQuery({
    queryKey: safetyKeys.contacts,
    queryFn: getTrustedContacts,
  });
}

export function useUpsertTrustedContact() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpsertTrustedContactInput) => upsertTrustedContact(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: safetyKeys.contacts });
    },
  });
}

export function useDeleteTrustedContact() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (contactId: string) => deleteTrustedContact(contactId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: safetyKeys.contacts });
    },
  });
}

export function useSafetySos() {
  return useMutation({
    mutationFn: ({
      rideId,
      coords,
    }: {
      rideId: string;
      coords?: Coordinates | null;
    }) => callSafetySos(rideId, coords),
  });
}

export function useReportSafetyIncident() {
  return useMutation({
    mutationFn: ({
      rideId,
      incidentType,
      coords,
      metadata,
    }: {
      rideId: string;
      incidentType: SafetyIncidentType;
      coords?: Coordinates | null;
      metadata?: Record<string, unknown>;
    }) => reportSafetyIncident(rideId, incidentType, coords, metadata),
  });
}
