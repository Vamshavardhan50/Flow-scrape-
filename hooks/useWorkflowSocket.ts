"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  WorkflowSocketClient,
  WsEvent,
  WsEventType,
  ExecutionStatusPayload,
  ExecutionPhasePayload,
  ExecutionLogPayload,
  getWorkflowSocketClient,
} from "@/lib/websocket";

export type SocketStatus = "connecting" | "connected" | "disconnected";

/**
 * Provides access to the shared WorkflowSocketClient.
 * Automatically connects on mount and disconnects on unmount.
 */
export function useWorkflowSocket() {
  const [status, setStatus] = useState<SocketStatus>("disconnected");
  const clientRef = useRef<WorkflowSocketClient | null>(null);

  useEffect(() => {
    const client = getWorkflowSocketClient({
      onOpen: () => setStatus("connected"),
      onClose: () => setStatus("disconnected"),
    });
    clientRef.current = client;
    setStatus("connecting");
    client.connect();

    return () => {
      // Do NOT disconnect on unmount — the client is a singleton.
      // Individual screens should call client.disconnect() only when app backgrounds.
    };
  }, []);

  const subscribe = useCallback(
    <T = unknown>(
      type: WsEventType | "*",
      handler: (event: WsEvent<T>) => void,
    ) => {
      return clientRef.current?.on<T>(type, handler) ?? (() => {});
    },
    [],
  );

  const send = useCallback((data: unknown) => {
    clientRef.current?.send(data);
  }, []);

  return { status, subscribe, send, client: clientRef.current };
}

/**
 * Subscribe to live updates for a specific execution.
 * Returns the latest status, phase events, and log lines.
 */
export function useExecutionSocket(executionId: string | null) {
  const { subscribe, send, status } = useWorkflowSocket();
  const [executionStatus, setExecutionStatus] = useState<string | null>(null);
  const [phases, setPhases] = useState<ExecutionPhasePayload[]>([]);
  const [logs, setLogs] = useState<ExecutionLogPayload[]>([]);

  useEffect(() => {
    if (!executionId) return;

    // Tell the server we want updates for this execution
    send({ action: "subscribe_execution", executionId });

    const unsubs = [
      subscribe<ExecutionStatusPayload>("execution:started", (e) => {
        if (e.payload.executionId === executionId)
          setExecutionStatus(e.payload.status);
      }),
      subscribe<ExecutionPhasePayload>("execution:phase_started", (e) => {
        if (e.payload.executionId !== executionId) return;
        setPhases((prev) => [...prev, e.payload]);
      }),
      subscribe<ExecutionPhasePayload>("execution:phase_completed", (e) => {
        if (e.payload.executionId !== executionId) return;
        setPhases((prev) =>
          prev.map((p) =>
            p.phaseId === e.payload.phaseId ? { ...p, ...e.payload } : p,
          ),
        );
      }),
      subscribe<ExecutionLogPayload>("execution:log", (e) => {
        if (e.payload.executionId !== executionId) return;
        setLogs((prev) => [...prev, e.payload]);
      }),
      subscribe<ExecutionStatusPayload>("execution:completed", (e) => {
        if (e.payload.executionId === executionId)
          setExecutionStatus("COMPLETED");
      }),
      subscribe<ExecutionStatusPayload>("execution:failed", (e) => {
        if (e.payload.executionId === executionId)
          setExecutionStatus("FAILED");
      }),
    ];

    return () => {
      unsubs.forEach((u) => u());
      send({ action: "unsubscribe_execution", executionId });
    };
  }, [executionId, subscribe, send]);

  return { executionStatus, phases, logs, socketStatus: status };
}

/**
 * Listen for new notifications via WebSocket.
 */
export function useNotificationSocket(
  onNewNotification: (payload: unknown) => void,
) {
  const { subscribe } = useWorkflowSocket();

  useEffect(() => {
    const unsub = subscribe("notification:new", (e) => {
      onNewNotification(e.payload);
    });
    return unsub;
  }, [subscribe, onNewNotification]);
}
