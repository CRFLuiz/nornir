import { Link } from "@tanstack/react-router";
import { useAppStore } from "@/stores/appStore";
import { cn } from "@/lib/utils";
import {
  Clock,
  Calendar,
  Sparkles,
  Bell,
  Settings,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";

const navItems = [
  { to: "/", label: "Verdandi", icon: Calendar, description: "Presente" },
  { to: "/urd", label: "Urd", icon: Clock, description: "Passado" },
  { to: "/skuld", label: "Skuld", icon: Sparkles, description: "Futuro" },
  { to: "/alerts", label: "Alertas", icon: Bell },
  { to: "/integrations", label: "Integracoes", icon: Settings },
];

export function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useAppStore();

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-muted/30 transition-all duration-300",
        sidebarOpen ? "w-64" : "w-16"
      )}
    >
      <div className="flex h-14 items-center justify-between border-b px-4">
        {sidebarOpen && (
          <span className="text-lg font-semibold">Nornir</span>
        )}
        <button onClick={toggleSidebar} className="p-1 hover:bg-muted rounded">
          {sidebarOpen ? (
            <PanelLeftClose className="h-5 w-5" />
          ) : (
            <PanelLeft className="h-5 w-5" />
          )}
        </button>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              "hover:bg-muted",
              "[&.active]:bg-primary [&.active]:text-primary-foreground"
            )}
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {sidebarOpen && (
              <div>
                <div className="font-medium">{item.label}</div>
                {item.description && (
                  <div className="text-xs text-muted-foreground">
                    {item.description}
                  </div>
                )}
              </div>
            )}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
