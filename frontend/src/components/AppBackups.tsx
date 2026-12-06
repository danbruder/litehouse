import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { History } from "lucide-react";
import { api, type AppBackup, type AppDetailSummary } from "../lib/api";
import { absoluteTime, formatBytes, relativeTime } from "../lib/format";
import { Button } from "./Button";
import { ErrorNote } from "./ErrorNote";
import { Hint, Muted, Section } from "./ui";

// Backup dates are UTC calendar days (YYYY-MM-DD). Format them as written,
// not through the local time zone, so "2026-12-05" never shows as Dec 4.
function formatDay(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: new Date().getUTCFullYear() === y ? undefined : "numeric",
    timeZone: "UTC",
  });
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The confirm panel under a chosen backup: says exactly what happens. */
function ConfirmRollback({
  app,
  backup,
  pending,
  onConfirm,
  onCancel,
}: {
  app: AppDetailSummary;
  backup: AppBackup;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isToday = backup.date === todayUtc();
  const stopped = app.state === "stopped";
  return (
    <div className="border-0 border-t border-solid border-bad bg-paper-2 px-4 py-4 md:px-5">
      <p className="m-0 text-sm font-semibold text-ink">Roll {app.name} back to {formatDay(backup.date)}?</p>
      <ul className="m-0 mt-2 list-disc space-y-1 pl-5 text-xs text-ink-2">
        <li>
          Everything in <code>/data</code> is replaced with this backup.
          {!isToday && " The current data is saved as today's backup first, so you can roll forward again."}
        </li>
        {isToday && <li className="text-bad">This is today's backup, so no copy of the current data is kept.</li>}
        <li>{stopped ? "The app is stopped and stays stopped." : "The app is down for a moment while its data is swapped."}</li>
        <li>
          Files in <code>/data/blobs</code> are left as they are.
        </li>
      </ul>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
        <Button size="md" variant="danger" disabled={pending} onClick={onConfirm}>
          <History size={14} /> {pending ? "rolling back…" : "roll back"}
        </Button>
        <Button size="md" variant="ghost" disabled={pending} onClick={onCancel}>
          cancel
        </Button>
      </div>
      {pending && <Hint>Downloading the backup and swapping data. This can take a minute; keep this page open.</Hint>}
    </div>
  );
}

export function AppBackups({ app }: { app: AppDetailSummary }) {
  const qc = useQueryClient();
  const name = app.name;
  const { data: backups, error, isLoading, refetch } = useQuery({
    queryKey: ["app-backups", name],
    queryFn: () => api.appBackups(name),
  });
  const [chosen, setChosen] = useState<string | null>(null);

  const rollback = useMutation({
    mutationFn: (date: string) => api.rollback(name, date),
    onSuccess: (r) => {
      toast.success(`${name} rolled back to ${formatDay(r.restored_date)}`, {
        description: r.safety_backup_date
          ? `The data from before is saved as the ${formatDay(r.safety_backup_date)} backup.`
          : r.started
            ? undefined
            : "The app is stopped. Start it to use the restored data.",
      });
      setChosen(null);
      qc.invalidateQueries({ queryKey: ["app-backups", name] });
      qc.invalidateQueries({ queryKey: ["app-summary", name] });
      qc.invalidateQueries({ queryKey: ["apps-summary"] });
      qc.invalidateQueries({ queryKey: ["backups-catalog"] });
    },
    onError: (err: Error) => toast.error("Rollback failed", { description: err.message }),
  });

  const today = todayUtc();

  return (
    <Section title="Backups" flush>
      {error ? (
        <div className="px-4 py-3 md:px-5">
          <ErrorNote error={error} what="backups" onRetry={() => refetch()} />
          {/S3 backup configuration is not set/.test(error instanceof Error ? error.message : "") && (
            <Hint>
              Set up S3 on the <Link to="/settings">Settings</Link> page to start daily backups.
            </Hint>
          )}
        </div>
      ) : isLoading || !backups ? (
        <Muted className="px-4 py-4">loading…</Muted>
      ) : backups.length === 0 ? (
        <Muted className="px-4 py-4">No backups yet. The first one runs within a day of the app's first deploy.</Muted>
      ) : (
        <ul className="m-0 list-none p-0">
          {backups.map((b, i) => {
            const open = chosen === b.date;
            return (
              <li key={b.key} className="border-0 border-b border-solid border-rule last:border-b-0">
                <div className="flex min-h-[56px] items-center justify-between gap-3 px-4 py-2 md:px-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-ink">{formatDay(b.date)}</span>
                      {b.date === today && (
                        <span className="border border-solid border-rule px-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                          today
                        </span>
                      )}
                      {i === 0 && b.date !== today && (
                        <span className="border border-solid border-rule px-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-3">
                          latest
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-3">
                      {formatBytes(b.size_bytes)}
                      {b.last_modified && (
                        <span title={absoluteTime(b.last_modified)}> · taken {relativeTime(b.last_modified)}</span>
                      )}
                    </div>
                  </div>
                  {!open && (
                    <Button
                      variant="outline"
                      disabled={rollback.isPending}
                      onClick={() => setChosen(b.date)}
                      aria-label={`Roll back to ${b.date}`}
                    >
                      <History size={13} /> restore
                    </Button>
                  )}
                </div>
                {open && (
                  <ConfirmRollback
                    app={app}
                    backup={b}
                    pending={rollback.isPending}
                    onConfirm={() => rollback.mutate(b.date)}
                    onCancel={() => setChosen(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="border-0 border-t border-solid border-rule px-4 pb-4 md:px-5">
        <Hint>Snapshots of /data taken daily (UTC) and kept for 14 days.</Hint>
      </div>
    </Section>
  );
}
