// Sec-Fetch-Site is set by the browser and survives development proxy rewrites.
export function isPortalOrigin(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;
  const raw = request.headers.get('origin');
  if (!raw) {
    if (site === 'same-origin') return true;
    return request.headers.get('x-portal-client') === 'ios';
  }
  try {
    const origin = new URL(raw);
    if (!['http:', 'https:'].includes(origin.protocol) || raw !== origin.origin) return false;
    if (site === 'same-origin') return true;
    const host = request.headers.get('host');
    return host ? origin.host === host.toLowerCase() && origin.protocol === request.nextUrl.protocol
                : origin.origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}
