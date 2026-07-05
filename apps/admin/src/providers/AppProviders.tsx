import { QueryClientProvider } from "@tanstack/react-query";
import { createSupabaseClient } from "@ride-hailing/core";
import { AuthSessionSync } from "@/components/shared/AuthSessionSync";
import { ModuleLoadRecovery } from "@/components/shared/ModuleLoadRecovery";
import { ToastProvider } from "@/components/shared/toast";
import { createAdminQueryClient } from "@/lib/admin-query-client";
import { ThemeProvider } from "./ThemeProvider";

const queryClient = createAdminQueryClient();

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

if (supabaseUrl && supabaseAnonKey) {
  createSupabaseClient({ url: supabaseUrl, anonKey: supabaseAnonKey });
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <ModuleLoadRecovery />
          <AuthSessionSync />
          {children}
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
