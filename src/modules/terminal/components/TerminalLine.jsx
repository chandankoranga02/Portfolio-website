"use client";

import { useEffect, useState } from "react";

export default function TerminalLine({ line, onProgress }) {
  const shouldAnimate = Boolean(line.animate && line.text.length > 0);
  const [visibleCount, setVisibleCount] = useState(
    shouldAnimate ? 0 : line.text.length
  );

  useEffect(() => {
    if (!shouldAnimate) return;

    let current = 0;
    const stepMs = line.speedMs ?? 12;
    const timer = setInterval(() => {
      current += 1;
      setVisibleCount(current);
      if (onProgress) onProgress();
      if (current >= line.text.length) {
        clearInterval(timer);
      }
    }, stepMs);

    return () => clearInterval(timer);
  }, [line.speedMs, line.text, onProgress, shouldAnimate]);

  if (line.type === "spacer") {
    return <div className="h-3" aria-hidden="true" />;
  }

  const displayedText = shouldAnimate
    ? line.text.slice(0, visibleCount)
    : line.text;

  if (line.type === "command") {
    return (
      <div className="whitespace-pre-wrap break-all leading-relaxed">
        <span className="terminal-prompt font-medium">{line.prompt}</span>
        <span className="terminal-text-green"> {line.text}</span>
      </div>
    );
  }

  const colorClass =
    line.type === "error"
      ? "terminal-text-error"
      : line.type === "success"
      ? "terminal-text-success font-medium"
      : line.type === "muted"
      ? "terminal-text-muted"
      : "terminal-text-green";

  return (
    <div className={`whitespace-pre-wrap break-words leading-relaxed ${colorClass}`}>
      {displayedText}
    </div>
  );
}
