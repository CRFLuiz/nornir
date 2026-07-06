import { Outlet } from "@tanstack/react-router";
import { Sidebar } from "./Sidebar";
import { useAlertStream } from "@/hooks/useAlertStream";
import { useAuthStore } from "@/stores/authStore";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

export function Layout() {
  const token = useAuthStore((s) => s.token);
  useAlertStream(token);

  const { data: alertCount } = useQuery({
    queryKey: ["alert-count"],
    queryFn: async () => {
      const res = await api.get("/alerts/unread-count");
      return res.data?.data?.count ?? 0;
    },
    refetchInterval: 30000,
  });

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <header className="flex items-center justify-between border-b px-6 py-3">
          <div />
          <div className="flex items-center gap-4">
            <button className="relative p-2 hover:bg-muted rounded-lg">
              <Bell className="h-5 w-5" />
              {alertCount > 0 && (
                <span
                  className={cn(
                    "absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center",
                    "rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground"
                  )}
                >
                  {alertCount > 9 ? "9+" : alertCount}
                </span>
              )}
            </button>
          </div>
        </header>
        <div className="container p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}