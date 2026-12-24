import {
  checkInWeek,
  recentStudyStreak,
  studyDateKey,
  studyWeekSeconds,
  todayStudySeconds,
  untilStudyReset,
  weekDayIndex,
} from './studyTime';

it('marks today only when confirmed, and never marks future or previous-week dates', () => {
  const dates = ['2026-12-20', '2026-12-21', '2026-12-24', '2026-12-25'];
  const today = '2026-12-24';
  expect(
    checkInWeek(today, dates, true)
      .filter((day) => day.active)
      .map((day) => day.label),
  ).toEqual(['T2', 'T5']);
  expect(
    checkInWeek(today, dates, false)
      .filter((day) => day.active)
      .map((day) => day.label),
  ).toEqual(['T2']);
});

it('leaves the check-in on the correct weekday across midnight and New Year', () => {
  const dates = ['2026-12-31'];
  const friday = studyDateKey(new Date('2026-12-31T17:00:00Z'));
  expect(
    checkInWeek(friday, dates, false)
      .filter((day) => day.active)
      .map((day) => day.label),
  ).toEqual(['T5']);
  expect(
    checkInWeek('2027-01-04', dates, false).some((day) => day.active),
  ).toBe(false);
});

it('moves the current check-in to the new week at midnight in Vietnam', () => {
  const sunday = studyDateKey(new Date('2026-12-13T16:59:59Z'));
  const monday = studyDateKey(new Date('2026-12-13T17:00:00Z'));
  expect(checkInWeek(sunday, [], true).find((day) => day.active)?.label).toBe(
    'CN',
  );
  expect(
    checkInWeek(monday, [sunday], true).find((day) => day.active)?.label,
  ).toBe('T2');
  expect(checkInWeek(monday, [sunday], false).some((day) => day.active)).toBe(
    false,
  );
});

it('keeps the check-in and chart on the same day at midnight in Vietnam', () => {
  const sunday = studyDateKey(new Date('2026-12-13T16:59:59Z'));
  const monday = studyDateKey(new Date('2026-12-13T17:00:00Z'));
  expect(sunday).toBe('2026-12-13');
  expect(weekDayIndex(sunday)).toBe(6);
  expect(monday).toBe('2026-12-14');
  expect(weekDayIndex(monday)).toBe(0);
  const secondMs = 1000;
  const dayMs = 86_400_000;
  expect(untilStudyReset(Date.parse('2026-12-13T16:59:59Z'))).toBe(secondMs);
  expect(untilStudyReset(Date.parse('2026-12-13T17:00:00Z'))).toBe(dayMs);
});

it('counts only the ongoing run through today or yesterday', () => {
  const study = 360;
  expect(recentStudyStreak([study, 0, study, study])).toBe(2);
  expect(recentStudyStreak([study, study, 0])).toBe(2);
  expect(recentStudyStreak([study, study, 0, 0])).toBe(0);
  expect(recentStudyStreak([0, 0, 0])).toBe(0);
  expect(recentStudyStreak([])).toBeUndefined();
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
