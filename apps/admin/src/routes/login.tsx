import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { AdminBrandMark } from "@/components/shared/AdminBrandMark";
import { useAdminSignIn } from "@/hooks";
import { Mail, Lock } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const signIn = useAdminSignIn();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn.mutate({ email, password });
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 deep-clay-bg">
      <div className="hidden lg:flex flex-col justify-between login-hero-panel p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_35%,rgba(255,255,255,0.06)_100%)] pointer-events-none" />
        <Link to="/dashboard" className="relative flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-button,16px)] bg-white/15 backdrop-blur-sm p-1">
            <AdminBrandMark size={36} rounded="lg" />
          </div>
          <span className="text-lg font-semibold">AZeal</span>
        </Link>
        <div className="relative space-y-4 max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Transportation network control center
          </h1>
          <p className="text-lg text-white/90">
            Monitor rides, manage drivers, and run operations in real time.
          </p>
        </div>
        <p className="relative text-xs text-white/70">
          © 2026 AZeal
        </p>
      </div>

      <div className="login-form-panel flex items-center justify-center p-8 relative">
        <div className="absolute top-6 right-6 z-10">
          <ThemeToggle />
        </div>
        <div className="login-sheet-glow w-full max-w-md">
          <Card className="login-sheet-card w-full">
          <CardHeader className="space-y-1">
            <div className="lg:hidden flex items-center gap-2 mb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-button,16px)] clay-recessed p-0.5">
                <AdminBrandMark size={32} rounded="none" />
              </div>
              <span className="font-semibold text-[var(--color-on-surface)]">AZeal</span>
            </div>
            <CardTitle className="text-2xl">Sign in</CardTitle>
            <CardDescription>Admin email and password</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-on-surface-variant)]" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@azeal.app"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-on-surface-variant)]" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>
              {signIn.isError ? (
                <p className="text-sm text-[var(--color-error)]" role="alert">
                  {signIn.error.message}
                </p>
              ) : null}
              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={signIn.isPending}
              >
                {signIn.isPending ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
