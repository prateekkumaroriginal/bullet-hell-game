const MAX_SPAWNS_PER_FRAME = 48;

type EventSource = {
  row: { count?: number; startTimeMs?: number; intervalMs?: number };
  spawn: () => boolean;
};

export function schedule(sources: EventSource[]) {
  const rows = sources.map(({ row, spawn }) => ({
    spawn, next: row.startTimeMs ?? 0, interval: row.intervalMs ?? 0, remaining: row.count ?? 1
  }));
  return (elapsed: number) => {
    let budget = MAX_SPAWNS_PER_FRAME;
    for (const row of rows) {
      while (row.remaining && row.next <= elapsed && budget > 0) {
        if (!row.spawn()) break;
        row.remaining--;
        row.next += row.interval;
        budget--;
      }
    }
  };
}
