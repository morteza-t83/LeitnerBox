export function isValidDeckId(value: unknown): value is string {
  return typeof value === 'string'
    && value.length > 0 && !/[^A-Za-z0-9._~-]/.test(value)
    && value !== '.' && value !== '..'
}

export function isValidDeckName(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value === value.trim()
}
