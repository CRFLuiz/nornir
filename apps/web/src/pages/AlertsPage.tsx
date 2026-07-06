import { Bell } from "lucide-react";

export function AlertsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Alertas</h1>
        <p className="text-muted-foreground">Notificacoes e alertas inteligentes</p>
      </div>

      <div className="rounded-lg border p-6">
        <div className="text-center py-8 text-muted-foreground">
          <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum alerta no momento</p>
          <p className="text-sm">
            Alertas aparecerao aqui quando houver eventos relevantes
          </p>
        </div>
      </div>
    </div>
  );
}
