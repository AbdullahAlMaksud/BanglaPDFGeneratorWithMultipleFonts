export function fitTools<T>(groups: T[][], width: number, size: number, gap: number) {
  const visible: T[][] = [];
  const overflow: T[] = [];
  // Reserve More and Collapse, then one separator per visible group.
  let remaining = width - 2 * size;
  for (const group of groups) {
    const slots = Math.max(0, Math.floor((remaining - gap) / size));
    const row = group.slice(0, slots);
    if (row.length) {
      visible.push(row);
      remaining -= gap + row.length * size;
    }
    overflow.push(...group.slice(slots));
  }
  return { visible, overflow };
}
