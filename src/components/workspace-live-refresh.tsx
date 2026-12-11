"use client";

import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const REFRESH_DEBOUNCE_MS = 300;
const FALLBACK_REFRESH_MS = 60_000;

export function WorkspaceLiveRefresh() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => {
      window.dispatchEvent(new CustomEvent("movmak:realtime-update"));
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        startTransition(() => router.refresh());
      }, REFRESH_DEBOUNCE_MS);
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    const channel = supabase
      .channel(`workspace-live-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "organization_live_state",
        },
        refresh,
      )
      .subscribe((status) => {
        window.dispatchEvent(new CustomEvent("movmak:realtime-status", { detail: status }));
      });

    const fallbackTimer = setInterval(refreshWhenVisible, FALLBACK_REFRESH_MS);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      clearInterval(fallbackTimer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, [router, supabase]);

  return null;
}
