export type Interval = { startsAt: Date; endsAt: Date; status?: string };

export type SlotInput = {
  date: string; // YYYY-MM-DD, in the shop's local time
  opens: string; // HH:MM or HH:MM:SS
  closes: string;
  closed: boolean;
  stepMinutes: number;
  durationMinutes: number;
  busy: Interval[];
  now: Date;
  leadMinutes?: number; // minimum notice before a booking
};

// The shop is in a region that stays at UTC-03:00 all year. The offset is
// explicit so the result never depends on the server's own time zone.
const OFFSET = '-03:00';
const OFFSET_MS = 3 * 60 * 60_000;
const MINUTE = 60_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}(:\d{2})?$/;

const at = (date: string, time: string) => new Date(`${date}T${time.slice(0, 5)}:00${OFFSET}`);
const isPositiveInteger = (n: number) => Number.isInteger(n) && n > 0;

/** Half-open intervals: a booking that ends at 14:00 does not block 14:00. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

/** Start times that fit the service, inside opening hours, without a clash. */
export function availableSlots(input: SlotInput): Date[] {
  const { date, opens, closes, stepMinutes, durationMinutes, now } = input;
  if (!DATE.test(date) || !TIME.test(opens) || !TIME.test(closes)) {
    throw new Error('Invalid date or opening hours.');
  }

  const start = at(date, opens);
  const end = at(date, closes);
  if (
    !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) ||
    !isPositiveInteger(stepMinutes) || !isPositiveInteger(durationMinutes)
  ) {
    throw new Error('Invalid opening hours.');
  }

  // JavaScript may turn 2030-02-30 into 2 March instead of rejecting it.
  if (new Date(start.getTime() - OFFSET_MS).toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid date.');
  }

  if (input.closed) return [];
  if (start >= end) throw new Error('Invalid opening hours.');

  const earliest = now.getTime() + (input.leadMinutes ?? 0) * MINUTE;
  const busy = input.busy.filter((b) => b.status !== 'cancelled');
  const slots: Date[] = [];

  for (let t = start.getTime(); t + durationMinutes * MINUTE <= end.getTime(); t += stepMinutes * MINUTE) {
    if (t <= now.getTime() || t < earliest) continue;
    const slot = { startsAt: new Date(t), endsAt: new Date(t + durationMinutes * MINUTE) };
    if (!busy.some((b) => overlaps(slot, b))) slots.push(slot.startsAt);
  }
  return slots;
}
