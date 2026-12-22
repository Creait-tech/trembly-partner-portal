// Staff Preview path helper. Browser-safe and side-effect free.
export function isMockPath(pathname: string): boolean {
  return pathname === "/mock" || pathname === "/mock/" || pathname.startsWith("/mock/");
}
