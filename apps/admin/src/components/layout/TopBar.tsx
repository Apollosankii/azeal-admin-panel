import { Bell, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { iconMuted, textHeading } from "@/lib/contrast-classes";
import { cn } from "@/lib/utils";
import {
  useAdminRealtimeStatus,
  useAdminSession,
  useAdminSignOut,
  useApiConnectionStatus,
} from "@/hooks";

export function TopBar() {
  const { data: session } = useAdminSession();
  const { data: apiConnected } = useApiConnectionStatus();
  const { isConnected: realtimeConnected } = useAdminRealtimeStatus();
  const signOut = useAdminSignOut();

  const connected = apiConnected ?? false;
  const adminInitials = session?.name
    ? session.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AD";

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center gap-4 border-b border-[var(--color-outline-variant)] glass-bar px-6 lg:px-8 dark:glass-bar">
      <div className="flex-1" />

      <div className="flex items-center gap-0.5 ml-auto">
        <Badge
          variant={connected ? "resolved" : "critical"}
          className="hidden sm:inline-flex gap-1.5 mr-3 font-normal"
        >
          <Wifi className="h-3 w-3" />
          {connected
            ? realtimeConnected
              ? "Live"
              : "API connected"
            : "Offline"}
        </Badge>

        <ThemeToggle />

        <Button variant="ghost" size="icon" className="relative" asChild>
          <Link to="/notifications">
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--color-error)]" />
          </Link>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className={cn("gap-2 pl-2 pr-2", textHeading)}>
              <Avatar className="h-8 w-8">
                <AvatarFallback className="clay-recessed text-[var(--color-primary)] text-xs font-medium">
                  {adminInitials}
                </AvatarFallback>
              </Avatar>
              <span className="hidden md:inline text-sm font-medium">
                {session?.name ?? "Admin"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            side="top"
            sideOffset={8}
            className="w-48"
          >
            <DropdownMenuLabel>Operations admin</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/settings" className="w-full">
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => signOut.mutate()}>
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
