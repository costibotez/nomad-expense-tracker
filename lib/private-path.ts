/** The signed-in app and share links, which analytics must never see. */
export function isPrivatePath(pathname: string): boolean {
  return /^\/(app|share)(\/|$)/.test(pathname);
}
