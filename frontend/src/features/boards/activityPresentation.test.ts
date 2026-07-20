import { describe, expect, it } from 'vitest'
import type { ActivityEvent } from '../../types/activity'
import {
  filterActivityEvents,
  formatRelativeActivityTime,
  getActivityDateGroup,
  getActivityFilter,
  getActivityPresentation,
  getActivityVariant,
  groupActivityEventsByDate,
} from './activityPresentation'

const DEFAULT_EVENT: ActivityEvent = {
  id: 1,
  actorId: 10,
  actorDisplayName: 'Sai',
  eventType: 'TASK_CREATED',
  message: 'Task "Write tests" was created in column "To Do".',
  boardId: 100,
  columnId: 200,
  taskId: 300,
  createdAt: '2026-07-17T12:00:00Z',
}

function createEvent(
  overrides: Partial<ActivityEvent>,
): ActivityEvent {
  return {
    ...DEFAULT_EVENT,
    ...overrides,
  }
}

describe('activity filtering', () => {
  it.each([
    ['TASK_CREATED', 'tasks'],
    ['TASK_UPDATED', 'tasks'],
    ['TASK_MOVED', 'tasks'],
    ['TASK_DELETED', 'tasks'],
    ['COLUMN_CREATED', 'columns'],
    ['COLUMN_UPDATED', 'columns'],
    ['COLUMN_DELETED', 'columns'],
    ['MEMBER_ADDED', 'members'],
    ['MEMBER_REMOVED', 'members'],
    ['BOARD_CREATED', null],
    ['BOARD_UPDATED', null],
    ['CUSTOM_EVENT', null],
  ] as const)(
    'maps %s to %s',
    (eventType, expectedFilter) => {
      expect(getActivityFilter(eventType)).toBe(
        expectedFilter,
      )
    },
  )

  it('preserves all events and their order for the All filter', () => {
    const events = [
      createEvent({
        id: 1,
        eventType: 'BOARD_UPDATED',
      }),
      createEvent({
        id: 2,
        eventType: 'TASK_MOVED',
      }),
      createEvent({
        id: 3,
        eventType: 'MEMBER_ADDED',
      }),
    ]

    expect(
      filterActivityEvents(events, 'all'),
    ).toEqual(events)
  })

  it.each([
    {
      filter: 'tasks',
      expectedIds: [2, 5],
    },
    {
      filter: 'columns',
      expectedIds: [3],
    },
    {
      filter: 'members',
      expectedIds: [4],
    },
  ] as const)(
    'returns only $filter activity',
    ({ filter, expectedIds }) => {
      const events = [
        createEvent({
          id: 1,
          eventType: 'BOARD_UPDATED',
        }),
        createEvent({
          id: 2,
          eventType: 'TASK_CREATED',
        }),
        createEvent({
          id: 3,
          eventType: 'COLUMN_UPDATED',
        }),
        createEvent({
          id: 4,
          eventType: 'MEMBER_REMOVED',
        }),
        createEvent({
          id: 5,
          eventType: 'TASK_DELETED',
        }),
      ]

      expect(
        filterActivityEvents(events, filter).map(
          (event) => event.id,
        ),
      ).toEqual(expectedIds)
    },
  )
})

describe('activity date grouping', () => {
  const now = new Date(2026, 6, 20, 12, 0, 0)

  function localTimestamp(
    year: number,
    monthIndex: number,
    day: number,
    hour: number,
  ): string {
    return new Date(
      year,
      monthIndex,
      day,
      hour,
      0,
      0,
    ).toISOString()
  }

  it.each([
    [
      localTimestamp(2026, 6, 20, 0),
      'today',
    ],
    [
      localTimestamp(2026, 6, 19, 23),
      'yesterday',
    ],
    [
      localTimestamp(2026, 6, 18, 23),
      'earlier',
    ],
    [
      'not-a-date',
      'earlier',
    ],
  ] as const)(
    'groups %s as %s',
    (createdAt, expectedGroup) => {
      expect(
        getActivityDateGroup(createdAt, now),
      ).toBe(expectedGroup)
    },
  )

  it('returns Today, Yesterday, and Earlier in display order', () => {
    const events = [
      createEvent({
        id: 1,
        createdAt: localTimestamp(
          2026,
          6,
          18,
          10,
        ),
      }),
      createEvent({
        id: 2,
        createdAt: localTimestamp(
          2026,
          6,
          20,
          11,
        ),
      }),
      createEvent({
        id: 3,
        createdAt: localTimestamp(
          2026,
          6,
          19,
          23,
        ),
      }),
      createEvent({
        id: 4,
        createdAt: localTimestamp(
          2026,
          6,
          20,
          9,
        ),
      }),
    ]

    const groups = groupActivityEventsByDate(
      events,
      now,
    )

    expect(
      groups.map((group) => group.dateGroup),
    ).toEqual([
      'today',
      'yesterday',
      'earlier',
    ])
    expect(
      groups.map((group) =>
        group.events.map((event) => event.id),
      ),
    ).toEqual([
      [2, 4],
      [3],
      [1],
    ])
  })

  it('omits empty date groups', () => {
    const groups = groupActivityEventsByDate(
      [
        createEvent({
          id: 1,
          createdAt: localTimestamp(
            2026,
            6,
            20,
            8,
          ),
        }),
      ],
      now,
    )

    expect(groups).toHaveLength(1)
    expect(groups[0].dateGroup).toBe('today')
    expect(groups[0].events).toHaveLength(1)
  })
})

describe('getActivityVariant', () => {
  it.each([
    ['BOARD_CREATED', 'create'],
    ['COLUMN_CREATED', 'create'],
    ['TASK_CREATED', 'create'],
    ['BOARD_UPDATED', 'update'],
    ['TASK_UPDATED', 'update'],
    ['TASK_MOVED', 'move'],
    ['MEMBER_ADDED', 'create'],
    ['MEMBER_REMOVED', 'delete'],
    ['BOARD_DELETED', 'delete'],
    ['COLUMN_DELETED', 'delete'],
    ['TASK_DELETED', 'delete'],
    ['CUSTOM_EVENT', 'neutral'],
  ] as const)(
    'maps %s to the %s presentation variant',
    (eventType, expectedVariant) => {
      expect(getActivityVariant(eventType)).toBe(expectedVariant)
    },
  )
})

describe('getActivityPresentation', () => {
  it.each([
    {
      eventType: 'MEMBER_ADDED',
      backendMessage: 'Sai added Saife to board Calculating.',
      expectedMessage: 'Sai added Saife to the board “Calculating”',
      expectedVariant: 'create',
    },
    {
      eventType: 'MEMBER_REMOVED',
      backendMessage: 'Sai removed Saife from board Calculating.',
      expectedMessage: 'Sai removed Saife from the board “Calculating”',
      expectedVariant: 'delete',
    },
    {
      eventType: 'BOARD_CREATED',
      backendMessage: 'Board "Release Planning" was created.',
      expectedMessage: 'Sai created the board “Release Planning”',
      expectedVariant: 'create',
    },
    {
      eventType: 'BOARD_UPDATED',
      backendMessage: 'Board "Release Planning" was updated.',
      expectedMessage: 'Sai updated the board “Release Planning”',
      expectedVariant: 'update',
    },
    {
      eventType: 'BOARD_DELETED',
      backendMessage: 'Board "Release Planning" was deleted.',
      expectedMessage: 'Sai deleted the board “Release Planning”',
      expectedVariant: 'delete',
    },
    {
      eventType: 'COLUMN_CREATED',
      backendMessage:
        'Column "Review" was created in board "Release Planning".',
      expectedMessage:
        'Sai added the column “Review” to the board “Release Planning”',
      expectedVariant: 'create',
    },
    {
      eventType: 'COLUMN_UPDATED',
      backendMessage:
        'Column renamed from "To Do" to "Ready" in board "Release Planning".',
      expectedMessage:
        'Sai renamed the column “To Do” to “Ready” in the board “Release Planning”',
      expectedVariant: 'update',
    },
    {
      eventType: 'COLUMN_UPDATED',
      backendMessage:
        'Column "Review" moved from position 0 to position 2 in board "Release Planning".',
      expectedMessage:
        'Sai moved the column “Review” from position 0 to 2 in the board “Release Planning”',
      expectedVariant: 'move',
    },
    {
      eventType: 'COLUMN_UPDATED',
      backendMessage:
        'Column renamed from "To Do" to "Ready" and moved from position 0 to position 2 in board "Release Planning".',
      expectedMessage:
        'Sai renamed the column “To Do” to “Ready” and moved it from position 0 to 2 in the board “Release Planning”',
      expectedVariant: 'update',
    },
    {
      eventType: 'COLUMN_UPDATED',
      backendMessage:
        'Column "Review" was updated in board "Release Planning".',
      expectedMessage:
        'Sai updated the column “Review” in the board “Release Planning”',
      expectedVariant: 'update',
    },
    {
      eventType: 'COLUMN_DELETED',
      backendMessage:
        'Column "Review" was deleted from board "Release Planning".',
      expectedMessage:
        'Sai deleted the column “Review” from the board “Release Planning”',
      expectedVariant: 'delete',
    },
    {
      eventType: 'TASK_CREATED',
      backendMessage:
        'Task "Write tests" was created in column "To Do".',
      expectedMessage: 'Sai added the task “Write tests” to the column “To Do”',
      expectedVariant: 'create',
    },
    {
      eventType: 'TASK_UPDATED',
      backendMessage:
        'Task "Write tests" was updated in column "To Do".',
      expectedMessage: 'Sai updated the task “Write tests” in the column “To Do”',
      expectedVariant: 'update',
    },
    {
      eventType: 'TASK_MOVED',
      backendMessage:
        'Task "Write tests" was moved from column "To Do" to column "Review".',
      expectedMessage:
        'Sai moved the task “Write tests” from the column “To Do” to “Review”',
      expectedVariant: 'move',
    },
    {
      eventType: 'TASK_MOVED',
      backendMessage:
        'Task "Write tests" was moved from position 3 to position 1 in column "Review".',
      expectedMessage:
        'Sai moved the task “Write tests” from position 3 to position 1 in the column “Review”',
      expectedVariant: 'move',
    },
    {
      eventType: 'TASK_MOVED',
      backendMessage:
        'Task "Write tests" was moved from column "To Do" at position 3 to column "Review" at position 2.',
      expectedMessage:
        'Sai moved the task “Write tests” from position 3 in the column “To Do” to position 2 in “Review”',
      expectedVariant: 'move',
    },
    {
      eventType: 'TASK_DELETED',
      backendMessage:
        'Task "Write tests" was deleted from column "Review".',
      expectedMessage: 'Sai deleted the task “Write tests” from the column “Review”',
      expectedVariant: 'delete',
    },
  ] as const)(
    'formats $eventType as natural actor-first activity text',
    ({
      eventType,
      backendMessage,
      expectedMessage,
      expectedVariant,
    }) => {
      const presentation = getActivityPresentation(
        createEvent({
          eventType,
          message: backendMessage,
        }),
      )

      expect(presentation).toEqual({
        message: expectedMessage,
        variant: expectedVariant,
      })

      expect(presentation.message).not.toMatch(/\.$/)
    },
  )

  it('keeps an unmatched backend message as a safe fallback', () => {
    const presentation = getActivityPresentation(
      createEvent({
        eventType: 'CUSTOM_EVENT',
        message: 'A future activity format was recorded.',
      }),
    )

    expect(presentation).toEqual({
      message: 'Sai · A future activity format was recorded',
      variant: 'neutral',
    })
  })

  it.each([
    {
      eventType: 'MEMBER_ADDED',
      storedMessage:
        'Sai added Saife to board Calculating.',
      expectedMessage:
        'meh added Saife to the board “Calculating”',
    },
    {
      eventType: 'MEMBER_REMOVED',
      storedMessage:
        'Sai removed Saife from board Calculating.',
      expectedMessage:
        'meh removed Saife from the board “Calculating”',
    },
  ])(
    'uses the current actor name for historical $eventType activity',
    ({
      eventType,
      storedMessage,
      expectedMessage,
    }) => {
      const presentation =
        getActivityPresentation(
          createEvent({
            actorDisplayName: 'meh',
            eventType,
            message: storedMessage,
          }),
        )

      expect(presentation.message).toBe(
        expectedMessage,
      )
      expect(presentation.message).not.toContain(
        'meh · Sai',
      )
    },
  )

  it('does not duplicate an actor already present in a fallback message', () => {
    const presentation = getActivityPresentation(
      createEvent({
        eventType: 'FUTURE_MEMBER_EVENT',
        message: 'Sai performed a future membership action.',
      }),
    )

    expect(presentation).toEqual({
      message: 'Sai performed a future membership action',
      variant: 'neutral',
    })
  })

  it('uses a neutral actor label when the display name is blank', () => {
    const presentation = getActivityPresentation(
      createEvent({
        actorDisplayName: '   ',
        eventType: 'TASK_CREATED',
        message:
          'Task "Write tests" was created in column "To Do".',
      }),
    )

    expect(presentation.message).toBe(
      'Someone added the task “Write tests” to the column “To Do”',
    )
  })

  it('does not reinterpret persisted zero-based position values', () => {
    const presentation = getActivityPresentation(
      createEvent({
        eventType: 'COLUMN_UPDATED',
        message:
          'Column "Review" moved from position 0 to position 1 in board "Release Planning".',
      }),
    )

    expect(presentation.message).toBe(
      'Sai moved the column “Review” from position 0 to 1 in the board “Release Planning”',
    )
  })
})

describe('formatRelativeActivityTime', () => {
  const now = new Date('2026-07-17T12:00:00Z')

  it.each([
    ['2026-07-17T11:59:59Z', 'Just now'],
    ['2026-07-17T11:59:16Z', 'Just now'],
    ['2026-07-17T11:59:15Z', '1m ago'],
    ['2026-07-17T11:58:01Z', '1m ago'],
    ['2026-07-17T11:58:00Z', '2m ago'],
    ['2026-07-17T11:00:01Z', '59m ago'],
    ['2026-07-17T11:00:00Z', '1h ago'],
    ['2026-07-16T12:00:00Z', '1d ago'],
    ['2026-07-10T12:00:00Z', '1w ago'],
  ])(
    'formats %s as %s',
    (createdAt, expectedLabel) => {
      expect(formatRelativeActivityTime(createdAt, now)).toBe(
        expectedLabel,
      )
    },
  )

  it('returns a safe label for an invalid timestamp', () => {
    expect(formatRelativeActivityTime('not-a-date', now)).toBe(
      'Recently',
    )
  })

  it('uses a calendar date for activity older than four weeks', () => {
    const label = formatRelativeActivityTime(
      '2026-05-01T12:00:00Z',
      now,
    )

    expect(label).not.toContain('ago')
    expect(label).toContain('2026')
  })
})
