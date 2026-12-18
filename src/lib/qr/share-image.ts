"use client";

export async function downloadQrImage(dataUrl: string, filename: string) {
  const response = await fetch(dataUrl);
  const image = await response.blob();
  const url = URL.createObjectURL(image);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareQrImage(dataUrl: string, filename: string, title: string) {
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], filename, { type: blob.type || "image/png" });
  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    await navigator.share({ files: [file], title, text: "Movmak QR pass" });
    return "shared" as const;
  }
  await downloadQrImage(dataUrl, filename);
  return "downloaded" as const;
}
