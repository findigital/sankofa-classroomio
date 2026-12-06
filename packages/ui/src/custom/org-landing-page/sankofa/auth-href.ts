export function isAuthEntryHref(href: string | undefined): boolean {
  if (!href) return false;

  const path = href.trim().split(/[?#]/)[0].replace(/\/+$/, '') || '/';

  return path === '/login' || path === '/signup';
}

export function isLoginHref(href: string | undefined): boolean {
  if (!href) return false;

  const path = href.trim().split(/[?#]/)[0].replace(/\/+$/, '') || '/';

  return path === '/login';
}
