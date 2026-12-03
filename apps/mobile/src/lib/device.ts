/** The phone's IANA timezone, e.g. "Pacific/Auckland", or null if it can't be read. */
export function deviceTimezone(): string | null {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
}
