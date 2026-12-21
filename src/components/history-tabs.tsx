"use client";

import { useEffect, useState } from "react";
import { Tabs } from "@/components/ui/tabs";

export function HistoryTabs({
  children,
  className,
  initialValue,
  queryKey,
}: {
  children: React.ReactNode;
  className?: string;
  initialValue: string;
  queryKey: string;
}) {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    function restoreFromHistory() {
      const nextValue = new URL(window.location.href).searchParams.get(queryKey);
      setValue(nextValue || initialValue);
    }

    window.addEventListener("popstate", restoreFromHistory);
    return () => window.removeEventListener("popstate", restoreFromHistory);
  }, [initialValue, queryKey]);

  function selectTab(nextValue: string) {
    if (nextValue === value) return;
    const url = new URL(window.location.href);
    url.searchParams.set(queryKey, nextValue);
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
    setValue(nextValue);
  }

  return <Tabs className={className} value={value} onValueChange={selectTab}>{children}</Tabs>;
}
