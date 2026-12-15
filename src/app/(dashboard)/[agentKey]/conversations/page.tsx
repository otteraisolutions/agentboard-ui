"use client";

import { use, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConversationFilters } from "@/components/conversations/ConversationFilters";
import { ConversationsTable } from "@/components/conversations/ConversationsTable";
import { conversationsApi, ListConversationsParams } from "@/lib/api/conversations";
import { contactKey, contactLabelsApi } from "@/lib/api/contactLabels";
import { internalNumbersApi } from "@/lib/api/internalNumbers";
import { ConversationSummary } from "@/lib/types/conversation";

export default function ConversationsPage({ params }: { params: Promise<{ agentKey: string }> }) {
  const { agentKey } = use(params);
  const [filters, setFilters] = useState<ListConversationsParams>({});
  const [items, setItems] = useState<ConversationSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hideInternal, setHideInternal] = useState(true);
  const [actionError, setActionError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setIsLoading(true);
      conversationsApi
        .list(agentKey, filters)
        .then((page) => {
          if (cancelled) return;
          setItems(page.items);
          setCursor(page.nextCursor);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [agentKey, filters]);

  async function loadMore() {
    if (!cursor) return;
    const page = await conversationsApi.list(agentKey, { ...filters, cursor });
    setItems((prev) => [...prev, ...page.items]);
    setCursor(page.nextCursor);
  }

  async function toggleInternal(conversation: ConversationSummary) {
    setActionError(false);
    try {
      if (conversation.internal) {
        await internalNumbersApi.unmark(agentKey, conversation.phoneNumber);
      } else {
        await internalNumbersApi.add(agentKey, conversation.phoneNumber);
      }
      const digits = contactKey(conversation.phoneNumber);
      setItems((prev) =>
        prev.map((item) => (contactKey(item.phoneNumber) === digits ? { ...item, internal: !conversation.internal } : item)),
      );
    } catch {
      setActionError(true);
    }
  }

  async function editLabel(conversation: ConversationSummary) {
    const next = window.prompt(
      "Etiqueta para este contacto (déjala vacía para quitarla):",
      conversation.label ?? "",
    );
    if (next === null) return;
    setActionError(false);
    try {
      const saved = await contactLabelsApi.set(agentKey, conversation.phoneNumber, next);
      const key = contactKey(conversation.phoneNumber);
      setItems((prev) =>
        prev.map((item) => (contactKey(item.phoneNumber) === key ? { ...item, label: saved.label || null } : item)),
      );
    } catch {
      setActionError(true);
    }
  }

  const visibleItems = hideInternal ? items.filter((item) => !item.internal) : items;

  return (
    <div className="flex flex-col gap-4">
      <ConversationFilters initial={filters} onChange={setFilters} />
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input type="checkbox" checked={hideInternal} onChange={(event) => setHideInternal(event.target.checked)} />
        Ocultar números internos (equipo y pruebas)
      </label>
      {actionError && <p className="text-sm text-destructive">No se pudo actualizar el número. Intenta de nuevo.</p>}
      {isLoading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Cargando conversaciones...</p>
      ) : (
        <>
          <ConversationsTable
            agentKey={agentKey}
            items={visibleItems}
            onToggleInternal={toggleInternal}
            onEditLabel={editLabel}
          />
          {cursor && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={loadMore}>
                Cargar más
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
