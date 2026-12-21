export interface LogEntry {
  readonly time: number;
  readonly kind: 'error' | 'diagnosis';
  readonly area: string;
  readonly feature: string;
  readonly message: string;
  readonly ok: boolean | null;
}

// 大量官网状态变化不能挤掉上一次真实异常；两类记录各保留最近的一段。
const LIMIT = { error: 40, diagnosis: 60 };

export function errorText(error: unknown): string {
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : String(error);
}

/** 仅本标签页的内存记录。最新体检独立于历史，其他项目产生新记录时不会把它挤掉。 */
export function createJournal(changed: () => void, now = Date.now) {
  const history: LogEntry[] = [];
  const latest = new Map<string, LogEntry>();
  const counts = { error: 0, diagnosis: 0 };

  function remember(entry: LogEntry): void {
    history.unshift(entry);
    counts[entry.kind]++;
    if (counts[entry.kind] > LIMIT[entry.kind]) {
      const oldest = history.findLastIndex((record) => record.kind === entry.kind);
      history.splice(oldest, 1);
      counts[entry.kind]--;
    }
    changed();
  }

  function diagnose(feature: string, area: string, ok: boolean | null, message: string): void {
    const key = JSON.stringify([feature, area]);
    const previous = latest.get(key);
    const entry: LogEntry = {
      time: now(),
      kind: 'diagnosis',
      feature,
      area,
      message,
      ok,
    };
    latest.delete(key);
    latest.set(key, entry);
    // 流式输出可能连续确认同一个状态。保留最近观察时间，历史只列真正的状态或原因变化。
    if (previous && previous.ok === ok && previous.message === message) return;
    remember(entry);
  }

  return {
    diagnose,
    report(feature: string, area: string, message: string) {
      remember({
        time: now(),
        kind: 'error',
        feature,
        area,
        message,
        ok: false,
      });
    },
    log: (): readonly LogEntry[] => [...history],
    diagnostics: (): readonly LogEntry[] => [...latest.values()].reverse(),
  };
}

export type Journal = ReturnType<typeof createJournal>;
