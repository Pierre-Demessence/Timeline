import type { Character, Id, WorldData } from './types';
import { resolveEventDates } from './time';

export type Severity = 'error' | 'warning' | 'info';

export type EntityRef = { kind: 'world' | 'character' | 'event'; id: Id };

export type Diagnostic = {
  id: string;
  severity: Severity;
  message: string;
  entityRefs: EntityRef[];
};

type Check = (data: WorldData) => Diagnostic[];

function checkEventDates({ events }: WorldData): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const titleOf = new Map<Id, string>(events.map((e) => [e.id, e.title]));
  const resolutions = resolveEventDates(events);

  for (const resolution of resolutions.values()) {
    const title = titleOf.get(resolution.eventId) ?? 'event';
    for (const issue of resolution.issues) {
      if (issue.kind === 'conflict') {
        diagnostics.push({
          id: 'event.date-conflict',
          severity: 'warning',
          message: `"${title}" has an absolute date (${issue.absolute}) that conflicts with its relative date (computed ${issue.computed}). The absolute date is used.`,
          entityRefs: [{ kind: 'event', id: issue.eventId }],
        });
      } else if (issue.kind === 'cycle') {
        diagnostics.push({
          id: 'event.date-cycle',
          severity: 'error',
          message: `"${title}" is part of a relative-date cycle and cannot be placed on the timeline.`,
          entityRefs: [{ kind: 'event', id: issue.eventId }],
        });
      } else {
        diagnostics.push({
          id: 'event.dangling-anchor',
          severity: 'error',
          message: `"${title}" is dated relative to an event that no longer exists.`,
          entityRefs: [{ kind: 'event', id: issue.eventId }],
        });
      }
    }
  }
  return diagnostics;
}

function checkDeathBeforeBirth({ characters }: WorldData): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const character of characters) {
    if (character.birth && character.death && character.death.value < character.birth.value) {
      diagnostics.push({
        id: 'character.death-before-birth',
        severity: 'error',
        message: `${character.name} dies (${character.death.value}) before being born (${character.birth.value}).`,
        entityRefs: [{ kind: 'character', id: character.id }],
      });
    }
  }
  return diagnostics;
}

function checkChildBeforeParent({ characters }: WorldData): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const byId = new Map<Id, Character>(characters.map((c) => [c.id, c]));
  for (const child of characters) {
    if (!child.birth) continue;
    for (const parentId of child.parentIds) {
      const parent = byId.get(parentId);
      if (parent?.birth && child.birth.value < parent.birth.value) {
        diagnostics.push({
          id: 'relation.child-before-parent',
          severity: 'warning',
          message: `${child.name} (born ${child.birth.value}) is born before their parent ${parent.name} (born ${parent.birth.value}).`,
          entityRefs: [
            { kind: 'character', id: child.id },
            { kind: 'character', id: parent.id },
          ],
        });
      }
    }
  }
  return diagnostics;
}

function checkSelfRelation({ characters }: WorldData): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const character of characters) {
    if (character.parentIds.includes(character.id) || character.partnerIds.includes(character.id)) {
      diagnostics.push({
        id: 'relation.self-relation',
        severity: 'error',
        message: `${character.name} is related to themselves.`,
        entityRefs: [{ kind: 'character', id: character.id }],
      });
    }
  }
  return diagnostics;
}

function findAncestryCycleMembers(characters: Character[]): Set<Id> {
  const byId = new Map<Id, Character>(characters.map((c) => [c.id, c]));
  const color = new Map<Id, 0 | 1 | 2>();
  const stack: Id[] = [];
  const inCycle = new Set<Id>();

  const visit = (id: Id): void => {
    color.set(id, 1);
    stack.push(id);
    const character = byId.get(id);
    if (character) {
      for (const parentId of character.parentIds) {
        if (parentId === id || !byId.has(parentId)) continue;
        const parentColor = color.get(parentId) ?? 0;
        if (parentColor === 1) {
          const from = stack.indexOf(parentId);
          for (let i = from; i < stack.length; i += 1) inCycle.add(stack[i]);
        } else if (parentColor === 0) {
          visit(parentId);
        }
      }
    }
    stack.pop();
    color.set(id, 2);
  };

  for (const character of characters) {
    if ((color.get(character.id) ?? 0) === 0) visit(character.id);
  }
  return inCycle;
}

function checkAncestryCycle({ characters }: WorldData): Diagnostic[] {
  const members = findAncestryCycleMembers(characters);
  const diagnostics: Diagnostic[] = [];
  for (const character of characters) {
    if (members.has(character.id)) {
      diagnostics.push({
        id: 'relation.ancestry-cycle',
        severity: 'error',
        message: `${character.name} is part of an impossible ancestry loop (an ancestor is also a descendant).`,
        entityRefs: [{ kind: 'character', id: character.id }],
      });
    }
  }
  return diagnostics;
}

const CHECKS: Check[] = [
  checkEventDates,
  checkDeathBeforeBirth,
  checkChildBeforeParent,
  checkSelfRelation,
  checkAncestryCycle,
];

/** Run every registered consistency check over a world and return all diagnostics. */
export function validateWorld(data: WorldData): Diagnostic[] {
  return CHECKS.flatMap((check) => check(data));
}

/** Group diagnostics by the entity id they reference, for inline display. */
export function diagnosticsByEntity(diagnostics: Diagnostic[]): Map<Id, Diagnostic[]> {
  const map = new Map<Id, Diagnostic[]>();
  for (const diagnostic of diagnostics) {
    for (const ref of diagnostic.entityRefs) {
      const list = map.get(ref.id);
      if (list) list.push(diagnostic);
      else map.set(ref.id, [diagnostic]);
    }
  }
  return map;
}

export function highestSeverity(diagnostics: Diagnostic[]): Severity | null {
  if (diagnostics.some((d) => d.severity === 'error')) return 'error';
  if (diagnostics.some((d) => d.severity === 'warning')) return 'warning';
  if (diagnostics.some((d) => d.severity === 'info')) return 'info';
  return null;
}
