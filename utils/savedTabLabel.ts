/** Toggle label with a count suffix once the count is known. */
export function buildCountLabel(
  label: string,
  count: number,
  isPending: boolean,
): string {
  return isPending ? label : `${label} ${count}`;
}
