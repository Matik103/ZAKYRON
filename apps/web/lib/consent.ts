export type ConsentKey =
  | "archive"
  | "family"
  | "health"
  | "research"
  | "media"
  | "preserve"
  | "remember"
  | "interact";

export type ConsentState = Record<ConsentKey, boolean>;

export const defaultConsent: ConsentState = {
  archive: false,
  family: false,
  health: false,
  research: false,
  media: false,
  preserve: false,
  remember: false,
  interact: false,
};

export function setConsent(
  current: ConsentState,
  key: ConsentKey,
  value: boolean,
): ConsentState {
  if (key === "interact") {
    return { ...current, interact: false };
  }

  return { ...current, [key]: value, interact: false };
}
