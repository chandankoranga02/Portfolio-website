"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTerminalController } from "../hooks/useTerminalController";
import TerminalLine from "./TerminalLine";
import TerminalInput from "./TerminalInput";
import "../styles/terminal.css";

export default function TerminalAuth() {
  const {
    state,
    promptText,
    inputValue,
    isLocked,
    isPasswordMode,
    isEmailMode,
    handleInputChange,
    handleKeyDown,
  } = useTerminalController();

  const [isFocused, setIsFocused] = useState(true);
  const inputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [state.lines, state.phase, inputValue, scrollToBottom]);

  useEffect(() => {
    if (!isLocked) {
      inputRef.current?.focus();
    }
  }, [isLocked, state.phase]);

  const handleContainerClick = () => {
    const selection = typeof window !== "undefined" ? window.getSelection() : null;
    if (selection && selection.toString().length > 0) return;
    if (!isLocked) {
      inputRef.current?.focus();
    }
  };

  return (
    <div
      className="terminal-root flex flex-col"
      onClick={handleContainerClick}
      role="application"
      aria-label="Terminal Authentication Shell"
    >
      <div className="terminal-scanlines" aria-hidden="true" />

      {/* Minimal Windows CMD/PowerShell Title Bar */}
      <header className="relative z-10 flex items-center justify-between border-b border-[#39e879]/15 bg-[#050706] px-4 py-2 text-xs select-none sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#39e879]/80 shadow-[0_0_8px_rgba(57,232,121,0.5)]" />
          <span className="truncate terminal-text-green tracking-wide">
            chandankoranga.in
          </span>
        </div>
        <span className="shrink-0 terminal-text-muted text-[11px]">
          {isLocked ? "BUSY" : "READY"}
        </span>
      </header>

      {/* Output & Prompt Viewport */}
      <main
        ref={scrollContainerRef}
        className="terminal-scroll relative z-10 flex-1 overflow-y-auto px-4 py-5 text-sm sm:px-6 sm:py-6 sm:text-[15px] md:px-8"
      >
        <div className="mx-auto w-full max-w-4xl space-y-1">
          {state.lines.map((line) => (
            <TerminalLine
              key={line.id}
              line={line}
              onProgress={scrollToBottom}
            />
          ))}

          {!isLocked && (
            <TerminalInput
              inputRef={inputRef}
              promptText={promptText}
              value={inputValue}
              isPassword={isPasswordMode}
              isEmail={isEmailMode}
              isLocked={isLocked}
              isFocused={isFocused}
              onFocusChange={setIsFocused}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
            />
          )}

          <div ref={bottomRef} className="h-6" aria-hidden="true" />
        </div>
      </main>
    </div>
  );
}
