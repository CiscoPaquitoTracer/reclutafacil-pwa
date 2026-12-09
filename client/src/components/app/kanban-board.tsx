import { useState } from "react";
import { Link } from "react-router";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CalendarClock, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/dates";
import { useAction } from "@/lib/mutations";
import { PIPELINE, STAGE_META } from "@/lib/stages";
import type { PipelineCard, Stage } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";
import { PersonAvatar, StageBadge } from "./bits";

/** En teléfono las columnas se deslizan de lado (una por pantalla); desde md se acomodan en cuadrícula. */
const BOARD =
  "-mx-4 flex items-start snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:items-stretch md:snap-none md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-4";
const COLUMN = "flex min-h-48 w-[85%] max-w-80 shrink-0 snap-start flex-col gap-3 rounded-xl border p-3 md:w-auto md:max-w-none";

export function KanbanBoard({ cards, readOnly = false }: { cards: PipelineCard[]; readOnly?: boolean }) {
  // Cambios optimistas: la tarjeta se mueve al instante y se confirma con la API.
  const [pendingMoves, setPendingMoves] = useState<Record<number, Stage>>({});
  const [activeId, setActiveId] = useState<number | null>(null);
  const online = useOnline();
  const moveAction = useAction((m: { id: number; stage: Stage }) => api.send("PATCH", `/candidates/${m.id}/stage`, { stage: m.stage }), {
    successMessage: "",
  });

  const optimistic = cards
    .map((c) => (pendingMoves[c.id] ? { ...c, stage: pendingMoves[c.id] } : c))
    .filter((c) => c.stage !== "descartado");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  );

  function move(id: number, stage: Stage) {
    const card = optimistic.find((c) => c.id === id);
    if (!card || card.stage === stage) return;
    if (!online) {
      toast.error("Sin conexión: no se pueden mover candidatos.");
      return;
    }
    setPendingMoves((m) => ({ ...m, [id]: stage }));
    moveAction.mutate(
      { id, stage },
      {
        onSuccess: () => {
          if (stage === "descartado") toast.success(`${card.name} se movió al historial`);
        },
        onSettled: () =>
          setPendingMoves((m) => {
            const { [id]: _, ...rest } = m;
            return rest;
          }),
      },
    );
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    if (e.over) move(Number(e.active.id), e.over.id as Stage);
  }

  const active = optimistic.find((c) => c.id === activeId);

  // Jefe de área (o sin conexión): solo consulta el tablero, sin arrastrar ni mover tarjetas.
  if (readOnly || !online) {
    return (
      <div className={BOARD}>
        {PIPELINE.map((stage) => {
          const meta = STAGE_META[stage];
          const list = optimistic.filter((c) => c.stage === stage);
          return (
            <section key={stage} aria-label={meta.label} className={cn(COLUMN, meta.column)}>
              <ColumnHeader stage={stage} count={list.length} />
              {list.map((c) => (
                <CardBody key={c.id} card={c} className="cursor-default active:cursor-default" />
              ))}
              {list.length === 0 && <EmptyColumn text="Sin candidatos" />}
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={(e) => setActiveId(Number(e.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        screenReaderInstructions: {
          draggable: "Presiona espacio para tomar la tarjeta, flechas para moverla y espacio para soltarla.",
        },
      }}
    >
      <div className={BOARD}>
        {PIPELINE.map((stage) => (
          <Column key={stage} stage={stage} cards={optimistic.filter((c) => c.stage === stage)} onMove={move} />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {active ? <CardBody card={active} className="rotate-1 shadow-lg ring-2 ring-primary/40" /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function ColumnHeader({ stage, count }: { stage: Stage; count: number }) {
  const meta = STAGE_META[stage];
  return (
    <header className="flex items-center justify-between px-1">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <span className={cn("size-2 rounded-full", meta.dot)} />
        {meta.label}
      </h3>
      <span className="rounded-md bg-background px-2 py-0.5 text-xs font-semibold tabular-nums shadow-xs">{count}</span>
    </header>
  );
}

const EmptyColumn = ({ text }: { text: string }) => (
  <p className="rounded-lg border border-dashed border-foreground/10 p-4 text-center text-xs text-muted-foreground">{text}</p>
);

function Column({ stage, cards, onMove }: { stage: Stage; cards: PipelineCard[]; onMove: (id: number, s: Stage) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const meta = STAGE_META[stage];
  return (
    <section ref={setNodeRef} aria-label={meta.label} className={cn(COLUMN, "transition-colors", meta.column, isOver && "ring-2 ring-primary/50")}>
      <ColumnHeader stage={stage} count={cards.length} />
      {cards.map((c) => (
        <DraggableCard key={c.id} card={c} onMove={onMove} />
      ))}
      {cards.length === 0 && <EmptyColumn text="Arrastra aquí" />}
    </section>
  );
}

function DraggableCard({ card, onMove }: { card: PipelineCard; onMove: (id: number, s: Stage) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: card.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={cn("touch-manipulation", isDragging && "opacity-40")}>
      <CardBody card={card} onMove={onMove} />
    </div>
  );
}

function CardBody({ card, onMove, className }: { card: PipelineCard; onMove?: (id: number, s: Stage) => void; className?: string }) {
  return (
    <article className={cn("cursor-grab rounded-lg border bg-card p-3 shadow-xs active:cursor-grabbing", className)}>
      <div className="flex items-start gap-3">
        <PersonAvatar name={card.name} />
        <div className="min-w-0 flex-1 space-y-0.5 text-xs text-muted-foreground">
          <Link
            to={`/candidatos/${card.id}`}
            className="block truncate text-sm font-semibold text-foreground hover:underline"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {card.name}
          </Link>
          <div>Folio: {card.folio}</div>
          <div className="truncate">Puesto: {card.vacancy}</div>
          <div className="truncate">
            Reclutador:{" "}
            {card.assignee ? <span className="font-medium text-foreground">{card.assignee}</span> : <span className="italic">Sin asignar</span>}
          </div>
          {card.nextInterview ? (
            <div className="flex items-center gap-1 font-medium text-violet-700">
              <CalendarClock className="size-3" />
              {fmtDateTime(card.nextInterview)}
            </div>
          ) : (
            <div>Fecha: {fmtDate(card.appliedAt)}</div>
          )}
        </div>
        {onMove && <CardMenu card={card} onMove={onMove} />}
      </div>
      <StageBadge stage={card.stage} className="mt-2" />
    </article>
  );
}

function CardMenu({ card, onMove }: { card: PipelineCard; onMove: (id: number, s: Stage) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Acciones para ${card.name}`}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="-mt-1 -mr-1 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mover a</DropdownMenuLabel>
          {PIPELINE.filter((s) => s !== card.stage).map((s) => (
            <DropdownMenuItem key={s} onClick={() => onMove(card.id, s)}>
              <span className={cn("size-2 rounded-full", STAGE_META[s].dot)} />
              {STAGE_META[s].short}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onMove(card.id, "descartado")}>
          No seleccionado (historial)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
