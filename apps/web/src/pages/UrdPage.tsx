import { Clock, TrendingUp, BarChart3 } from "lucide-react";

export function UrdPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Urd</h1>
        <p className="text-muted-foreground">Seu passado - historico e padroes</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Eventos Passados
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            Taxa Comparecimento
          </div>
          <div className="mt-2 text-3xl font-bold">--%</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <BarChart3 className="h-4 w-4" />
            Padroes Detectados
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
      </div>

      <div className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4">Analise de Padroes</h2>
        <div className="text-center py-8 text-muted-foreground">
          <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Dados insuficientes para analise</p>
          <p className="text-sm">Use o Nornir por mais tempo para detectar padroes</p>
        </div>
      </div>
    </div>
  );
}
