export function formatPersistence(raw: Record<string, any>) {
  const set = {} as Record<string, any>
  const unset = {} as Record<string, any>

  for (const [key, value] of Object.entries(raw)) {
    if (value === undefined) unset[key] = ""
    else set[key] = value
  }

  return { $set: set, $unset: unset }
}
