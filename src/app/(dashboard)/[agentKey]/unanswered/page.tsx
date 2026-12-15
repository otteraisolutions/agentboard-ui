"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DateRangeFilter, presetToRange } from "@/components/shared/DateRangeFilter";
import { unansweredApi } from "@/lib/api/unanswered";
import { UnansweredReport } from "@/lib/types/unanswered";

const CATEGORY_LABEL: Record<string, string> = {
  sin_informacion: "Sin información",
  fuera_de_alcance: "Fuera de alcance",
};

export default function UnansweredPage({ params }: { params: Promise<{ agentKey: string }> }) {
  const { agentKey } = use(params);
  const [preset, setPreset] = useState("30d");
  const [report, setReport] = useState<UnansweredReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setIsLoading(true);
      setFailed(false);
      unansweredApi
        .get(agentKey, presetToRange(preset))
        .then((data) => {
          if (!cancelled) setReport(data);
        })
        .catch(() => {
          if (!cancelled) setFailed(true);
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [agentKey, preset]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Preguntas a las que el asistente respondió que no tenía la información. Sirven para saber qué contenido
          falta en la base de conocimiento. Se detectan por el texto de la respuesta, así que puede haber alguna
          que no corresponda.
        </p>
        <DateRangeFilter value={preset} onChange={setPreset} />
      </div>

      {isLoading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Buscando preguntas sin respuesta...</p>
      ) : failed || !report ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No se pudo cargar la lista. Intenta de nuevo.</p>
      ) : (
        <>
          {report.truncated && (
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Hay muchos mensajes y solo se revisó una parte. Reduce el periodo para ver todo.
            </p>
          )}
          {report.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No hay preguntas sin respuesta en este periodo ({report.scannedMessages} mensajes revisados).
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-card p-2 shadow-clay">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pregunta</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Veces</TableHead>
                    <TableHead>Última vez</TableHead>
                    <TableHead className="text-right">Conversación</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.items.map((item) => (
                    <TableRow key={`${item.category}-${item.question}`}>
                      <TableCell className="max-w-xl whitespace-normal">
                        <p className="font-medium">{item.question}</p>
                        {item.answerSnippet && (
                          <p className="mt-1 text-xs text-muted-foreground">{item.answerSnippet}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{CATEGORY_LABEL[item.category] ?? item.category}</Badge>
                      </TableCell>
                      <TableCell>{item.times}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(item.lastAskedAt)}</TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button
                            variant="secondary"
                            size="icon-sm"
                            aria-label="Ver conversación"
                            title="Ver conversación"
                            disabled={!item.conversationId}
                            nativeButton={!item.conversationId}
                            render={
                              item.conversationId ? (
                                <Link href={`/${agentKey}/conversations/${item.conversationId}`} />
                              ) : undefined
                            }
                          >
                            <MessageSquareText className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
