/** Single local profile — no login when running on your machine. */
export const LOCAL_USER_ID = "local";

export function getLocalUserId(): string {
  return LOCAL_USER_ID;
}
