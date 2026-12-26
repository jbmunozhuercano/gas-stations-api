export function splitSchedule(horario: string | null | undefined): string[] {
  if (!horario) return [];
  return horario
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);
}
