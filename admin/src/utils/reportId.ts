/**
 * Reports have no separate human-friendly sequence column -- unlike Prompt
 * 20 §10's "#CARZ-000123" example, every other entity in this schema (cars,
 * dealers, users, ...) is identified purely by UUID with no parallel
 * display-ID convention, so adding one just for reports would be schema
 * scope creep. This formats the existing UUID PK into the same visual
 * shape instead: a short, stable, uppercase prefix.
 */
export function formatReportId(id: string): string {
  return `#RPT-${id.slice(0, 8).toUpperCase()}`;
}
