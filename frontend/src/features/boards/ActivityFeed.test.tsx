import {
  act,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { getBoardActivityEvents } from '../../api/activity'
import {
  subscribeToBoardActivity,
  type ActivityConnectionStatus,
} from '../../api/realtimeActivity'
import type { ActivityEvent } from '../../types/activity'
import { ActivityFeed } from './ActivityFeed'

vi.mock('../../api/activity', () => ({
  getBoardActivityEvents: vi.fn(),
}))

vi.mock('../../api/realtimeActivity', () => ({
  subscribeToBoardActivity: vi.fn(),
}))

const mockedGetBoardActivityEvents =
  vi.mocked(getBoardActivityEvents)

const mockedSubscribeToBoardActivity =
  vi.mocked(subscribeToBoardActivity)

type SubscriptionCallbacks = {
  onActivityEvent: (
    event: ActivityEvent,
  ) => void
  onConnectionStatusChange?: (
    status: ActivityConnectionStatus,
  ) => void
}

let subscriptionCallbacks:
  | SubscriptionCallbacks
  | null = null

function localTimestamp(
  dayOffset: number,
  hour = 12,
): string {
  const timestamp = new Date()

  timestamp.setHours(hour, 0, 0, 0)
  timestamp.setDate(
    timestamp.getDate() + dayOffset,
  )

  return timestamp.toISOString()
}

function createEvent(
  overrides: Partial<ActivityEvent>,
): ActivityEvent {
  return {
    id: 1,
    actorId: 10,
    actorDisplayName: 'Sai',
    eventType: 'TASK_CREATED',
    message:
      'Task "Write tests" was created in column "To Do".',
    boardId: 20,
    columnId: 30,
    taskId: 40,
    createdAt: localTimestamp(0, 10),
    ...overrides,
  }
}

const EVENTS: ActivityEvent[] = [
  createEvent({
    id: 1,
  }),
  createEvent({
    id: 2,
    eventType: 'COLUMN_UPDATED',
    message:
      'Column "Review" moved from position 1 to position 2 in board "Engineering Board".',
    columnId: 31,
    taskId: null,
    createdAt: localTimestamp(-1, 16),
  }),
  createEvent({
    id: 3,
    eventType: 'MEMBER_ADDED',
    message:
      'Sai added Saife to board Engineering Board.',
    columnId: null,
    taskId: null,
    createdAt: localTimestamp(-2, 14),
  }),
  createEvent({
    id: 4,
    eventType: 'BOARD_UPDATED',
    message:
      'Board "Engineering Board" was updated.',
    columnId: null,
    taskId: null,
    createdAt: localTimestamp(0, 9),
  }),
]

beforeEach(() => {
  vi.resetAllMocks()
  subscriptionCallbacks = null

  mockedGetBoardActivityEvents.mockResolvedValue(
    EVENTS,
  )

  mockedSubscribeToBoardActivity.mockImplementation(
    (options) => {
      subscriptionCallbacks = options

      options.onConnectionStatusChange?.(
        'connected',
      )

      return vi.fn()
    },
  )
})

describe('ActivityFeed filtering and grouping', () => {
  it('renders filters and truthful synchronization wording', async () => {
    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    expect(
      await screen.findByText(
        'Sai added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('combobox', {
        name: 'Activity synchronization mode',
      }),
    ).toHaveValue('websocket')

    expect(
      screen.getByRole('option', {
        name: 'WebSocket sync',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByText('Connected'),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', {
        name: 'All',
      }),
    ).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    for (const filterName of [
      'Tasks',
      'Columns',
      'Members',
    ]) {
      expect(
        screen.getByRole('button', {
          name: filterName,
        }),
      ).toHaveAttribute(
        'aria-pressed',
        'false',
      )
    }
  })

  it('groups loaded activity by local calendar date', async () => {
    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    await screen.findByText(
      'Sai added the task “Write tests” to the column “To Do”',
    )

    expect(
      screen.getByRole('heading', {
        name: 'Today',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Yesterday',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', {
        name: 'Earlier',
      }),
    ).toBeInTheDocument()
  })

  it('filters events without another API request', async () => {
    const user = userEvent.setup()

    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    await screen.findByText(
      'Sai added the task “Write tests” to the column “To Do”',
    )

    expect(
      mockedGetBoardActivityEvents,
    ).toHaveBeenCalledTimes(1)

    await user.click(
      screen.getByRole('button', {
        name: 'Tasks',
      }),
    )

    expect(
      screen.getByText(
        'Sai added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        /moved the column “Review”/,
      ),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Columns',
      }),
    )

    expect(
      screen.getByText(
        /moved the column “Review”/,
      ),
    ).toBeInTheDocument()

    expect(
      screen.queryByText(
        /added the task “Write tests”/,
      ),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', {
        name: 'Members',
      }),
    )

    expect(
      screen.getByText(
        'Sai added Saife to the board “Engineering Board”',
      ),
    ).toBeInTheDocument()

    expect(
      mockedGetBoardActivityEvents,
    ).toHaveBeenCalledTimes(1)
  })

  it('shows feedback when a filter has no matching events', async () => {
    const user = userEvent.setup()

    mockedGetBoardActivityEvents.mockResolvedValue([
      EVENTS[0],
      EVENTS[1],
    ])

    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    await screen.findByText(
      'Sai added the task “Write tests” to the column “To Do”',
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Members',
      }),
    )

    expect(
      screen.getByText(
        'No members activity has been recorded for this board',
      ),
    ).toBeInTheDocument()

    expect(
      screen.queryByRole('heading', {
        name: 'Today',
      }),
    ).not.toBeInTheDocument()
  })
})

describe('ActivityFeed background refresh', () => {
  it('keeps historical activity visible until the refreshed actor name arrives', async () => {
    let resolveRefresh:
      | ((events: ActivityEvent[]) => void)
      | undefined

    mockedGetBoardActivityEvents
      .mockResolvedValueOnce([
        createEvent({
          id: 1,
          actorDisplayName: 'Original Activity Name',
        }),
      ])
      .mockImplementationOnce(
        () =>
          new Promise<ActivityEvent[]>((resolve) => {
            resolveRefresh = resolve
          }),
      )

    const { rerender } = render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    expect(
      await screen.findByText(
        'Original Activity Name added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()

    rerender(
      <ActivityFeed
        boardId={20}
        refreshKey={1}
      />,
    )

    expect(
      screen.getByText(
        'Original Activity Name added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Loading board activity...',
      ),
    ).not.toBeInTheDocument()

    resolveRefresh?.([
      createEvent({
        id: 1,
        actorDisplayName: 'Updated Activity Name',
      }),
    ])

    expect(
      await screen.findByText(
        'Updated Activity Name added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Original Activity Name added the task “Write tests” to the column “To Do”',
      ),
    ).not.toBeInTheDocument()
    expect(
      mockedGetBoardActivityEvents,
    ).toHaveBeenCalledTimes(2)
  })

  it('preserves successful activity when a background refresh fails', async () => {
    mockedGetBoardActivityEvents
      .mockResolvedValueOnce([
        createEvent({
          id: 1,
          actorDisplayName: 'Visible Activity User',
        }),
      ])
      .mockRejectedValueOnce(
        new Error('Profile refresh failed'),
      )

    const { rerender } = render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    expect(
      await screen.findByText(
        'Visible Activity User added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()

    rerender(
      <ActivityFeed
        boardId={20}
        refreshKey={1}
      />,
    )

    await waitFor(() => {
      expect(
        mockedGetBoardActivityEvents,
      ).toHaveBeenCalledTimes(2)
    })

    expect(
      screen.getByText(
        'Visible Activity User added the task “Write tests” to the column “To Do”',
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Could not load board activity.',
      ),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(
        'Profile refresh failed',
      ),
    ).not.toBeInTheDocument()
  })
})

describe('ActivityFeed realtime updates', () => {
  it('inserts a WebSocket event without refetching', async () => {
    const onRealtimeActivity = vi.fn()

    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
        onRealtimeActivity={
          onRealtimeActivity
        }
      />,
    )

    await screen.findByText(
      'Sai added the task “Write tests” to the column “To Do”',
    )

    const realtimeEvent = createEvent({
      id: 99,
      actorId: 11,
      actorDisplayName: 'Saife',
      eventType: 'TASK_DELETED',
      message:
        'Task "Remove duplication" was deleted from column "Review".',
      columnId: 31,
      taskId: 50,
      createdAt: localTimestamp(0, 13),
    })

    expect(
      subscriptionCallbacks,
    ).not.toBeNull()

    vi.useFakeTimers()

    act(() => {
      subscriptionCallbacks?.onActivityEvent(
        realtimeEvent,
      )
    })

    const realtimeMessage = screen.getByText(
      'Saife deleted the task “Remove duplication” from the column “Review”',
    )
    const realtimeRow =
      realtimeMessage.closest('li')

    expect(realtimeMessage).toBeInTheDocument()
    expect(realtimeRow).toHaveClass(
      'activity-item',
      'delete',
      'newly-received',
    )

    expect(
      onRealtimeActivity,
    ).toHaveBeenCalledWith(realtimeEvent)

    expect(
      mockedGetBoardActivityEvents,
    ).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(1200)
    })

    expect(realtimeRow).not.toHaveClass(
      'newly-received',
    )

    vi.useRealTimers()
  })

  it('ignores a duplicate WebSocket event', async () => {
    const onRealtimeActivity = vi.fn()

    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
        onRealtimeActivity={
          onRealtimeActivity
        }
      />,
    )

    await screen.findByText(
      'Sai added the task “Write tests” to the column “To Do”',
    )

    act(() => {
      subscriptionCallbacks?.onActivityEvent(
        EVENTS[0],
      )
    })

    expect(
      screen.getAllByText(
        'Sai added the task “Write tests” to the column “To Do”',
      ),
    ).toHaveLength(1)

    expect(
      onRealtimeActivity,
    ).not.toHaveBeenCalled()
  })

  it('updates the connection label from the subscription', async () => {
    render(
      <ActivityFeed
        boardId={20}
        refreshKey={0}
      />,
    )

    await screen.findByText('Connected')

    act(() => {
      subscriptionCallbacks
        ?.onConnectionStatusChange?.(
          'error',
        )
    })

    expect(
      screen.getByText('Connection issue'),
    ).toBeInTheDocument()
  })
})
