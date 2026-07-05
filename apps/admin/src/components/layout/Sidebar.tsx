import { Link } from "@tanstack/react-router";

import {

  LayoutDashboard,

  Car,

  Users,

  MapPin,

  Radio,

  Truck,

  CreditCard,

  Headphones,

  Tag,

  BarChart3,

  Bell,

  Shield,

  Settings,

  ChevronLeft,

  ChevronRight,

  UserCog,

  ClipboardList,

  ShieldAlert,

} from "lucide-react";

import { cn } from "@/lib/utils";

import { AdminBrandMark } from "@/components/shared/AdminBrandMark";

import { textDescriptionXs, textHeading } from "@/lib/contrast-classes";

import { Button } from "@/components/ui/button";

import { ScrollArea } from "@/components/ui/scroll-area";

import { Separator } from "@/components/ui/separator";

import { useAdminSession } from "@/hooks/useAdminAuth";

import type { AdminRole } from "@/hooks/useAdminAuth";



interface NavItem {

  to: string;

  label: string;

  icon: React.ComponentType<{ className?: string }>;

  roles?: AdminRole | AdminRole[];

}



const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [

  {

    title: "Command",

    items: [

      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["analyst", "support", "admin", "super_admin"] },

      { to: "/command-center", label: "Command center", icon: Radio, roles: ["admin", "super_admin"] },

    ],

  },

  {

    title: "Supply",

    items: [

      { to: "/drivers", label: "Drivers", icon: Car, roles: ["admin", "super_admin"] },

      { to: "/applications", label: "Applications", icon: ClipboardList, roles: ["admin", "super_admin"] },

      { to: "/fleet-compliance", label: "Fleet & compliance", icon: Truck, roles: ["admin", "super_admin"] },

      { to: "/vehicles", label: "Vehicles", icon: Truck, roles: ["admin", "super_admin"] },

    ],

  },

  {

    title: "Demand",

    items: [

      { to: "/riders", label: "Riders", icon: Users, roles: ["admin", "super_admin"] },

    ],

  },

  {

    title: "Trips",

    items: [

      { to: "/rides", label: "All rides", icon: MapPin, roles: ["admin", "super_admin"] },

    ],

  },

  {

    title: "Finance & growth",

    items: [

      { to: "/payments", label: "Payments", icon: CreditCard, roles: ["admin", "super_admin"] },

      { to: "/promotions", label: "Promotions", icon: Tag, roles: ["admin", "super_admin"] },

      { to: "/ride-services", label: "Ride services", icon: Tag, roles: ["admin", "super_admin"] },

    ],

  },

  {

    title: "Support & insights",

    items: [

      { to: "/support", label: "Support", icon: Headphones, roles: ["support", "admin", "super_admin"] },

      { to: "/trust-safety", label: "Trust & Safety", icon: ShieldAlert, roles: ["admin", "super_admin"] },

      { to: "/reports", label: "Reports", icon: BarChart3, roles: ["analyst", "admin", "super_admin"] },

    ],

  },

  {

    title: "Platform",

    items: [

      { to: "/notifications", label: "Notifications", icon: Bell, roles: ["admin", "super_admin"] },

      { to: "/admin-roles", label: "Staff & roles", icon: UserCog, roles: ["super_admin"] },

      { to: "/audit", label: "Audit log", icon: Shield, roles: ["super_admin"] },

      { to: "/settings", label: "Settings", icon: Settings, roles: ["super_admin"] },

    ],

  },

];



export function Sidebar({

  collapsed,

  onToggle,

}: {

  collapsed: boolean;

  onToggle: () => void;

}) {

  const { hasPermission } = useAdminSession();



  return (

    <aside

      className={cn(

        "flex h-full shrink-0 flex-col overflow-hidden clay-card-flat rounded-none border-r transition-[width] duration-200 ease-in-out",

        collapsed ? "w-[72px]" : "w-[280px]"

      )}

    >

      <div

        className={cn(

          "border-b border-[var(--color-outline-variant)]",

          collapsed

            ? "flex flex-col items-center gap-2 px-2 py-3"

            : "flex h-14 items-center gap-2 px-4"

        )}

      >

        <Link

          to="/dashboard"

          className={cn(

            "flex items-center gap-2 rounded-lg outline-none transition-colors",

            "focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]",

            collapsed ? "justify-center" : "min-w-0 flex-1"

          )}

          title="AZeal Admin — Home"

        >

          <div className="flex h-8 w-8 items-center justify-center shrink-0 overflow-hidden rounded-lg clay-recessed p-0.5">

            <AdminBrandMark size={28} rounded="none" />

          </div>

          {!collapsed ? (

            <div className="min-w-0">

              <p className={cn("font-semibold text-sm truncate", textHeading)}>AZeal</p>

              <p className={textDescriptionXs}>Control center</p>

            </div>

          ) : null}

        </Link>



        <Button

          variant={collapsed ? "outline" : "ghost"}

          size="icon"

          className={cn("shrink-0", collapsed && "h-9 w-9 clay-recessed")}

          onClick={onToggle}

          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}

        >

          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}

        </Button>

      </div>



      <ScrollArea className="flex-1 py-4">

        <nav className="space-y-4 px-3">

          {NAV_SECTIONS.map((section) => {

            const items = section.items.filter((item) =>

              hasPermission(item.roles ?? ["super_admin"])

            );

            if (items.length === 0) return null;



            return (

              <div key={section.title}>

                {!collapsed ? (

                  <p className={cn("mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider", textDescriptionXs)}>

                    {section.title}

                  </p>

                ) : null}

                <div className="space-y-1">

                  {items.map(({ to, label, icon: Icon }) => (

                    <Link

                      key={to}

                      to={to}

                      title={collapsed ? label : undefined}

                      className={cn(

                        "flex items-center gap-3 rounded-[var(--radius-button,16px)] px-3 py-2.5 text-sm font-medium transition-all duration-200",

                        "text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]",

                        collapsed && "justify-center px-2"

                      )}

                      activeProps={{ className: "clay-nav-active" }}

                    >

                      <Icon className="h-4 w-4 shrink-0" />

                      {!collapsed ? <span className="truncate">{label}</span> : null}

                    </Link>

                  ))}

                </div>

              </div>

            );

          })}

        </nav>

      </ScrollArea>



      <Separator />

      <div className={cn("p-3", collapsed && "flex justify-center")}>

        {!collapsed ? (

          <p className={cn("text-xs text-center font-medium", textDescriptionXs)}>

            AZeal Admin v1.0.0

          </p>

        ) : null}

      </div>

    </aside>

  );

}

