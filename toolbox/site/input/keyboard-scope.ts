interface ScopeSource {
  capture(doc: Document): (() => boolean) | null;
  read(doc: Document): Promise<string | null>;
  watch(doc: Document, changed: () => void): () => void;
}

interface Observer {
  changed(): void;
  error(error: unknown): void;
}

interface Profile {
  proof: { id: string; valid: () => boolean } | null;
  observers: Set<Observer>;
  stop(): void;
}

const profiles = new WeakMap<Document, Profile>();

/** 输入和发送保护可以单独关闭。只要任一功能还在，同一文档共用一份身份观察。 */
export function watchKeyboardAccount(
  doc: Document,
  source: ScopeSource,
  observer: Observer,
): () => void {
  let profile = profiles.get(doc);
  if (!profile) {
    const created: Profile = { proof: null, observers: new Set(), stop() {} };
    let generation = 0;
    const sync = async () => {
      const now = ++generation;
      created.proof = null;
      const valid = source.capture(doc);
      if (!valid) return;
      try {
        const id = await source.read(doc);
        if (now !== generation || !id || !valid() || !/^[a-f\d]{64}$/i.test(id)) return;
        created.proof = { id, valid };
        for (const subscriber of created.observers) subscriber.changed();
      } catch (error) {
        if (now === generation) for (const subscriber of created.observers) subscriber.error(error);
      }
    };
    const end = source.watch(doc, () => {
      void sync();
    });
    created.stop = () => {
      ++generation;
      end();
      created.proof = null;
    };
    profiles.set(doc, created);
    profile = created;
    void sync();
  }
  const current = profile;
  current.observers.add(observer);
  if (current.proof?.valid()) observer.changed();
  return () => {
    current.observers.delete(observer);
    if (!current.observers.size) {
      current.stop();
      profiles.delete(doc);
    }
  };
}

/** 身份属性可能刚刚改变而 MutationObserver 还没运行。每次拿绑定时同步核对，以免跨账户代发。 */
export function verifiedKeyboardScope(doc: Document): string | null {
  const proof = profiles.get(doc)?.proof;
  return proof?.valid() ? proof.id : null;
}
