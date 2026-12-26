/**
 * True when a stats API said the account doesn't exist. Those pages stay out
 * of search. A rate limit or an outage must not match, or a bad minute would
 * remove a real profile, so this looks for the wording the APIs use for
 * missing users and nothing broader.
 */
export function isMissingAccount(error: Error | null | undefined) {
  return !!error && /\buser(name)?\b.*\b(not found|does not exist)\b/i.test(error.message)
}
