/**
 * WebSocket client with automatic reconnection and event subscription.
 * Connects to the WS server and broadcasts typed execution events.
 */

export type WsEventType =
  | "execution:started"
  | "execution:phase_started"
  | "execution:phase_completed"
  | "execution:log"
  | "execution:completed"
  | "execution:failed"
  | "change_detection:triggered"
  | "notification:new";

export interface WsEvent<T = unknown> {
  type: WsEventType;
  payload: T;
}

export interface ExecutionPhasePayload {
  executionId: string;
  phaseId: string;
  phaseName: string;
  status: string;
  creditsConsumed?: number;
}

export interface ExecutionLogPayload {
  executionId: string;
  phaseId: string;
  message: string;
  level: "info" | "error";
  timestamp: string;
}

export interface ExecutionStatusPayload {
  executionId: string;
  workflowId: string;
  status: string;
  creditsConsumed?: number;
  completedAt?: string;
}

type EventHandler<T = unknown> = (event: WsEvent<T>) => void;

const DEFAULT_RECONNECT_DELAYS = [1000, 2000, 4000, 8000, 16000];

interface WorkflowSocketOptions {
  url?: string;
  token?: string;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (e: Event) => void;
}

export class WorkflowSocketClient {
  private ws: WebSocket | null = null;
  private handlers = new Map<WsEventType | "*", Set<EventHandler>>();
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private intentionallyClosed = false;
  private url: string;
  private token?: string;
  private options: WorkflowSocketOptions;

  constructor(options: WorkflowSocketOptions = {}) {
    this.url =
      options.url ??
      (typeof window !== "undefined"
        ? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/api/ws`
        : "ws://localhost:3001");
    this.token = options.token;
    this.options = options;
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return;
    this.intentionallyClosed = false;

    try {
      const url = this.token ? `${this.url}?token=${this.token}` : this.url;
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.reconnectAttempt = 0;
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        this.options.onOpen?.();
      };

      this.ws.onmessage = (e: MessageEvent) => {
        try {
          const event: WsEvent = JSON.parse(e.data as string);
          this.dispatch(event);
        } catch {
          // Ignore malformed frames
        }
      };

      this.ws.onerror = (e) => {
        this.options.onError?.(e);
      };

      this.ws.onclose = () => {
        this.options.onClose?.();
        if (!this.intentionallyClosed) {
          this.scheduleReconnect();
        }
      };
    } catch {
      // WebSocket constructor can throw in environments that don't support it
    }
  }

  private scheduleReconnect() {
    const delay =
      DEFAULT_RECONNECT_DELAYS[
        Math.min(this.reconnectAttempt, DEFAULT_RECONNECT_DELAYS.length - 1)
      ];
    this.reconnectAttempt++;
    this.reconnectTimer = setTimeout(() => this.connect(), delay);
  }

  disconnect() {
    this.intentionallyClosed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  /** Subscribe to a specific event type (or "*" for all). Returns unsubscribe fn. */
  on<T = unknown>(
    type: WsEventType | "*",
    handler: EventHandler<T>,
  ): () => void {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(handler as EventHandler);
    return () => this.off(type, handler as EventHandler);
  }

  off(type: WsEventType | "*", handler: EventHandler) {
    this.handlers.get(type)?.delete(handler);
  }

  /** Send a message to the server (e.g. subscribe to a specific execution). */
  send(data: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  get isConnected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  get readyState() {
    return this.ws?.readyState ?? WebSocket.CLOSED;
  }

  private dispatch(event: WsEvent) {
    this.handlers.get(event.type)?.forEach((h) => h(event));
    this.handlers.get("*")?.forEach((h) => h(event));
  }
}

// Singleton client (lazily created on the browser)
let _client: WorkflowSocketClient | null = null;

export function getWorkflowSocketClient(
  options?: WorkflowSocketOptions,
): WorkflowSocketClient {
  if (typeof window === "undefined")
    return new WorkflowSocketClient(options); // SSR stub
  if (!_client) _client = new WorkflowSocketClient(options);
  return _client;
}
