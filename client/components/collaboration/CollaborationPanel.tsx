import { MessageSquare, Paperclip } from "lucide-react";
import type { CollaborationTarget } from "@/api/services/collaborationService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useCollaborationAccess } from "./collaborationAccess";
import { CollaborationAttachments } from "./CollaborationAttachments";
import { CollaborationComments } from "./CollaborationComments";

type Props = CollaborationTarget & { className?: string };

export function CollaborationPanel({ className, ...target }: Props) {
  const { canRead, actions } = useCollaborationAccess(target.entityType);
  if (!canRead || !Number.isInteger(target.entityId) || target.entityId <= 0) return null;

  return (
    <section
      key={`${target.source}-${target.entityType}-${target.entityId}`}
      className={cn("min-w-0 space-y-4 rounded-lg border border-border bg-card p-4 shadow-md", className)}
      aria-label="Comentarios y adjuntos"
    >
      <h2 className="text-lg font-semibold">Comentarios y adjuntos</h2>
      <Tabs defaultValue="comments">
        <TabsList>
          <TabsTrigger value="comments" className="gap-2">
            <MessageSquare className="h-4 w-4" aria-hidden /> Comentarios
          </TabsTrigger>
          <TabsTrigger value="attachments" className="gap-2">
            <Paperclip className="h-4 w-4" aria-hidden /> Adjuntos
          </TabsTrigger>
        </TabsList>
        <TabsContent value="comments" forceMount className="mt-4 data-[state=inactive]:hidden">
          <CollaborationComments target={target} {...actions} />
        </TabsContent>
        <TabsContent value="attachments" className="mt-4">
          <CollaborationAttachments target={target} {...actions} />
        </TabsContent>
      </Tabs>
    </section>
  );
}
