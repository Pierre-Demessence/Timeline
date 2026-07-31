import type { Id, TimePoint, WorldEvent } from './types';

const EPSILON = 1e-9;

/** Human-readable rendering of an abstract time point. Centralized so a future
 * per-world calendar/display format can replace this in one place. */
export function formatTimePoint(tp: TimePoint): string {
  const rounded = Math.round(tp.value * 1e6) / 1e6;
  return `Year ${rounded}`;
}

export type ResolvedDate =
  | { status: 'absolute'; value: number }
  | { status: 'floating' };

export type DateIssue =
  | { kind: 'conflict'; eventId: Id; absolute: number; computed: number }
  | { kind: 'cycle'; eventId: Id }
  | { kind: 'dangling'; eventId: Id; missingEventId: Id };

export type EventResolution = {
  eventId: Id;
  date: ResolvedDate;
  issues: DateIssue[];
};

/**
 * Resolve every event's absolute date by walking `relativeTo` chains and summing
 * signed offsets until an absolute anchor is reached. Events that never reach an
 * absolute anchor are `floating`. Detects conflicts (absolute vs computed),
 * cycles, and dangling anchors; the stored `absoluteDate` always wins for the
 * resolved value.
 */
export function resolveEventDates(events: WorldEvent[]): Map<Id, EventResolution> {
  const byId = new Map<Id, WorldEvent>(events.map((e) => [e.id, e]));
  const memo = new Map<Id, ResolvedDate>();
  const issuesByEvent = new Map<Id, DateIssue[]>();

  const addIssue = (id: Id, issue: DateIssue): void => {
    const list = issuesByEvent.get(id);
    if (list) list.push(issue);
    else issuesByEvent.set(id, [issue]);
  };

  const compute = (id: Id, stack: Set<Id>): ResolvedDate => {
    const cached = memo.get(id);
    if (cached) return cached;

    const event = byId.get(id);
    if (!event) return { status: 'floating' };

    stack.add(id);

    let anchorValue: number | null = null;
    const anchor = event.relativeTo;
    if (anchor) {
      if (!byId.has(anchor.eventId)) {
        addIssue(id, { kind: 'dangling', eventId: id, missingEventId: anchor.eventId });
      } else if (stack.has(anchor.eventId)) {
        addIssue(id, { kind: 'cycle', eventId: id });
      } else {
        const anchorDate = compute(anchor.eventId, stack);
        if (anchorDate.status === 'absolute') {
          const signed = anchor.direction === 'after' ? anchor.offset : -anchor.offset;
          anchorValue = anchorDate.value + signed;
        }
      }
    }

    let result: ResolvedDate;
    if (event.absoluteDate) {
      const abs = event.absoluteDate.value;
      if (anchorValue !== null && Math.abs(anchorValue - abs) > EPSILON) {
        addIssue(id, { kind: 'conflict', eventId: id, absolute: abs, computed: anchorValue });
      }
      result = { status: 'absolute', value: abs };
    } else if (anchorValue !== null) {
      result = { status: 'absolute', value: anchorValue };
    } else {
      result = { status: 'floating' };
    }

    stack.delete(id);
    memo.set(id, result);
    return result;
  };

  const resolutions = new Map<Id, EventResolution>();
  for (const event of events) {
    const date = compute(event.id, new Set<Id>());
    resolutions.set(event.id, {
      eventId: event.id,
      date,
      issues: issuesByEvent.get(event.id) ?? [],
    });
  }
  return resolutions;
}

export type TimelineEntry = {
  event: WorldEvent;
  resolution: EventResolution;
};

/**
 * Split events into a date-ordered list (those with a resolved absolute date,
 * ascending) and a floating list (relative-only chains with no absolute anchor).
 */
export function buildTimeline(events: WorldEvent[]): {
  dated: TimelineEntry[];
  floating: TimelineEntry[];
} {
  const resolutions = resolveEventDates(events);
  const dated: TimelineEntry[] = [];
  const floating: TimelineEntry[] = [];

  for (const event of events) {
    const resolution = resolutions.get(event.id)!;
    const entry: TimelineEntry = { event, resolution };
    if (resolution.date.status === 'absolute') dated.push(entry);
    else floating.push(entry);
  }

  dated.sort((a, b) => {
    const av = a.resolution.date.status === 'absolute' ? a.resolution.date.value : 0;
    const bv = b.resolution.date.status === 'absolute' ? b.resolution.date.value : 0;
    return av - bv;
  });

  return { dated, floating };
}
