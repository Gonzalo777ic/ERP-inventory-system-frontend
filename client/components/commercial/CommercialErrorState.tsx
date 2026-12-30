import { AlertCircle, Loader2, RotateCw } from "lucide-react";
import { readCommercialError } from "../../api/services/commercialApi";
import { Button } from "../ui/button";

type Props = {
  error: unknown;
  fallback: string;
  onRetry: () => void;
  retrying?: boolean;
};

export function CommercialErrorState({ error, fallback, onRetry, retrying = false }: Props) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-4 py-10 text-center">
      <div className="flex items-center gap-3 text-destructive">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <p className="text-sm">{readCommercialError(error, fallback)}</p>
      </div>
      <Button type="button" variant="outline" onClick={onRetry} disabled={retrying}>
        {retrying ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <RotateCw className="h-5 w-5" />
        )}
        Reintentar
      </Button>
    </div>
  );
}
