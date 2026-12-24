export const DOMAIN = "chandankoranga.in";
export const INITIAL_PROMPT = `${DOMAIN}@`;

export const ENV_INIT_DELAY_MS = 1500;
export const REDIRECT_DELAY_MS = 650;
export const MAX_LOGIN_ATTEMPTS = 5;

export const ENVIRONMENTS = {
  cms: {
    id: "cms",
    role: "cms",
    prompt: `@${DOMAIN}/cms`,
    redirectPath: "/cms",
    initMessage: "Initializing environment...",
  },
  console: {
    id: "console",
    role: "console",
    prompt: `@${DOMAIN}/console`,
    redirectPath: "/console",
    initMessage: "Initializing environment...",
  },
};

export const HELP_LINES = [
  "Available commands:",
  "  help          Display available commands",
  "  clear         Clear terminal output",
  "  cd <target>   Switch active environment",
  "  login         Start authentication flow",
  "  reset         Start password recovery flow",
  "  status        Check system and session status",
  "  exit          Leave current environment or terminal",
];

export const AUTH_METHOD_LINES = [
  "Select authentication method:",
  "  [1] Login",
  "  [2] Reset Password",
];

export const AUTH_PENDING_MESSAGES = [
  "Initializing authentication...",
  "Validating credentials...",
  "Authenticating...",
];

export const SUCCESS_MESSAGES = [
  "[SUCCESS] Access Granted",
  "Authentication verified.",
  "Loading environment...",
  "Initializing dashboard...",
  "Redirecting...",
];

export const FAILURE_MESSAGES = [
  "[ERROR] Access Denied",
  "Authentication failed.",
];

export const PASSWORD_RESET_DISABLED_LINES = [
  "[ERROR] Password recovery unavailable.",
  "OTP / password-reset routes are currently disabled on the server.",
  "Contact the administrator or press Enter / type 'login' to authenticate.",
];

export function getPromptForState(state, environment) {
  if (state === "EMAIL_INPUT") return "Email: ";
  if (state === "PASSWORD_INPUT") return "Password: ";
  if (environment && ENVIRONMENTS[environment]) {
    return ENVIRONMENTS[environment].prompt;
  }
  return INITIAL_PROMPT;
}
