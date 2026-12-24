/** Progress through a learning path: the average over all of its courses. */
export function pathProgress(courseIds: string[], percentByCourse: Map<string, number>): { state: "none" | "active" | "completed"; percent: number } {
  if (!courseIds.some((id) => percentByCourse.has(id))) return { state: "none", percent: 0 };
  const percent = Math.floor(courseIds.reduce((s, id) => s + (percentByCourse.get(id) ?? 0), 0) / courseIds.length);
  return { state: percent >= 100 ? "completed" : "active", percent };
}
