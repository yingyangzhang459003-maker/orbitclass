type RealtimeEvent = {
  version: number;
  kind: "session" | "classroom" | "points" | "roster" | "schedule" | "quiz" | "settings";
  classroomId?: string;
  studentId?: string;
  quizId?: string;
};

type Listener = (event: RealtimeEvent) => void;

const globalForRealtime = globalThis as unknown as {
  orbitRealtimeVersion?: number;
  orbitRealtimeListeners?: Map<string, Set<Listener>>;
};

function getListenerMap(): Map<string, Set<Listener>> {
  if (!globalForRealtime.orbitRealtimeListeners) {
    globalForRealtime.orbitRealtimeListeners = new Map();
  }
  return globalForRealtime.orbitRealtimeListeners;
}

export function getRealtimeVersion(): number {
  return globalForRealtime.orbitRealtimeVersion ?? 1;
}

export function emitRealtimeRefresh(
  institutionId: string,
  payload: Omit<RealtimeEvent, "version">,
): number {
  const nextVersion = (globalForRealtime.orbitRealtimeVersion ?? 1) + 1;
  globalForRealtime.orbitRealtimeVersion = nextVersion;
  const event: RealtimeEvent = { version: nextVersion, ...payload };
  const listeners = getListenerMap().get(institutionId);
  if (listeners) {
    for (const fn of listeners) {
      try {
        fn(event);
      } catch {
        // Isolate subscriber exceptions
      }
    }
  }
  return nextVersion;
}

export function subscribeRealtime(institutionId: string, listener: Listener): () => void {
  const map = getListenerMap();
  let set = map.get(institutionId);
  if (!set) {
    set = new Set();
    map.set(institutionId, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      map.delete(institutionId);
    }
  };
}
