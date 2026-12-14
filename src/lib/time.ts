/** Request-time clock for server components (keeps render functions lint-pure). */
export function requestNow(): number {
  return Date.now();
}
