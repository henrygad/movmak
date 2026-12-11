"use client";

import { useEffect, useRef, useState } from "react";

type LiveState = "connecting" | "live" | "updated" | "reconnecting";

export function AdminLiveIndicator() {
  const [state, setState] = useState<LiveState>("connecting");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const onStatus = (event: Event) => {
      const status = (event as CustomEvent<string>).detail;
      setState(status === "SUBSCRIBED" ? "live" : "reconnecting");
    };
    const onUpdate = () => {
      setState("updated");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("live"), 2200);
    };
    window.addEventListener("movmak:realtime-status", onStatus);
    window.addEventListener("movmak:realtime-update", onUpdate);
    return () => {
      window.removeEventListener("movmak:realtime-status", onStatus);
      window.removeEventListener("movmak:realtime-update", onUpdate);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const label = state === "updated" ? "Updated" : state === "reconnecting" ? "Reconnecting" : state === "connecting" ? "Connecting" : "Live";
  return <span className="admin-live" data-state={state} role="status"><i />{label}</span>;
}
