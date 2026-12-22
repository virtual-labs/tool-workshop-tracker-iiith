/**
 * How a workshop's ID is shown: "Workshop-P191" while it is planned (no
 * results yet), "Workshop-191" once results are recorded. The number never
 * changes; only the P comes and goes.
 */
export function workshopCode(id: string | number, planned: boolean): string {
  return `Workshop-${planned ? "P" : ""}${id}`;
}
