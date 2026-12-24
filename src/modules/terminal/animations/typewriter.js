/**
 * Promise-based delay helper with optional AbortSignal cancellation.
 */
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      if (signal) signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

let lineCounter = 0;

export function createTerminalLine(type, text, options = {}) {
  lineCounter += 1;
  return {
    id: `ln-${Date.now()}-${lineCounter}`,
    type,
    text,
    prompt: options.prompt ?? "",
    animate: options.animate ?? true,
    speedMs: options.speedMs ?? 12,
  };
}
