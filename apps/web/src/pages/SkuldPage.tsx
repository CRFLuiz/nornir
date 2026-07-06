import { Sparkles, AlertTriangle, Lightbulb } from "lucide-react";

export function SkuldPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Skuld</h1>
        <p className="text-muted-foreground">Seu futuro - lembretes e previsoes</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4" />
            Proximos Eventos
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertTriangle className="h-4 w-4" />
            Conflitos
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Lightbulb className="h-4 w-4" />
            Sugestoes
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
      </div>

      <div className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4">Lembretes Inteligentes</h2>
        <div className="text-center py-8 text-muted-foreground">
          <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum lembrete no momento</p>
          <p className="text-sm">
            A IA gerara lembretes conforme seus eventos
          </p>
        </div>
      </div>
    </div>
  );
}
