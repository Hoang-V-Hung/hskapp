import {
  studyDateKey,
  studyWeekSeconds,
  todayStudySeconds,
  weekDayIndex,
} from './studyTime';

it('keeps the check-in and chart on the same day at midnight in Vietnam', () => {
  const sunday = studyDateKey(new Date('2026-12-13T16:59:59Z'));
  const monday = studyDateKey(new Date('2026-12-13T17:00:00Z'));
  expect(sunday).toBe('2026-12-13');
  expect(weekDayIndex(sunday)).toBe(6);
  expect(monday).toBe('2026-12-14');
  expect(weekDayIndex(monday)).toBe(0);
});

it('uses precise seconds including zero in preference to hours', () => {
  const shortSession = 17;
  const recordedSeconds = [0, shortSession];
  expect(todayStudySeconds({ timeToday: 1, timeTodaySeconds: 0 })).toBe(0);
  expect(
    studyWeekSeconds({
      chart7Days: [1, 1],
      chart7DaysSeconds: recordedSeconds,
    }),
  ).toEqual(recordedSeconds);
});

it('converts legacy hours and handles an unloaded dashboard', () => {
  const halfHour = 0.5;
  const halfHourInSeconds = 1800;
  const hourInSeconds = 3600;
  expect(todayStudySeconds({ timeToday: halfHour })).toBe(halfHourInSeconds);
  expect(studyWeekSeconds({ chart7Days: [halfHour, 1] })).toEqual([
    halfHourInSeconds,
    hourInSeconds,
  ]);
  expect(todayStudySeconds()).toBe(0);
  expect(studyWeekSeconds()).toEqual([]);
});
