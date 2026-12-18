"use client";

import type { IScannerError } from "@yudiel/react-qr-scanner";
import dynamic from "next/dynamic";

const Scanner = dynamic(
  () => import("@yudiel/react-qr-scanner").then((module) => module.Scanner),
  { ssr: false, loading: () => <p className="p-6 text-center text-sm text-white">Starting camera…</p> },
);

export function QrCameraScanner({ attempt, paused, onScan, onError }: {
  attempt: number;
  paused: boolean;
  onScan: (value: string) => void;
  onError: (error: IScannerError) => void;
}) {
  return <Scanner
    key={attempt}
    paused={paused}
    allowMultiple
    scanDelay={1200}
    formats={["qr_code"]}
    constraints={{ facingMode: { ideal: "environment" } }}
    components={{ finder: true }}
    styles={{ container: { minHeight: "18rem" }, video: { minHeight: "18rem", objectFit: "cover" } }}
    onScan={(codes) => { const value = codes[0]?.rawValue; if (value) onScan(value); }}
    onError={onError}
  />;
}
