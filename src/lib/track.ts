/** Single place for analytics. Logs in development until a provider is chosen. */
export function track(event: string, props: Record<string, string | number | boolean | null> = {}) {
  if (__DEV__) console.log(`[track] ${event}`, props);
}
