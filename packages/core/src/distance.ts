/** How far two names are apart, in letters added, dropped or changed. */
export function distance(one: string, other: string): number {
  const row = Array.from({ length: other.length + 1 }, (_, index) => index)
  for (let i = 1; i <= one.length; i++) {
    let previous = row[0]!
    row[0] = i
    for (let j = 1; j <= other.length; j++) {
      const current = row[j]!
      row[j] = Math.min(
        row[j]! + 1,
        row[j - 1]! + 1,
        previous + (one[i - 1] === other[j - 1] ? 0 : 1)
      )
      previous = current
    }
  }
  return row[other.length]!
}
