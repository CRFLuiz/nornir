import { Plug, CheckCircle2, XCircle } from "lucide-react";

const integrations = [
  { id: "gmail", name: "Gmail", description: "Leia emails e gere eventos", connected: false },
  { id: "google_calendar", name: "Google Calendar", description: "Sincronize calendarios", connected: false },
  { id: "slack", name: "Slack", description: "Leia conversas e extraia acoes", connected: false },
];

export function IntegrationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Integracoes</h1>
        <p className="text-muted-foreground">Conecte suas fontes de dados</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {integrations.map((integration) => (
          <div key={integration.id} className="rounded-lg border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plug className="h-5 w-5" />
                <span className="font-medium">{integration.name}</span>
              </div>
              {integration.connected ? (
                <CheckCircle2 className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {integration.description}
            </p>
            <button
              className={`w-full rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                integration.connected
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              {integration.connected ? "Desconectar" : "Conectar"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
