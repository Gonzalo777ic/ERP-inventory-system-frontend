import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import { readApiError } from "@/lib/apiError";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  error: unknown;
  onRetry: () => void;
  retrying?: boolean;
};

export function QueryErrorState({ title, error, onRetry, retrying = false }: Props) {
  return (
    <Alert variant="destructive" className="bg-card">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{readApiError(error, "Error desconocido.")}</p>
        <Button
          type="button"
          variant="outline"
          className="gap-2 text-foreground"
          disabled={retrying}
          onClick={onRetry}
        >
          {retrying ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <RotateCcw className="h-5 w-5" />
          )}
          Reintentar
        </Button>
      </AlertDescription>
    </Alert>
  );
}
