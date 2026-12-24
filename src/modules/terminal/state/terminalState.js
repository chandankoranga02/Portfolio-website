export const TERMINAL_STATES = {
  INITIAL: "INITIAL",
  ENVIRONMENT_SELECTED: "ENVIRONMENT_SELECTED",
  AUTH_METHOD_SELECTION: "AUTH_METHOD_SELECTION",
  EMAIL_INPUT: "EMAIL_INPUT",
  PASSWORD_INPUT: "PASSWORD_INPUT",
  AUTHENTICATING: "AUTHENTICATING",
  ACCESS_GRANTED: "ACCESS_GRANTED",
  ACCESS_DENIED: "ACCESS_DENIED",
  PROCESSING: "PROCESSING",
  REDIRECTING: "REDIRECTING",
};

export const LOCKED_STATES = new Set([
  TERMINAL_STATES.PROCESSING,
  TERMINAL_STATES.ENVIRONMENT_SELECTED,
  TERMINAL_STATES.AUTHENTICATING,
  TERMINAL_STATES.ACCESS_GRANTED,
  TERMINAL_STATES.REDIRECTING,
]);

export const VALID_TRANSITIONS = {
  [TERMINAL_STATES.INITIAL]: new Set([
    TERMINAL_STATES.INITIAL,
    TERMINAL_STATES.PROCESSING,
    TERMINAL_STATES.ENVIRONMENT_SELECTED,
  ]),
  [TERMINAL_STATES.PROCESSING]: new Set([
    TERMINAL_STATES.INITIAL,
    TERMINAL_STATES.ENVIRONMENT_SELECTED,
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
  ]),
  [TERMINAL_STATES.ENVIRONMENT_SELECTED]: new Set([
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
    TERMINAL_STATES.PROCESSING,
    TERMINAL_STATES.INITIAL,
  ]),
  [TERMINAL_STATES.AUTH_METHOD_SELECTION]: new Set([
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
    TERMINAL_STATES.EMAIL_INPUT,
    TERMINAL_STATES.PROCESSING,
    TERMINAL_STATES.INITIAL,
  ]),
  [TERMINAL_STATES.EMAIL_INPUT]: new Set([
    TERMINAL_STATES.PASSWORD_INPUT,
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
    TERMINAL_STATES.INITIAL,
  ]),
  [TERMINAL_STATES.PASSWORD_INPUT]: new Set([
    TERMINAL_STATES.AUTHENTICATING,
    TERMINAL_STATES.EMAIL_INPUT,
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
    TERMINAL_STATES.INITIAL,
  ]),
  [TERMINAL_STATES.AUTHENTICATING]: new Set([
    TERMINAL_STATES.ACCESS_GRANTED,
    TERMINAL_STATES.ACCESS_DENIED,
  ]),
  [TERMINAL_STATES.ACCESS_GRANTED]: new Set([
    TERMINAL_STATES.REDIRECTING,
  ]),
  [TERMINAL_STATES.ACCESS_DENIED]: new Set([
    TERMINAL_STATES.PASSWORD_INPUT,
    TERMINAL_STATES.EMAIL_INPUT,
    TERMINAL_STATES.AUTH_METHOD_SELECTION,
    TERMINAL_STATES.PROCESSING,
    TERMINAL_STATES.INITIAL,
  ]),
  [TERMINAL_STATES.REDIRECTING]: new Set([
    TERMINAL_STATES.REDIRECTING,
  ]),
};

export function canTransition(from, to) {
  return Boolean(VALID_TRANSITIONS[from]?.has(to));
}

export const initialTerminalState = {
  phase: TERMINAL_STATES.INITIAL,
  environment: null, // "cms" | "console" | null
  pendingEmail: "",
  loginAttempts: 0,
  lines: [
    {
      id: "boot-1",
      type: "muted",
      text: "Windows PowerShell / Secure Terminal Shell",
      animate: false,
    },
    {
      id: "boot-2",
      type: "muted",
      text: "Type 'help' for available commands.",
      animate: false,
    },
    {
      id: "boot-3",
      type: "spacer",
      text: "",
      animate: false,
    },
  ],
  history: [],
};

export function terminalReducer(state, action) {
  switch (action.type) {
    case "APPEND_LINES":
      return {
        ...state,
        lines: [...state.lines, ...action.lines],
      };

    case "CLEAR_LINES":
      return {
        ...state,
        lines: [],
      };

    case "ADD_HISTORY": {
      const cmd = action.command;
      if (!cmd) return state;
      const prevLast = state.history[state.history.length - 1];
      if (prevLast === cmd) return state;
      return {
        ...state,
        history: [...state.history, cmd],
      };
    }

    case "SET_ENVIRONMENT":
      return {
        ...state,
        environment: action.environment,
        pendingEmail: "",
        loginAttempts: 0,
      };

    case "SET_PENDING_EMAIL":
      return {
        ...state,
        pendingEmail: action.email,
      };

    case "TRANSITION": {
      if (!canTransition(state.phase, action.to)) {
        return state;
      }
      return {
        ...state,
        phase: action.to,
        ...(action.environment !== undefined ? { environment: action.environment } : {}),
        ...(action.pendingEmail !== undefined ? { pendingEmail: action.pendingEmail } : {}),
        ...(action.loginAttempts !== undefined ? { loginAttempts: action.loginAttempts } : {}),
      };
    }

    default:
      return state;
  }
}
