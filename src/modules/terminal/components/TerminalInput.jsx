"use client";

export default function TerminalInput({
  inputRef,
  promptText,
  value,
  isPassword,
  isEmail,
  isLocked,
  isFocused,
  onFocusChange,
  onChange,
  onKeyDown,
}) {
  const displayValue = isPassword ? "•".repeat(value.length) : value;
  const promptNeedsSpace = promptText !== "Email: " && promptText !== "Password: ";

  return (
    <div className="relative flex flex-wrap items-center leading-relaxed">
      <label
        htmlFor="terminal-command-input"
        className="terminal-prompt shrink-0 font-medium select-none"
      >
        {promptText}
        {promptNeedsSpace ? "\u00A0" : ""}
      </label>

      <div className="relative inline-flex min-w-[2ch] flex-1 items-center break-all">
        <span className="terminal-text-green whitespace-pre-wrap break-all">
          {displayValue}
        </span>
        {!isLocked && (
          <span
            aria-hidden="true"
            className={`terminal-cursor ml-[1px] shrink-0 ${
              isFocused ? "" : "terminal-cursor-idle"
            }`}
          />
        )}

        <input
          id="terminal-command-input"
          ref={inputRef}
          type={isPassword ? "password" : isEmail ? "email" : "text"}
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          disabled={isLocked}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-lpignore="true"
          data-form-type="other"
          aria-label={
            isPassword
              ? "Password input"
              : isEmail
              ? "Email input"
              : "Terminal command input"
          }
          className="terminal-hidden-input"
        />
      </div>
    </div>
  );
}
