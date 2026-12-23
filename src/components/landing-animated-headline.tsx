"use client";

import { useEffect, useState } from "react";

const phrases = ["clearly tracked", "simply recorded", "properly followed"];

export function LandingAnimatedHeadline() {
  const [phraseIndex, setPhraseIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPhraseIndex((current) => (current + 1) % phrases.length);
    }, 3200);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <h1 aria-label="Every arrival, clearly tracked, simply recorded, properly followed.">
      <span className="landing-headline-prefix">Every arrival,</span>
      <span key={phraseIndex} className="landing-handwritten-word" aria-hidden="true">{phrases[phraseIndex]}.</span>
    </h1>
  );
}
