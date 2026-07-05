export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
  user: (firebaseUid: string) => [...authKeys.all, "user", firebaseUid] as const,
};
