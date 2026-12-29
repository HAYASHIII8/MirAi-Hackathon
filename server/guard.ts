function ipVersion(addr: string): 0 | 4 | 6 {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(addr) && addr.split('.').every(n => +n <= 255)) return 4;
  if (/^[0-9a-f:.]+$/i.test(addr) && addr.includes(':')) return 6;
  return 0;
}

export class Rejection extends Error {}

export function check(valid: unknown, code = 'INVALID_INPUT'): asserts valid {
  if (!valid) throw new Rejection(code);
}

export function object(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value));
  for (const key of Object.keys(value)) {
    check(!/image|photo|attachment|picture|^file|upload|thumbnail/i.test(key), 'IMAGE_FORBIDDEN');
    check(keys.includes(key));
  }
}

export function plain(value: unknown, max: number): string {
  check(typeof value === 'string' && value.length <= max && value.trim());
  check(!/[\x00-\x08\x0b-\x1f\x7f]/.test(value));
  check(!/(?:data\s*:|blob:|image\/|<\s*(?:img|svg|picture)|!\[.*?\]\(|iVBORw0KG|\/9j\/|R0lGOD|UklGR.{6}XRUJQ|\.(?:jpe?g|png|gif|webp|avif|svg|bmp|heic)(?:\b|$))/i.test(value), 'IMAGE_FORBIDDEN');
  check(!/(?:\/\/|www\.|[a-z0-9-]+\.[a-z]{2,}\b|(?:https?|ftp|javascript)\s*:|[a-z0-9+/]{80})/i.test(value), 'LINK_FORBIDDEN');
  return value.trim();
}

export function localIP(ip: string): boolean {
  const addr = ip.toLowerCase().replace(/^::ffff:/, '');
  if (ipVersion(addr) === 6) return addr === '::1' || /^(?:f[cd]|fe[89ab])/.test(addr);
  return ipVersion(addr) === 4 && /^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)/.test(addr);
}

export function localOrigin(origin: string | undefined) {
  if (origin === undefined) return true; // Native local clients omit Origin.
  try {
    const url = new URL(origin);
    const host = url.hostname.replace(/^\[|\]$/g, '');
    return url.origin === origin && /^https?:$/.test(url.protocol)
      && (host === 'localhost' || localIP(host));
  } catch { return false; }
}

// Separate budgets so movement and ICE bursts cannot starve ordinary commands.
export class Budget {
  private windows = new Map<string, { start: number; used: number }>();
  take(key: string, limit: number, period = 1000, now = Date.now()) {
    let slot = this.windows.get(key);
    if (!slot || now - slot.start >= period) {
      slot = { start: now, used: 0 };
      this.windows.set(key, slot);
    }
    check(++slot.used <= limit, 'RATE_LIMIT');
  }
}
