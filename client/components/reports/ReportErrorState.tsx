import { readApiError } from "@/lib/apiError";
import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  error: unknown;
  onRetry: () => void;
  retrying: boolean;
};

function errorDetail(error: unknown): string {
  return readApiError(error, "No se pudo conectar con el servicio de reportes.");
}

export function ReportErrorState({ title, error, onRetry, retrying }: Props) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-4 py-10 text-center shadow-xl"
    >
      <AlertCircle className="h-6 w-6 text-destructive" aria-hidden />
      <p className="font-semibold text-destructive">{title}</p>
      <p className="text-sm text-muted-foreground">{errorDetail(error)}</p>
      <Button variant="outline" onClick={onRetry} disabled={retrying} className="gap-2">
        {retrying ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        ) : (
          <RotateCcw className="h-5 w-5" aria-hidden />
        )}
        Reintentar
      </Button>
    </div>
  );
}
