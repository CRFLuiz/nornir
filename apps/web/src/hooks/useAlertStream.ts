import { useEffect, useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

interface AlertEvent {
  type: "connected" | "new_alert";
  alert?: {
    id: string;
    type: string;
    title: string;
    message: string;
    priority: string;
    createdAt: string;
  };
}

export function useAlertStream(token: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const queryClient = useQueryClient();

  const connect = useCallback(() => {
    if (!token) return;

    const es = new EventSource("/api/alerts/stream", {
      withCredentials: true,
    });

    es.onmessage = (event) => {
      try {
        const data: AlertEvent = JSON.parse(event.data);

        if (data.type === "connected") {
          setIsConnected(true);
        } else if (data.type === "new_alert") {
          queryClient.invalidateQueries({ queryKey: ["alerts"] });
          queryClient.invalidateQueries({ queryKey: ["alert-count"] });
        }
      } catch (e) {
        console.error("Failed to parse SSE event:", e);
      }
    };

    es.onerror = () => {
      setIsConnected(false);
      es.close();
      setTimeout(connect, 3000);
    };

    eventSourceRef.current = es;

    return () => {
      es.close();
      setIsConnected(false);
    };
  }, [token, queryClient]);

  useEffect(() => {
    const cleanup = connect();
    return cleanup;
  }, [connect]);

  return { isConnected };
}