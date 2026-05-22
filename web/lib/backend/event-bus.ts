export type BackendEventName =
  | "workflow-generation-started"
  | "workflow-generation-node"
  | "workflow-generation-completed"
  | "execution-queued"
  | "execution-started"
  | "execution-phase-started"
  | "execution-phase-completed"
  | "execution-phase-failed"
  | "execution-log"
  | "execution-completed"
  | "execution-failed";

export type BackendEventPayload = {
  [key: string]: unknown;
  executionId?: string;
  workflowId?: string;
  userId?: string;
  requestId?: string;
  timestamp?: string;
};

type Listener = (payload: BackendEventPayload) => void;

class BackendEventBus {
  private readonly listeners = new Map<BackendEventName, Set<Listener>>();

  emit(event: BackendEventName, payload: BackendEventPayload) {
    const listeners = this.listeners.get(event);
    if (!listeners || listeners.size === 0) {
      return;
    }

    listeners.forEach((listener) => {
      try {
        listener(payload);
      } catch {
        // Keep the event bus resilient; listeners are isolated.
      }
    });
  }

  on(
    event: BackendEventName,
    listener: (payload: BackendEventPayload) => void,
  ) {
    const listeners = this.listeners.get(event) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(event, listeners);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listeners.delete(event);
      }
    };
  }

  once(
    event: BackendEventName,
    listener: (payload: BackendEventPayload) => void,
  ) {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe();
      listener(payload);
    });

    return unsubscribe;
  }
}

const globalForBus = globalThis as unknown as {
  __flowScrapeEventBus?: BackendEventBus;
};

export const backendEventBus =
  globalForBus.__flowScrapeEventBus ?? new BackendEventBus();

if (!globalForBus.__flowScrapeEventBus) {
  globalForBus.__flowScrapeEventBus = backendEventBus;
}
