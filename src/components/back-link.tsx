"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, type MouseEvent } from "react";
import { ArrowLeft } from "lucide-react";

let lastKnownUrl: string | null = null;
let hasInternalNavigation = false;

export function BackLink({ href, label = "Go back", className = "" }: { href: string; label?: string; className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentUrl = searchParams.size ? `${pathname}?${searchParams}` : pathname;

  useEffect(() => {
    if (lastKnownUrl && lastKnownUrl !== currentUrl) hasInternalNavigation = true;
    lastKnownUrl = currentUrl;
  }, [currentUrl]);

  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    let referrerIsInternal = false;
    try {
      referrerIsInternal = document.referrer ? new URL(document.referrer).origin === window.location.origin : false;
    } catch {
      referrerIsInternal = false;
    }
    if (!hasInternalNavigation && !referrerIsInternal) return;
    event.preventDefault();
    router.back();
  }

  return <Link className={`back-icon-link ${className}`} href={href} onClick={goBack} aria-label={label} title={label}>
    <ArrowLeft aria-hidden="true" className="size-5" />
    <span className="sr-only">{label}</span>
  </Link>;
}
