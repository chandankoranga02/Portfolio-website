"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  checkBackendHealth,
  getStoredUser,
  getToken,
  loginWithRole,
} from "@/lib/auth/authClient";
import {
  AUTH_METHOD_LINES,
  AUTH_PENDING_MESSAGES,
  ENV_INIT_DELAY_MS,
  ENVIRONMENTS,
  FAILURE_MESSAGES,
  HELP_LINES,
  MAX_LOGIN_ATTEMPTS,
  PASSWORD_RESET_DISABLED_LINES,
  REDIRECT_DELAY_MS,
  SUCCESS_MESSAGES,
  getPromptForState,
} from "../constants/terminalConfig";
import { COMMAND_TYPES, parseCommand } from "../commands/commandParser";
import { createTerminalLine, sleep } from "../animations/typewriter";
import {
  LOCKED_STATES,
  TERMINAL_STATES,
  initialTerminalState,
  terminalReducer,
} from "../state/terminalState";

export function useTerminalController() {
  const router = useRouter();
  const [state, dispatch] = useReducer(terminalReducer, initialTerminalState);
  const [inputValue, setInputValue] = useState("");
  const [historyIndex, setHistoryIndex] = useState(-1);

  const submittingRef = useRef(false);
  const abortControllerRef = useRef(null);
  const draftInputRef = useRef("");

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    return () => {
      controller.abort();
    };
  }, []);

  const isLocked = LOCKED_STATES.has(state.phase);
  const isPasswordMode = state.phase === TERMINAL_STATES.PASSWORD_INPUT;
  const isEmailMode = state.phase === TERMINAL_STATES.EMAIL_INPUT;
  const promptText = getPromptForState(state.phase, state.environment);

  const appendLines = useCallback((items) => {
    if (!items.length) return;
    dispatch({ type: "APPEND_LINES", lines: items });
  }, []);

  const echoPromptLine = useCallback(
    (prompt, text, isMasked = false) => {
      appendLines([
        createTerminalLine("command", isMasked ? "•".repeat(text.length) : text, {
          prompt,
          animate: false,
        }),
      ]);
    },
    [appendLines]
  );

  const showAuthMethodMenu = useCallback(() => {
    appendLines([
      createTerminalLine("spacer", "", { animate: false }),
      ...AUTH_METHOD_LINES.map((text, index) =>
        createTerminalLine(index === 0 ? "info" : "output", text, {
          animate: true,
          speedMs: 10,
        })
      ),
    ]);
  }, [appendLines]);

  const beginLoginFlow = useCallback(() => {
    dispatch({
      type: "TRANSITION",
      to: TERMINAL_STATES.EMAIL_INPUT,
      pendingEmail: "",
      loginAttempts: 0,
    });
    appendLines([
      createTerminalLine("muted", "Enter credentials to continue.", {
        animate: true,
        speedMs: 8,
      }),
    ]);
  }, [appendLines]);

  const handlePasswordReset = useCallback(() => {
    if (!state.environment) {
      appendLines([
        createTerminalLine("error", "[ERROR] No environment selected.", {
          animate: true,
          speedMs: 10,
        }),
      ]);
      return;
    }

    // Per cmsapis.md and consoleapis.md, OTP / password-reset endpoints are disabled on the backend.
    appendLines([
      ...PASSWORD_RESET_DISABLED_LINES.map((text, idx) =>
        createTerminalLine(idx === 0 ? "error" : "muted", text, {
          animate: true,
          speedMs: 10,
        })
      ),
    ]);

    dispatch({
      type: "TRANSITION",
      to: TERMINAL_STATES.AUTH_METHOD_SELECTION,
      pendingEmail: "",
    });
  }, [appendLines, state.environment]);

  const enterEnvironment = useCallback(
    async (envKey) => {
      const envConfig = ENVIRONMENTS[envKey];
      if (!envConfig || submittingRef.current) return;

      submittingRef.current = true;
      const signal = abortControllerRef.current?.signal;

      try {
        dispatch({ type: "SET_ENVIRONMENT", environment: envConfig.id });
        dispatch({ type: "TRANSITION", to: TERMINAL_STATES.PROCESSING });

        appendLines([
          createTerminalLine("info", envConfig.initMessage, {
            animate: true,
            speedMs: 12,
          }),
        ]);

        // Required exact 1500ms initialization delay.
        await sleep(ENV_INIT_DELAY_MS, signal);

        dispatch({
          type: "TRANSITION",
          to: TERMINAL_STATES.ENVIRONMENT_SELECTED,
          environment: envConfig.id,
        });
        dispatch({
          type: "TRANSITION",
          to: TERMINAL_STATES.AUTH_METHOD_SELECTION,
          environment: envConfig.id,
        });

        showAuthMethodMenu();
      } catch (err) {
        if (err?.name !== "AbortError") {
          dispatch({
            type: "TRANSITION",
            to: TERMINAL_STATES.INITIAL,
            environment: null,
          });
          appendLines([
            createTerminalLine("error", "[ERROR] Failed to initialize environment.", {
              animate: true,
              speedMs: 10,
            }),
          ]);
        }
      } finally {
        submittingRef.current = false;
      }
    },
    [appendLines, showAuthMethodMenu]
  );

  const runStatusCheck = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    const prevPhase = state.phase;

    dispatch({ type: "TRANSITION", to: TERMINAL_STATES.PROCESSING });
    appendLines([
      createTerminalLine("muted", "Checking system status...", {
        animate: true,
        speedMs: 10,
      }),
    ]);

    try {
      let backendHealthy = false;
      try {
        backendHealthy = await checkBackendHealth();
      } catch {
        backendHealthy = false;
      }

      const statusLines = [
        createTerminalLine(
          backendHealthy ? "success" : "error",
          `Backend API: ${backendHealthy ? "ONLINE" : "UNREACHABLE"}`,
          { animate: true, speedMs: 8 }
        ),
        createTerminalLine("output", `State: ${prevPhase}`, {
          animate: true,
          speedMs: 8,
        }),
      ];

      // Only reveal active environment name after the user has explicitly entered it.
      if (state.environment) {
        const hasToken = Boolean(getToken(state.environment));
        const user = getStoredUser(state.environment);
        statusLines.push(
          createTerminalLine("output", `Environment: ${state.environment}`, {
            animate: true,
            speedMs: 8,
          }),
          createTerminalLine(
            hasToken ? "success" : "muted",
            `Session: ${hasToken ? `ACTIVE (${user?.email || state.environment})` : "NOT AUTHENTICATED"}`,
            { animate: true, speedMs: 8 }
          )
        );
      }

      appendLines(statusLines);
    } finally {
      dispatch({ type: "TRANSITION", to: prevPhase });
      submittingRef.current = false;
    }
  }, [appendLines, state.environment, state.phase]);

  const executeLogin = useCallback(
    async (email, password) => {
      const role = state.environment;
      const envConfig = ENVIRONMENTS[role];
      if (!envConfig || submittingRef.current) return;

      submittingRef.current = true;
      const signal = abortControllerRef.current?.signal;

      dispatch({ type: "TRANSITION", to: TERMINAL_STATES.AUTHENTICATING });

      try {
        // Kick off login safely so fast rejections never trigger unhandledRejection during animation.
        const loginTask = loginWithRole({ email, password, role }).then(
          (data) => ({ ok: true, data }),
          (error) => ({ ok: false, error })
        );

        appendLines([
          createTerminalLine("muted", AUTH_PENDING_MESSAGES[0], {
            animate: true,
            speedMs: 10,
          }),
        ]);
        await sleep(280, signal);
        appendLines([
          createTerminalLine("muted", AUTH_PENDING_MESSAGES[1], {
            animate: true,
            speedMs: 10,
          }),
        ]);
        await sleep(280, signal);
        appendLines([
          createTerminalLine("muted", AUTH_PENDING_MESSAGES[2], {
            animate: true,
            speedMs: 10,
          }),
        ]);

        // Wait strictly for the actual backend API result.
        const result = await loginTask;
        if (!result.ok) {
          throw result.error;
        }

        dispatch({
          type: "TRANSITION",
          to: TERMINAL_STATES.ACCESS_GRANTED,
          pendingEmail: "",
          loginAttempts: 0,
        });

        for (const msg of SUCCESS_MESSAGES) {
          appendLines([
            createTerminalLine("success", msg, {
              animate: true,
              speedMs: 12,
            }),
          ]);
          await sleep(220, signal);
        }

        dispatch({ type: "TRANSITION", to: TERMINAL_STATES.REDIRECTING });
        await sleep(REDIRECT_DELAY_MS, signal);
        router.push(envConfig.redirectPath);
      } catch (err) {
        if (err?.name === "AbortError") return;

        const nextAttempts = state.loginAttempts + 1;
        const remaining = MAX_LOGIN_ATTEMPTS - nextAttempts;

        dispatch({
          type: "TRANSITION",
          to: TERMINAL_STATES.ACCESS_DENIED,
          loginAttempts: nextAttempts,
        });

        if (remaining > 0) {
          appendLines([
            ...FAILURE_MESSAGES.map((text) =>
              createTerminalLine("error", text, {
                animate: true,
                speedMs: 12,
              })
            ),
            createTerminalLine(
              "error",
              `Attempts remaining: ${remaining}/${MAX_LOGIN_ATTEMPTS}`,
              { animate: true, speedMs: 10 }
            ),
            createTerminalLine("muted", "Please re-enter password.", {
              animate: true,
              speedMs: 8,
            }),
          ]);

          // Stay inside PASSWORD_INPUT with the same email so the user gets all 5 attempts without exiting login.
          dispatch({
            type: "TRANSITION",
            to: TERMINAL_STATES.PASSWORD_INPUT,
            pendingEmail: email,
            loginAttempts: nextAttempts,
          });
        } else {
          appendLines([
            ...FAILURE_MESSAGES.map((text) =>
              createTerminalLine("error", text, {
                animate: true,
                speedMs: 12,
              })
            ),
            createTerminalLine(
              "error",
              `Maximum login attempts exceeded (${MAX_LOGIN_ATTEMPTS}/${MAX_LOGIN_ATTEMPTS}).`,
              { animate: true, speedMs: 10 }
            ),
          ]);

          // Exhausted attempts return to environment options; only 'exit' leaves the environment.
          dispatch({
            type: "TRANSITION",
            to: TERMINAL_STATES.AUTH_METHOD_SELECTION,
            pendingEmail: "",
            loginAttempts: 0,
          });
          showAuthMethodMenu();
        }
      } finally {
        submittingRef.current = false;
      }
    },
    [appendLines, router, showAuthMethodMenu, state.environment, state.loginAttempts]
  );

  const handleCancelInput = useCallback(() => {
    if (isLocked) return;
    if (
      state.phase === TERMINAL_STATES.EMAIL_INPUT ||
      state.phase === TERMINAL_STATES.PASSWORD_INPUT
    ) {
      echoPromptLine(promptText, isPasswordMode ? inputValue : inputValue, isPasswordMode);
      appendLines([
        createTerminalLine("muted", "^C Cancelled.", { animate: false }),
      ]);
      setInputValue("");
      setHistoryIndex(-1);
      dispatch({
        type: "TRANSITION",
        to: TERMINAL_STATES.AUTH_METHOD_SELECTION,
        pendingEmail: "",
      });
    }
  }, [appendLines, echoPromptLine, inputValue, isLocked, isPasswordMode, promptText, state.phase]);

  const submitInput = useCallback(() => {
    if (isLocked || submittingRef.current) return;

    const rawValue = inputValue;
    setInputValue("");
    setHistoryIndex(-1);
    draftInputRef.current = "";

    // 1. EMAIL_INPUT state (never stored in command history)
    if (state.phase === TERMINAL_STATES.EMAIL_INPUT) {
      const email = rawValue.trim();
      echoPromptLine(promptText, email, false);
      if (!email) {
        appendLines([
          createTerminalLine("error", "[ERROR] Email cannot be empty.", {
            animate: true,
            speedMs: 10,
          }),
        ]);
        return;
      }
      dispatch({
        type: "TRANSITION",
        to: TERMINAL_STATES.PASSWORD_INPUT,
        pendingEmail: email,
      });
      return;
    }

    // 2. PASSWORD_INPUT state (masked, never stored in history or storage)
    if (state.phase === TERMINAL_STATES.PASSWORD_INPUT) {
      const password = rawValue;
      echoPromptLine(promptText, password, true);
      if (!password) {
        appendLines([
          createTerminalLine("error", "[ERROR] Password cannot be empty.", {
            animate: true,
            speedMs: 10,
          }),
        ]);
        return;
      }
      executeLogin(state.pendingEmail, password);
      return;
    }

    // 3. ACCESS_DENIED: bare Enter retries login flow
    const trimmed = rawValue.trim();
    if (state.phase === TERMINAL_STATES.ACCESS_DENIED && !trimmed) {
      echoPromptLine(promptText, "", false);
      beginLoginFlow();
      return;
    }

    echoPromptLine(promptText, rawValue, false);

    if (!trimmed) return;

    // Record only standard terminal commands in history.
    dispatch({ type: "ADD_HISTORY", command: trimmed });

    const parsed = parseCommand(trimmed);

    // Numeric shortcuts (1 / 2) only apply inside AUTH_METHOD_SELECTION.
    if (parsed.isShortcut && state.phase !== TERMINAL_STATES.AUTH_METHOD_SELECTION) {
      appendLines([
        createTerminalLine(
          "error",
          `[ERROR] Unknown command: '${trimmed}'. Type 'help' for available commands.`,
          { animate: true, speedMs: 8 }
        ),
      ]);
      return;
    }

    switch (parsed.type) {
      case COMMAND_TYPES.HELP:
        appendLines(
          HELP_LINES.map((text, idx) =>
            createTerminalLine(idx === 0 ? "info" : "output", text, {
              animate: true,
              speedMs: 6,
            })
          )
        );
        return;

      case COMMAND_TYPES.CLEAR:
        dispatch({ type: "CLEAR_LINES" });
        return;

      case COMMAND_TYPES.CD_ENV:
        if (state.environment) {
          appendLines([
            createTerminalLine("muted", "Type 'exit' to leave this environment.", {
              animate: true,
              speedMs: 8,
            }),
          ]);
          return;
        }
        enterEnvironment(parsed.env);
        return;

      case COMMAND_TYPES.CD_ROOT:
        if (!state.environment) {
          appendLines([
            createTerminalLine("muted", "Already at root prompt.", {
              animate: true,
              speedMs: 8,
            }),
          ]);
          return;
        }
        appendLines([
          createTerminalLine("muted", "Type 'exit' to leave this environment.", {
            animate: true,
            speedMs: 8,
          }),
        ]);
        return;

      case COMMAND_TYPES.CD_INVALID:
        appendLines([
          createTerminalLine(
            "error",
            `[ERROR] Environment not found: '${parsed.target}'.`,
            { animate: true, speedMs: 10 }
          ),
        ]);
        return;

      case COMMAND_TYPES.LOGIN:
        if (!state.environment) {
          appendLines([
            createTerminalLine("error", "[ERROR] No environment selected.", {
              animate: true,
              speedMs: 10,
            }),
          ]);
          return;
        }
        beginLoginFlow();
        return;

      case COMMAND_TYPES.RESET:
        handlePasswordReset();
        return;

      case COMMAND_TYPES.STATUS:
        runStatusCheck();
        return;

      case COMMAND_TYPES.EXIT:
        if (state.environment) {
          dispatch({
            type: "TRANSITION",
            to: TERMINAL_STATES.INITIAL,
            environment: null,
            pendingEmail: "",
            loginAttempts: 0,
          });
          appendLines([
            createTerminalLine("muted", "Session closed. Returned to root prompt.", {
              animate: true,
              speedMs: 8,
            }),
          ]);
          return;
        }
        router.push("/");
        return;

      case COMMAND_TYPES.UNKNOWN:
      default:
        appendLines([
          createTerminalLine(
            "error",
            `[ERROR] Unknown command: '${trimmed}'. Type 'help' for available commands.`,
            { animate: true, speedMs: 8 }
          ),
        ]);
    }
  }, [
    appendLines,
    beginLoginFlow,
    echoPromptLine,
    enterEnvironment,
    executeLogin,
    handlePasswordReset,
    inputValue,
    isLocked,
    promptText,
    router,
    runStatusCheck,
    state.environment,
    state.pendingEmail,
    state.phase,
  ]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitInput();
        return;
      }

      if (e.key === "Escape" || (e.ctrlKey && e.key.toLowerCase() === "c")) {
        if (isEmailMode || isPasswordMode) {
          e.preventDefault();
          handleCancelInput();
        }
        return;
      }

      // Disable command history browsing during sensitive input states.
      if (isLocked || isEmailMode || isPasswordMode) return;

      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!state.history.length) return;
        if (historyIndex === -1) {
          draftInputRef.current = inputValue;
          const nextIdx = state.history.length - 1;
          setHistoryIndex(nextIdx);
          setInputValue(state.history[nextIdx]);
        } else if (historyIndex > 0) {
          const nextIdx = historyIndex - 1;
          setHistoryIndex(nextIdx);
          setInputValue(state.history[nextIdx]);
        }
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (historyIndex === -1) return;
        if (historyIndex < state.history.length - 1) {
          const nextIdx = historyIndex + 1;
          setHistoryIndex(nextIdx);
          setInputValue(state.history[nextIdx]);
        } else {
          setHistoryIndex(-1);
          setInputValue(draftInputRef.current);
        }
      }
    },
    [
      handleCancelInput,
      historyIndex,
      inputValue,
      isEmailMode,
      isLocked,
      isPasswordMode,
      state.history,
      submitInput,
    ]
  );

  const handleInputChange = useCallback(
    (e) => {
      if (isLocked) return;
      setInputValue(e.target.value);
      if (historyIndex !== -1) {
        setHistoryIndex(-1);
      }
    },
    [historyIndex, isLocked]
  );

  return {
    state,
    promptText,
    inputValue,
    isLocked,
    isPasswordMode,
    isEmailMode,
    handleInputChange,
    handleKeyDown,
  };
}
