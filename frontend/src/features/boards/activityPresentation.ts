import type { ActivityEvent } from '../../types/activity'

export type ActivityVariant =
  | 'create'
  | 'update'
  | 'move'
  | 'delete'
  | 'neutral'

export type ActivityFilter =
  | 'all'
  | 'tasks'
  | 'columns'
  | 'members'

export type ActivityDateGroup =
  | 'today'
  | 'yesterday'
  | 'earlier'

export type GroupedActivityEvents = {
  dateGroup: ActivityDateGroup
  events: ActivityEvent[]
}

const ACTIVITY_DATE_GROUP_ORDER: ActivityDateGroup[] = [
  'today',
  'yesterday',
  'earlier',
]

function startOfLocalDay(value: Date): Date {
  return new Date(
    value.getFullYear(),
    value.getMonth(),
    value.getDate(),
  )
}

export function getActivityFilter(
  eventType: string,
): Exclude<ActivityFilter, 'all'> | null {
  if (eventType.startsWith('TASK_')) {
    return 'tasks'
  }

  if (eventType.startsWith('COLUMN_')) {
    return 'columns'
  }

  if (
    eventType === 'MEMBER_ADDED' ||
    eventType === 'MEMBER_REMOVED'
  ) {
    return 'members'
  }

  return null
}

export function filterActivityEvents(
  events: ActivityEvent[],
  filter: ActivityFilter,
): ActivityEvent[] {
  if (filter === 'all') {
    return events
  }

  return events.filter(
    (event) =>
      getActivityFilter(event.eventType) === filter,
  )
}

export function getActivityDateGroup(
  createdAt: string,
  now: Date = new Date(),
): ActivityDateGroup {
  const eventDate = new Date(createdAt)

  if (
    Number.isNaN(eventDate.getTime()) ||
    Number.isNaN(now.getTime())
  ) {
    return 'earlier'
  }

  const currentDay = startOfLocalDay(now)
  const eventDay = startOfLocalDay(eventDate)
  const yesterday = new Date(currentDay)

  yesterday.setDate(yesterday.getDate() - 1)

  if (eventDay.getTime() === currentDay.getTime()) {
    return 'today'
  }

  if (eventDay.getTime() === yesterday.getTime()) {
    return 'yesterday'
  }

  return 'earlier'
}

export function groupActivityEventsByDate(
  events: ActivityEvent[],
  now: Date = new Date(),
): GroupedActivityEvents[] {
  const groupedEvents = new Map<
    ActivityDateGroup,
    ActivityEvent[]
  >()

  for (const event of events) {
    const dateGroup = getActivityDateGroup(
      event.createdAt,
      now,
    )
    const currentEvents =
      groupedEvents.get(dateGroup) ?? []

    currentEvents.push(event)
    groupedEvents.set(dateGroup, currentEvents)
  }

  return ACTIVITY_DATE_GROUP_ORDER.flatMap(
    (dateGroup) => {
      const dateGroupEvents =
        groupedEvents.get(dateGroup)

      return dateGroupEvents
        ? [{
            dateGroup,
            events: dateGroupEvents,
          }]
        : []
    },
  )
}

type ActivityPresentation = {
  message: string
  variant: ActivityVariant
}

const QUOTED_VALUE = '"([^"]+)"'

function escapeRegularExpression(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripFinalFullStop(value: string): string {
  return value.trim().replace(/\.$/, '')
}

function withActor(actor: string, action: string): string {
  return `${actor} ${stripFinalFullStop(action)}`
}

function formatPosition(value: string): string {
  const numericPosition = Number(value)

  if (!Number.isFinite(numericPosition)) {
    return value
  }

  return String(numericPosition)
}

export function getActivityVariant(eventType: string): ActivityVariant {
  if (eventType === 'MEMBER_ADDED') {
    return 'create'
  }

  if (eventType === 'MEMBER_REMOVED') {
    return 'delete'
  }

  if (eventType.endsWith('_CREATED')) {
    return 'create'
  }

  if (eventType.endsWith('_UPDATED')) {
    return 'update'
  }

  if (eventType.endsWith('_MOVED')) {
    return 'move'
  }

  if (eventType.endsWith('_DELETED')) {
    return 'delete'
  }

  return 'neutral'
}

export function getActivityPresentation(
  event: ActivityEvent,
): ActivityPresentation {
  const actor = event.actorDisplayName.trim() || 'Someone'
  const message = event.message.trim()
  const escapedActor = escapeRegularExpression(actor)

  const memberAdded = message.match(
    new RegExp(`^${escapedActor} added (.+) to board (.+)\\.$`),
  )

  if (event.eventType === 'MEMBER_ADDED' && memberAdded) {
    return {
      message: withActor(
        actor,
        `added ${memberAdded[1]} to the board “${memberAdded[2]}”`,
      ),
      variant: 'create',
    }
  }

  const memberRemoved = message.match(
    new RegExp(`^${escapedActor} removed (.+) from board (.+)\\.$`),
  )

  if (event.eventType === 'MEMBER_REMOVED' && memberRemoved) {
    return {
      message: withActor(
        actor,
        `removed ${memberRemoved[1]} from the board “${memberRemoved[2]}”`,
      ),
      variant: 'delete',
    }
  }

  const boardCreated = message.match(
    new RegExp(`^Board ${QUOTED_VALUE} was created\\.$`),
  )

  if (event.eventType === 'BOARD_CREATED' && boardCreated) {
    return {
      message: withActor(actor, `created the board “${boardCreated[1]}”`),
      variant: 'create',
    }
  }

  const boardUpdated = message.match(
    new RegExp(`^Board ${QUOTED_VALUE} was updated\\.$`),
  )

  if (event.eventType === 'BOARD_UPDATED' && boardUpdated) {
    return {
      message: withActor(actor, `updated the board “${boardUpdated[1]}”`),
      variant: 'update',
    }
  }

  const boardDeleted = message.match(
    new RegExp(`^Board ${QUOTED_VALUE} was deleted\\.$`),
  )

  if (event.eventType === 'BOARD_DELETED' && boardDeleted) {
    return {
      message: withActor(actor, `deleted the board “${boardDeleted[1]}”`),
      variant: 'delete',
    }
  }

  const columnCreated = message.match(
    new RegExp(
      `^Column ${QUOTED_VALUE} was created in board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_CREATED' && columnCreated) {
    return {
      message: withActor(
        actor,
        `added the column “${columnCreated[1]}” to the board “${columnCreated[2]}”`,
      ),
      variant: 'create',
    }
  }

  const columnRenamedAndMoved = message.match(
    new RegExp(
      `^Column renamed from ${QUOTED_VALUE} to ${QUOTED_VALUE} and moved from position (\\d+) to position (\\d+) in board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_UPDATED' && columnRenamedAndMoved) {
    return {
      message: withActor(
        actor,
        `renamed the column “${columnRenamedAndMoved[1]}” to “${columnRenamedAndMoved[2]}” and moved it from position ${formatPosition(columnRenamedAndMoved[3])} to ${formatPosition(columnRenamedAndMoved[4])} in the board “${columnRenamedAndMoved[5]}”`,
      ),
      variant: 'update',
    }
  }

  const columnRenamed = message.match(
    new RegExp(
      `^Column renamed from ${QUOTED_VALUE} to ${QUOTED_VALUE} in board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_UPDATED' && columnRenamed) {
    return {
      message: withActor(
        actor,
        `renamed the column “${columnRenamed[1]}” to “${columnRenamed[2]}” in the board “${columnRenamed[3]}”`,
      ),
      variant: 'update',
    }
  }

  const columnMoved = message.match(
    new RegExp(
      `^Column ${QUOTED_VALUE} moved from position (\\d+) to position (\\d+) in board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_UPDATED' && columnMoved) {
    return {
      message: withActor(
        actor,
        `moved the column “${columnMoved[1]}” from position ${formatPosition(columnMoved[2])} to ${formatPosition(columnMoved[3])} in the board “${columnMoved[4]}”`,
      ),
      variant: 'move',
    }
  }

  const columnUpdated = message.match(
    new RegExp(
      `^Column ${QUOTED_VALUE} was updated in board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_UPDATED' && columnUpdated) {
    return {
      message: withActor(
        actor,
        `updated the column “${columnUpdated[1]}” in the board “${columnUpdated[2]}”`,
      ),
      variant: 'update',
    }
  }

  const columnDeleted = message.match(
    new RegExp(
      `^Column ${QUOTED_VALUE} was deleted from board ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'COLUMN_DELETED' && columnDeleted) {
    return {
      message: withActor(
        actor,
        `deleted the column “${columnDeleted[1]}” from the board “${columnDeleted[2]}”`,
      ),
      variant: 'delete',
    }
  }

  const taskCreated = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was created in column ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'TASK_CREATED' && taskCreated) {
    return {
      message: withActor(
        actor,
        `added the task “${taskCreated[1]}” to the column “${taskCreated[2]}”`,
      ),
      variant: 'create',
    }
  }

  const taskUpdated = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was updated in column ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'TASK_UPDATED' && taskUpdated) {
    return {
      message: withActor(actor, `updated the task “${taskUpdated[1]}” in the column “${taskUpdated[2]}”`),
      variant: 'update',
    }
  }

  const taskReordered = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was moved from position (\\d+) to position (\\d+) in column ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'TASK_MOVED' && taskReordered) {
    return {
      message: withActor(
        actor,
        `moved the task “${taskReordered[1]}” from position ${formatPosition(taskReordered[2])} to position ${formatPosition(taskReordered[3])} in the column “${taskReordered[4]}”`,
      ),
      variant: 'move',
    }
  }

  const taskMovedWithPositions = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was moved from column ${QUOTED_VALUE} at position (\\d+) to column ${QUOTED_VALUE} at position (\\d+)\\.$`,
    ),
  )

  if (event.eventType === 'TASK_MOVED' && taskMovedWithPositions) {
    return {
      message: withActor(
        actor,
        `moved the task “${taskMovedWithPositions[1]}” from position ${formatPosition(taskMovedWithPositions[3])} in the column “${taskMovedWithPositions[2]}” to position ${formatPosition(taskMovedWithPositions[5])} in “${taskMovedWithPositions[4]}”`,
      ),
      variant: 'move',
    }
  }

  const taskMoved = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was moved from column ${QUOTED_VALUE} to column ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'TASK_MOVED' && taskMoved) {
    return {
      message: withActor(
        actor,
        `moved the task “${taskMoved[1]}” from the column “${taskMoved[2]}” to “${taskMoved[3]}”`,
      ),
      variant: 'move',
    }
  }

  const taskDeleted = message.match(
    new RegExp(
      `^Task ${QUOTED_VALUE} was deleted from column ${QUOTED_VALUE}\\.$`,
    ),
  )

  if (event.eventType === 'TASK_DELETED' && taskDeleted) {
    return {
      message: withActor(
        actor,
        `deleted the task “${taskDeleted[1]}” from the column “${taskDeleted[2]}”`,
      ),
      variant: 'delete',
    }
  }

  const fallbackMessage = stripFinalFullStop(message)
  const actorLedMessage = fallbackMessage
    .toLocaleLowerCase()
    .startsWith(`${actor.toLocaleLowerCase()} `)

  return {
    message: actorLedMessage
      ? fallbackMessage
      : `${actor} · ${fallbackMessage}`,
    variant: getActivityVariant(event.eventType),
  }
}

export function formatRelativeActivityTime(
  value: string,
  now: Date = new Date(),
): string {
  const eventTime = new Date(value)

  if (Number.isNaN(eventTime.getTime())) {
    return 'Recently'
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor((now.getTime() - eventTime.getTime()) / 1000),
  )

  if (elapsedSeconds < 45) {
    return 'Just now'
  }

  const elapsedMinutes = Math.max(1, Math.floor(elapsedSeconds / 60))

  if (elapsedMinutes < 60) {
    return `${elapsedMinutes}m ago`
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60)

  if (elapsedHours < 24) {
    return `${elapsedHours}h ago`
  }

  const elapsedDays = Math.floor(elapsedHours / 24)

  if (elapsedDays < 7) {
    return `${elapsedDays}d ago`
  }

  const elapsedWeeks = Math.floor(elapsedDays / 7)

  if (elapsedWeeks < 5) {
    return `${elapsedWeeks}w ago`
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
  }).format(eventTime)
}
