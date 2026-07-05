export const riderAccountKeys = {
  all: ["riderAccount"] as const,
  detail: (firebaseUid: string) =>
    [...riderAccountKeys.all, firebaseUid] as const,
};
