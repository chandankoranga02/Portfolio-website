import { ENVIRONMENTS } from "../constants/terminalConfig";

export const COMMAND_TYPES = {
  EMPTY: "EMPTY",
  HELP: "HELP",
  CLEAR: "CLEAR",
  CD_ENV: "CD_ENV",
  CD_ROOT: "CD_ROOT",
  CD_INVALID: "CD_INVALID",
  LOGIN: "LOGIN",
  RESET: "RESET",
  STATUS: "STATUS",
  EXIT: "EXIT",
  UNKNOWN: "UNKNOWN",
};

/**
 * Pure, case-insensitive, whitespace-trimmed command parser.
 * Never exposes valid environment names in errors or metadata.
 */
export function parseCommand(rawInput) {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) {
    return { type: COMMAND_TYPES.EMPTY, raw: "" };
  }

  const normalized = trimmed.replace(/\s+/g, " ").toLowerCase();

  if (normalized === "help") {
    return { type: COMMAND_TYPES.HELP, raw: trimmed };
  }

  if (normalized === "clear" || normalized === "cls") {
    return { type: COMMAND_TYPES.CLEAR, raw: trimmed };
  }

  if (normalized === "cd" || normalized === "cd ~" || normalized === "cd /" || normalized === "cd ..") {
    return { type: COMMAND_TYPES.CD_ROOT, raw: trimmed };
  }

  if (normalized.startsWith("cd ")) {
    const target = normalized.slice(3).trim();
    if (Object.prototype.hasOwnProperty.call(ENVIRONMENTS, target)) {
      return { type: COMMAND_TYPES.CD_ENV, env: target, raw: trimmed };
    }
    return { type: COMMAND_TYPES.CD_INVALID, target, raw: trimmed };
  }

  if (normalized === "login" || normalized === "1") {
    return { type: COMMAND_TYPES.LOGIN, raw: trimmed, isShortcut: normalized === "1" };
  }

  if (normalized === "reset" || normalized === "2") {
    return { type: COMMAND_TYPES.RESET, raw: trimmed, isShortcut: normalized === "2" };
  }

  if (normalized === "status") {
    return { type: COMMAND_TYPES.STATUS, raw: trimmed };
  }

  if (normalized === "exit") {
    return { type: COMMAND_TYPES.EXIT, raw: trimmed };
  }

  return { type: COMMAND_TYPES.UNKNOWN, raw: trimmed };
}
