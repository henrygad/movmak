"use client";

import { Toast } from "radix-ui";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Notice = { id: number; message: string; kind: "success" | "error" };
type ActionToastDetail = { message: string; kind?: "success" | "error" };

export function announceActionToast(message: string, kind: "success" | "error" = "success") {
  window.dispatchEvent(new CustomEvent<ActionToastDetail>("movmak:action-toast", { detail: { message, kind } }));
}

export function ActionToastBridge() {
  const [notice, setNotice] = useState<Notice | null>(null);
  const previous = useRef("");

  useEffect(() => {
    const show = (element: Element) => {
      if (!element.matches(".alert-success, .alert-error, [data-action-toast]")) return;
      const message = element.getAttribute("data-toast-message")?.trim() || element.textContent?.trim();
      if (!message || message === previous.current) return;
      previous.current = message;
      const kind = element.getAttribute("data-action-toast") === "error" || element.classList.contains("alert-error") ? "error" : "success";
      setNotice({ id: Date.now(), message, kind });
    };
    const onActionToast = (event: Event) => {
      const detail = (event as CustomEvent<ActionToastDetail>).detail;
      if (!detail?.message || detail.message === previous.current) return;
      previous.current = detail.message;
      setNotice({ id: Date.now(), message: detail.message, kind: detail.kind ?? "success" });
    };
    const observer = new MutationObserver((records) => records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        show(node);
        node.querySelectorAll(".alert-success, .alert-error, [data-action-toast]").forEach(show);
      });
      if (record.type === "characterData" && record.target.parentElement) {
        const feedback = record.target.parentElement.closest(".alert-success, .alert-error, [data-action-toast]");
        if (feedback) show(feedback);
      }
    }));
    window.addEventListener("movmak:action-toast", onActionToast);
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
    return () => {
      window.removeEventListener("movmak:action-toast", onActionToast);
      observer.disconnect();
    };
  }, []);

  return <Toast.Provider swipeDirection="right" duration={5000}>
    {notice ? <Toast.Root key={notice.id} open onOpenChange={(open) => { if (!open) setNotice(null); }} className={`grid grid-cols-[auto_1fr_auto] items-start gap-3 rounded-2xl border p-4 shadow-2xl ${notice.kind === "error" ? "border-red-400/60 bg-red-950 text-red-50" : "border-emerald-400/60 bg-emerald-950 text-emerald-50"}`}>
      {notice.kind === "error" ? <CircleAlert className="mt-0.5 text-red-300" size={20} /> : <CheckCircle2 className="mt-0.5 text-emerald-300" size={20} />}
      <Toast.Description className="text-sm font-semibold leading-6 text-current">{notice.message}</Toast.Description>
      <Toast.Close className="rounded-lg p-1 text-current/75 hover:bg-white/10 hover:text-white" aria-label="Close notification"><X size={18} /></Toast.Close>
    </Toast.Root> : null}
    <Toast.Viewport className="fixed right-4 top-4 z-[70] flex w-[min(24rem,calc(100%-2rem))] flex-col gap-3 outline-none" />
  </Toast.Provider>;
}
