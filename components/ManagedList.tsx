import { useEffect, useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import DiscardDialog from "./DiscardDialog";
import { SettingsGroup } from "./SettingsPanel";

const NEW = Symbol("new");

/** Small labels after an entry's title. */
const tagStyles: Record<string, string> = {
  Default: "bg-primary/10 text-primary",
  "Needs fixing": "bg-destructive/10 text-destructive",
};

export interface ManagedListProps<T> {
  items: T[];
  itemKey: (item: T) => string;
  title: (item: T) => ReactNode;
  summary?: (item: T) => ReactNode;
  tags?: (item: T) => string[];
  /** Extra buttons shown before Edit. */
  actions?: (item: T) => ReactNode;
  /**
   * The editor for an entry, or for a new one when `item` is undefined. It
   * calls `setDirty` with whether it holds typed changes (see `useReportDirty`).
   */
  renderEditor: (
    item: T | undefined,
    close: () => void,
    setDirty: (dirty: boolean) => void
  ) => ReactNode;
  onDelete: (item: T) => void;
  /** Accessible name for an entry's buttons, e.g. its label. */
  itemName: (item: T) => string;
  addLabel: string;
  emptyText: string;
}

/** Tells the list whether an editor holds typed changes, until it closes. */
export function useReportDirty(
  dirty: boolean,
  setDirty: (dirty: boolean) => void
) {
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);
}

/**
 * The standard way to manage data the user typed in: one row per entry,
 * Edit opens an editor in place, Delete, and an Add button below. One
 * editor is open at a time; opening another asks before discarding changes.
 */
export default function ManagedList<T>({
  items,
  itemKey,
  title,
  summary,
  tags,
  actions,
  renderEditor,
  onDelete,
  itemName,
  addLabel,
  emptyText,
}: ManagedListProps<T>) {
  const [editing, setEditing] = useState<string | typeof NEW>();
  const close = () => setEditing(undefined);
  const [dirty, setDirty] = useState(false);
  /** What to open once the user agrees to discard the typed changes. */
  const [next, setNext] = useState<string | typeof NEW>();
  const open = (key: string | typeof NEW) =>
    dirty ? setNext(key) : setEditing(key);

  return (
    <div className="grid gap-2">
      <SettingsGroup>
        {items.length === 0 && editing !== NEW && (
          <p className="text-muted-foreground px-4 py-3 text-sm">{emptyText}</p>
        )}
        {items.map((item) => {
          const key = itemKey(item);
          if (editing === key)
            return <div key={key}>{renderEditor(item, close, setDirty)}</div>;
          const name = itemName(item);
          return (
            <div
              key={key}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3"
            >
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-card-foreground flex flex-wrap items-center gap-2 text-[0.9375rem] font-medium">
                  {title(item)}
                  {tags?.(item).map((tag) => (
                    <span
                      key={tag}
                      className={cn(
                        "rounded px-1.5 py-0.5 text-xs font-medium",
                        tagStyles[tag] ?? "bg-muted text-muted-foreground"
                      )}
                    >
                      {tag}
                    </span>
                  ))}
                </p>
                {summary && (
                  <p className="text-muted-foreground text-sm">
                    {summary(item)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {actions?.(item)}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => open(key)}
                  aria-label={`Edit ${name}`}
                >
                  <Pencil /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    if (editing === key) close();
                    onDelete(item);
                  }}
                  aria-label={`Delete ${name}`}
                  title="Delete"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          );
        })}
        {editing === NEW && renderEditor(undefined, close, setDirty)}
      </SettingsGroup>
      {editing !== NEW && (
        <div>
          <Button variant="outline" size="sm" onClick={() => open(NEW)}>
            <Plus /> {addLabel}
          </Button>
        </div>
      )}
      <DiscardDialog
        open={next !== undefined}
        onKeep={() => setNext(undefined)}
        onDiscard={() => {
          setEditing(next);
          setNext(undefined);
        }}
      />
    </div>
  );
}
