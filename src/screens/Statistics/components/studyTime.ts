const secondsPerMinute = 60;
const minutesPerHour = 60;
const secondsPerHour = minutesPerHour * secondsPerMinute;

export function formatStudySeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 phút';
  if (seconds < secondsPerMinute) return '<1 phút';
  const totalMinutes = Math.floor(seconds / secondsPerMinute);
  if (totalMinutes < minutesPerHour) return `${totalMinutes} phút`;
  const hours = Math.floor(totalMinutes / minutesPerHour);
  const minutes = totalMinutes % minutesPerHour;
  return minutes > 0 ? `${hours}h ${minutes}p` : `${hours} giờ`;
}

export function fromHours(hours = 0) {
  return hours * secondsPerHour;
}
