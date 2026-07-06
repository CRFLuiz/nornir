import { Calendar, Clock, CheckCircle2 } from "lucide-react";

export function VerdandiPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Verdandi</h1>
        <p className="text-muted-foreground">Seu presente - eventos de hoje</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            Eventos Hoje
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Proximo Evento
          </div>
          <div className="mt-2 text-3xl font-bold">--:--</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4" />
            Concluidos
          </div>
          <div className="mt-2 text-3xl font-bold">0</div>
        </div>
      </div>

      <div className="rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4">Eventos de Hoje</h2>
        <div className="text-center py-8 text-muted-foreground">
          <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Nenhum evento para hoje</p>
          <p className="text-sm">
            Conecte suas integracoes para comecar
          </p>
        </div>
      </div>
    </div>
  );
}
