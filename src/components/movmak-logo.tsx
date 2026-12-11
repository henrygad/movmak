import Image from "next/image";

export function MovmakLogo({ theme = "dark", size = "medium", iconOnly = false, className = "" }: { theme?: "dark" | "light"; size?: "small" | "medium" | "large"; iconOnly?: boolean; className?: string }) {
  const pixels = size === "large" ? 42 : size === "small" ? 28 : 34;
  return <span className={`movmak-logo ${className}`} data-size={size} data-theme={theme}>
    <Image alt="" aria-hidden="true" height={pixels} priority src="/brand/movmak-mark.svg" width={Math.round(pixels * 4 / 3)} />
    {iconOnly ? null : <span>Movmak</span>}
  </span>;
}
