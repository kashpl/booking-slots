import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableSlots, type SlotInput } from './slots.ts';

const base: SlotInput = {
  date: '2030-10-07', opens: '09:00', closes: '12:00', closed: false,
  stepMinutes: 30, durationMinutes: 60, busy: [], now: new Date('2030-10-01T12:00:00Z'),
};
const local = (time: string) => new Date(`2030-10-07T${time}:00-03:00`);
const times = (change: Partial<SlotInput> = {}) =>
  availableSlots({ ...base, ...change }).map((d) => new Date(d.getTime() - 3 * 3_600_000).toISOString().slice(11, 16));

test('the last slot must end by closing time', () => {
  assert.deepEqual(times(), ['09:00', '09:30', '10:00', '10:30', '11:00']);
});

test('a booking blocks overlapping slots, but not the one that starts when it ends', () => {
  const busy = [{ startsAt: local('10:00'), endsAt: local('10:30') }];
  assert.deepEqual(times({ busy }), ['09:00', '10:30', '11:00']);
});

test('a cancelled booking frees its time', () => {
  const busy = [{ startsAt: local('09:00'), endsAt: local('12:00'), status: 'cancelled' }];
  assert.equal(times({ busy }).length, 5);
});

test('past times and minimum notice are respected', () => {
  assert.deepEqual(times({ now: local('09:30') }), ['10:00', '10:30', '11:00']);
  assert.deepEqual(times({ now: local('09:30'), leadMinutes: 60 }), ['10:30', '11:00']);
});

test('a closed day has no slots', () => {
  assert.deepEqual(times({ closed: true }), []);
});

test('bad input is rejected instead of guessed', () => {
  for (const change of [
    { date: '2030-02-30' }, { date: '07/10/2030' }, { opens: '9h' }, { opens: '12:00', closes: '09:00' },
    { stepMinutes: 0 }, { durationMinutes: -30 }, { durationMinutes: 1.5 },
  ]) assert.throws(() => times(change), JSON.stringify(change));
});
