/**
 * Allows only same-origin relative paths for ?next= redirects after login/signup.
 * Prevents open-redirect bugs.
 */
export function getSafeNextPath(nextParam: string | null | undefined): string {
  if (!nextParam) return "/";
  if (!nextParam.startsWith("/") || nextParam.startsWith("//")) return "/";
  return nextParam;
}
