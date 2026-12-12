export const TERMS_VERSION = "2026-12-12";
export const PRIVACY_VERSION = "2026-12-12";
export const CHECK_EMAIL = "CHECK_EMAIL";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function optionalDisplayName(value: string): string | null {
  const text = value.replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (text.length > 80) throw new Error("Display name is too long.");
  return text;
}

export function passwordProblems(password: string): string | null {
  if (password.length < 10 || password.length > 72) {
    return "Use 10 to 72 characters, with an uppercase letter, a lowercase letter, and a number.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Use 10 to 72 characters, with an uppercase letter, a lowercase letter, and a number.";
  }
  return null;
}

export function registrationProblems(input: {
  email: string;
  password: string;
  confirm: string;
  termsAccepted: boolean;
  displayName: string;
}): string | null {
  const email = normalizeEmail(input.email);
  if (!EMAIL.test(email) || email.length > 254) return "Enter a valid email address.";
  const passwordProblem = passwordProblems(input.password);
  if (passwordProblem) return passwordProblem;
  if (input.password !== input.confirm) return "The passwords do not match.";
  if (!input.termsAccepted) return "Accept the Terms of Use and the Privacy Policy to create an account.";
  try {
    optionalDisplayName(input.displayName);
  } catch (error) {
    return error instanceof Error ? error.message : "Display name is too long.";
  }
  return null;
}
