import { describe, expect, it } from 'vitest';
import type { WorldEvent } from './types';
import { buildTimeline, formatTimePoint, resolveEventDates } from './time';

function makeEvent(partial: Partial<WorldEvent> & Pick<WorldEvent, 'id'>): WorldEvent {
  return {
    worldId: 'w1',
    title: partial.id,
    ...partial,
  };
}

describe('formatTimePoint', () => {
  it('renders an abstract year label', () => {
    expect(formatTimePoint({ value: 512 })).toBe('Year 512');
    expect(formatTimePoint({ value: 512.5 })).toBe('Year 512.5');
  });
});

describe('resolveEventDates', () => {
  it('uses an absolute date directly', () => {
    const events = [makeEvent({ id: 'a', absoluteDate: { value: 100 } })];
    const res = resolveEventDates(events).get('a')!;
    expect(res.date).toEqual({ status: 'absolute', value: 100 });
    expect(res.issues).toHaveLength(0);
  });

  it('resolves a relative "after" chain to an absolute value', () => {
    const events = [
      makeEvent({ id: 'a', absoluteDate: { value: 100 } }),
      makeEvent({ id: 'b', relativeTo: { eventId: 'a', offset: 10, direction: 'after' } }),
      makeEvent({ id: 'c', relativeTo: { eventId: 'b', offset: 5, direction: 'after' } }),
    ];
    const res = resolveEventDates(events);
    expect(res.get('b')!.date).toEqual({ status: 'absolute', value: 110 });
    expect(res.get('c')!.date).toEqual({ status: 'absolute', value: 115 });
  });

  it('resolves a relative "before" offset', () => {
    const events = [
      makeEvent({ id: 'a', absoluteDate: { value: 100 } }),
      makeEvent({ id: 'b', relativeTo: { eventId: 'a', offset: 30, direction: 'before' } }),
    ];
    expect(resolveEventDates(events).get('b')!.date).toEqual({ status: 'absolute', value: 70 });
  });

  it('marks relative-only chains without an anchor as floating', () => {
    const events = [
      makeEvent({ id: 'b', relativeTo: { eventId: 'a', offset: 10, direction: 'after' } }),
    ];
    const res = resolveEventDates(events).get('b')!;
    expect(res.date.status).toBe('floating');
    expect(res.issues).toContainEqual({ kind: 'dangling', eventId: 'b', missingEventId: 'a' });
  });

  it('flags a conflict when absolute and relative disagree', () => {
    const events = [
      makeEvent({ id: 'a', absoluteDate: { value: 100 } }),
      makeEvent({
        id: 'b',
        absoluteDate: { value: 200 },
        relativeTo: { eventId: 'a', offset: 10, direction: 'after' },
      }),
    ];
    const res = resolveEventDates(events).get('b')!;
    expect(res.date).toEqual({ status: 'absolute', value: 200 });
    expect(res.issues).toContainEqual({ kind: 'conflict', eventId: 'b', absolute: 200, computed: 110 });
  });

  it('does not flag a conflict when absolute and relative agree', () => {
    const events = [
      makeEvent({ id: 'a', absoluteDate: { value: 100 } }),
      makeEvent({
        id: 'b',
        absoluteDate: { value: 110 },
        relativeTo: { eventId: 'a', offset: 10, direction: 'after' },
      }),
    ];
    expect(resolveEventDates(events).get('b')!.issues).toHaveLength(0);
  });

  it('detects a relative-date cycle', () => {
    const events = [
      makeEvent({ id: 'a', relativeTo: { eventId: 'b', offset: 10, direction: 'after' } }),
      makeEvent({ id: 'b', relativeTo: { eventId: 'a', offset: 10, direction: 'after' } }),
    ];
    const res = resolveEventDates(events);
    expect(res.get('a')!.date.status).toBe('floating');
    const cycleReported =
      res.get('a')!.issues.some((i) => i.kind === 'cycle') ||
      res.get('b')!.issues.some((i) => i.kind === 'cycle');
    expect(cycleReported).toBe(true);
  });
});

describe('buildTimeline', () => {
  it('orders dated events ascending and separates floating ones', () => {
    const events = [
      makeEvent({ id: 'late', absoluteDate: { value: 300 } }),
      makeEvent({ id: 'early', absoluteDate: { value: 100 } }),
      makeEvent({ id: 'mid', relativeTo: { eventId: 'early', offset: 50, direction: 'after' } }),
      makeEvent({ id: 'floaty', relativeTo: { eventId: 'ghost', offset: 5, direction: 'after' } }),
    ];
    const { dated, floating } = buildTimeline(events);
    expect(dated.map((d) => d.event.id)).toEqual(['early', 'mid', 'late']);
    expect(floating.map((f) => f.event.id)).toEqual(['floaty']);
  });
});
