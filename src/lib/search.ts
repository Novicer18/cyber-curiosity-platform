/**
 * Build a safe Postgres tsquery with prefix matching from free text.
 * Only letters and digits survive, so user input can never inject tsquery
 * operators. "nmap scan" -> "nmap:* & scan:*"
 */
export function buildTsQuery(input: string | undefined | null): string | null {
  if (!input) return null;
  const tokens = input
    .toLowerCase()
    .slice(0, 200)
    .match(/[\p{L}\p{N}]+/gu);
  if (!tokens?.length) return null;
  return Array.from(new Set(tokens))
    .slice(0, 8)
    .map((t) => `${t}:*`)
    .join(" & ");
}
