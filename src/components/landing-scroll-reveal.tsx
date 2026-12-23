"use client";

import { useEffect } from "react";

export function LandingScrollReveal() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("[data-landing-reveal]");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    document.documentElement.dataset.landingMotion = "ready";
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const target = entry.target as HTMLElement;
        target.classList.toggle("is-in-view", entry.isIntersecting);
        if (entry.isIntersecting) target.classList.add("is-visible");
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      delete document.documentElement.dataset.landingMotion;
    };
  }, []);

  return null;
}
