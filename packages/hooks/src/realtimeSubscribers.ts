import { getSupabaseClient } from "@ride-hailing/core";
import { useState, useEffect } from "react";

type SupabaseClient = ReturnType<typeof getSupabaseClient>;
type RealtimeChannel = ReturnType<SupabaseClient["channel"]>;

type SubscriptionEntry = {
  count: number;
  channel: RealtimeChannel;
  key: string;
};

type ChannelStatus = {
  isConnected: boolean;
  reconnecting: boolean;
  attempt: number;
};

const retainedChannels = new Map<string, SubscriptionEntry>();

// Global realtime connection status — tracks the worst status across all channels
let globalStatus: ChannelStatus = {
  isConnected: true,
  reconnecting: false,
  attempt: 0,
};
const statusListeners = new Set<(status: ChannelStatus) => void>();

function notifyStatusListeners() {
  for (const listener of statusListeners) {
    listener({ ...globalStatus });
  }
}

function updateStatus(partial: Partial<ChannelStatus>) {
  const next = { ...globalStatus, ...partial };
  if (
    next.isConnected === globalStatus.isConnected &&
    next.reconnecting === globalStatus.reconnecting &&
    next.attempt === globalStatus.attempt
  ) {
    return;
  }
  globalStatus = next;
  notifyStatusListeners();
}

/** Subscribe to a channel with status tracking.
 *
 * Supabase Realtime handles reconnection internally. We only track status
 * and avoid creating duplicate channels (which triggers "cannot add
 * postgres_changes callbacks after subscribe()"). */
export function retainRealtimeChannel(
  key: string,
  create: (client: SupabaseClient) => RealtimeChannel
): () => void {
  const existing = retainedChannels.get(key);
  if (existing) {
    existing.count += 1;
    return () => releaseRealtimeChannel(key);
  }

  const client = getSupabaseClient();

  const channel = create(client);

  channel.subscribe((status: string, _err: Error | undefined) => {
    if (status === "SUBSCRIBED") {
      updateStatus({ isConnected: true, reconnecting: false, attempt: 0 });
    } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
      // Supabase Realtime auto-reconnects; just track the disconnection.
      updateStatus({ isConnected: false, reconnecting: true, attempt: 1 });
    }
  });

  retainedChannels.set(key, { count: 1, channel, key });

  return function release() {
    releaseRealtimeChannel(key);
  };
}

function releaseRealtimeChannel(key: string) {
  const existing = retainedChannels.get(key);
  if (!existing) return;

  existing.count -= 1;
  if (existing.count <= 0) {
    void getSupabaseClient().removeChannel(existing.channel);
    retainedChannels.delete(key);
  }

  // Update status if no channels remain
  if (retainedChannels.size === 0) {
    updateStatus({ isConnected: true, reconnecting: false, attempt: 0 });
  }
}

/** React hook to observe global realtime connection status. */
export function useRealtimeStatus(): ChannelStatus {
  const [status, setStatus] = useState<ChannelStatus>({ ...globalStatus });

  useEffect(() => {
    const listener = (s: ChannelStatus) => setStatus(s);
    statusListeners.add(listener);
    // Sync on mount
    setStatus({ ...globalStatus });
    return () => {
      statusListeners.delete(listener);
    };
  }, []);

  return status;
}
