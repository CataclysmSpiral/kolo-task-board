import { useEffect, useRef, useState } from 'react'
import { getBoardActivityEvents } from '../../api/activity'
import {
  subscribeToBoardActivity,
  type ActivityConnectionStatus,
} from '../../api/realtimeActivity'
import type { ActivityEvent } from '../../types/activity'
import {
  formatRelativeActivityTime,
  getActivityPresentation,
  type ActivityVariant,
} from './activityPresentation'

const POLLING_INTERVAL_MS = 5000

type ActivitySyncMode = 'websocket' | 'polling' | 'manual'

type ActivityFeedProps = {
  boardId: number
  refreshKey: number
  onRealtimeActivity?: (event: ActivityEvent) => void
}

type ActivityState =
  | { status: 'loading' }
  | { status: 'success'; events: ActivityEvent[] }
  | { status: 'error'; message: string }

function formatActivityTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatPollingCheckTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    timeStyle: 'medium',
  }).format(new Date(value))
}

function getConnectionStatusLabel(
  syncMode: ActivitySyncMode,
  status: ActivityConnectionStatus,
): string {
  if (syncMode === 'manual') {
    return 'Manual'
  }

  if (syncMode === 'polling') {
    return 'Polling 5s'
  }

  if (status === 'connected') {
    return 'Live'
  }

  if (status === 'connecting') {
    return 'Connecting'
  }

  if (status === 'error') {
    return 'Connection issue'
  }

  return 'Offline'
}

function ActivityIcon({ variant }: { variant: ActivityVariant }) {
  if (variant === 'create') {
    return (
      <svg
        aria-hidden="true"
        className="activity-item-icon-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    )
  }

  if (variant === 'update') {
    return (
      <svg
        aria-hidden="true"
        className="activity-item-icon-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="m5 12 4 4L19 6" />
      </svg>
    )
  }

  if (variant === 'move') {
    return (
      <svg
        aria-hidden="true"
        className="activity-item-icon-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M5 12h14M14 7l5 5-5 5" />
      </svg>
    )
  }

  if (variant === 'delete') {
    return (
      <svg
        aria-hidden="true"
        className="activity-item-icon-svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
      </svg>
    )
  }

  return (
    <svg
      aria-hidden="true"
      className="activity-item-icon-svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  )
}

function getEventIds(events: ActivityEvent[]): Set<number> {
  return new Set(events.map((event) => event.id))
}

export function ActivityFeed({
  boardId,
  refreshKey,
  onRealtimeActivity,
}: ActivityFeedProps) {
  const knownEventIdsRef = useRef<Set<number>>(new Set())

  const [state, setState] = useState<ActivityState>({ status: 'loading' })
  const [connectionStatus, setConnectionStatus] =
    useState<ActivityConnectionStatus>('disconnected')
  const [syncMode, setSyncMode] = useState<ActivitySyncMode>('websocket')
  const [pollingRequestCount, setPollingRequestCount] = useState(0)
  const [lastPollingCheckAt, setLastPollingCheckAt] = useState<string | null>(
    null,
  )
  const [isManualRefreshRunning, setIsManualRefreshRunning] = useState(false)
  const [relativeTimeNow, setRelativeTimeNow] = useState(() => new Date())

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setRelativeTimeNow(new Date())
    }, 30_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    setPollingRequestCount(0)

    setLastPollingCheckAt(null)
  }, [boardId, syncMode])

  useEffect(() => {
    let ignoreResult = false

    async function loadActivity() {
      setState({ status: 'loading' })

      try {
        const events = await getBoardActivityEvents(boardId)

        if (!ignoreResult) {
          knownEventIdsRef.current = getEventIds(events)
          setState({ status: 'success', events })
        }
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while loading activity.',
          })
        }
      }
    }

    void loadActivity()

    return () => {
      ignoreResult = true
    }
  }, [boardId, refreshKey])

  useEffect(() => {
    if (syncMode !== 'websocket') {
      setConnectionStatus('disconnected')
      return undefined
    }

    const unsubscribe = subscribeToBoardActivity({
      boardId,
      onActivityEvent: (event) => {
        if (knownEventIdsRef.current.has(event.id)) {
          return
        }

        knownEventIdsRef.current.add(event.id)
        onRealtimeActivity?.(event)

        setState((currentState) => {
          if (currentState.status !== 'success') {
            return { status: 'success', events: [event] }
          }

          return {
            status: 'success',
            events: [event, ...currentState.events],
          }
        })
      },
      onConnectionStatusChange: setConnectionStatus,
    })

    return unsubscribe
  }, [boardId, onRealtimeActivity, syncMode])

  useEffect(() => {
    if (syncMode !== 'polling') {
      return undefined
    }

    let ignoreResult = false

    async function pollActivity() {
      const checkedAt = new Date().toISOString()

      setPollingRequestCount((currentCount) => currentCount + 1)
      setLastPollingCheckAt(checkedAt)

      try {
        const events = await getBoardActivityEvents(boardId)

        if (ignoreResult) {
          return
        }

        const newEvents = events.filter(
          (event) => !knownEventIdsRef.current.has(event.id),
        )

        knownEventIdsRef.current = getEventIds(events)

        for (const event of newEvents) {
          onRealtimeActivity?.(event)
        }

        setState({ status: 'success', events })
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while polling activity.',
          })
        }
      }
    }

    const intervalId = window.setInterval(
      () => void pollActivity(),
      POLLING_INTERVAL_MS,
    )

    return () => {
      ignoreResult = true
      window.clearInterval(intervalId)
    }
  }, [boardId, onRealtimeActivity, syncMode])

  async function handleManualRefresh() {
    setIsManualRefreshRunning(true)

    try {
      const events = await getBoardActivityEvents(boardId)
      const newEvents = events.filter(
        (event) => !knownEventIdsRef.current.has(event.id),
      )

      knownEventIdsRef.current = getEventIds(events)

      for (const event of newEvents) {
        onRealtimeActivity?.(event)
      }

      setState({ status: 'success', events })
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'An unknown error occurred while refreshing activity.',
      })
    } finally {
      setIsManualRefreshRunning(false)
    }
  }

  return (
    <section
      id="activity-section"
      className="activity-feed"
      aria-label="Board activity feed"
      tabIndex={-1}
    >
      <div className="section-heading activity-feed-heading">
        <div className="activity-heading-copy">
          <p className="eyebrow">Activity</p>
          <h3>Board activity</h3>
          <p className="activity-heading-description">
            See board changes as they happen, no refresh needed
          </p>
        </div>

        <div className="activity-controls">
          <label className="activity-sync-mode">
            <span>Sync</span>
            <select
              aria-label="Activity synchronization mode"
              value={syncMode}
              onChange={(event) =>
                setSyncMode(event.target.value as ActivitySyncMode)
              }
            >
              <option value="websocket">WebSocket live</option>
              <option value="polling">HTTP polling</option>
              <option value="manual">Manual refresh</option>
            </select>
          </label>

          <span
            className={`activity-connection ${
              syncMode === 'polling' || syncMode === 'manual'
                ? syncMode
                : connectionStatus
            }`}
            title={`Activity synchronization status: ${
              syncMode === 'websocket' ? connectionStatus : syncMode
            }`}
          >
            <span aria-hidden="true" className="activity-connection-dot" />
            {getConnectionStatusLabel(syncMode, connectionStatus)}
          </span>
        </div>
      </div>

      {syncMode === 'polling' ? (
        <>
          <p className="activity-mode-note">
            Polling checks for board activity every 5 seconds for research
            comparison
          </p>

          <dl className="polling-metrics">
            <div>
              <dt>Polling requests</dt>
              <dd>{pollingRequestCount}</dd>
            </div>

            <div>
              <dt>Last checked</dt>
              <dd>
                {lastPollingCheckAt
                  ? formatPollingCheckTime(lastPollingCheckAt)
                  : 'Not checked yet'}
              </dd>
            </div>
          </dl>
        </>
      ) : null}

      {syncMode === 'manual' ? (
        <div className="manual-refresh-panel">
          <p className="activity-mode-note">
            Manual mode waits for you to reload persisted activity through REST
          </p>

          <button
            className="manual-refresh-button"
            disabled={isManualRefreshRunning}
            type="button"
            onClick={() => void handleManualRefresh()}
          >
            {isManualRefreshRunning ? 'Refreshing...' : 'Refresh activity'}
          </button>
        </div>
      ) : null}

      {syncMode === 'websocket' ? (
        <p className="activity-mode-note">
          WebSocket mode receives board activity as it happens
        </p>
      ) : null}

      {state.status === 'loading' ? (
        <p className="state-message">Loading board activity...</p>
      ) : null}

      {state.status === 'error' ? (
        <div className="state-message error-message" role="alert">
          <strong>Could not load activity</strong>
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === 'success' && state.events.length === 0 ? (
        <p className="state-message">
          No activity has been recorded for this board yet
        </p>
      ) : null}

      {state.status === 'success' && state.events.length > 0 ? (
        <ol className="activity-list">
          {state.events.map((event) => {
            const presentation = getActivityPresentation(event)
            const exactTime = formatActivityTime(event.createdAt)

            return (
              <li
                className={`activity-item ${presentation.variant}`}
                key={event.id}
              >
                <span
                  aria-hidden="true"
                  className="activity-item-icon"
                >
                  <ActivityIcon variant={presentation.variant} />
                </span>

                <p className="activity-item-message">
                  {presentation.message}
                </p>

                <time
                  aria-label={`Recorded ${exactTime}`}
                  className="activity-item-time"
                  dateTime={event.createdAt}
                  title={exactTime}
                >
                  {formatRelativeActivityTime(
                    event.createdAt,
                    relativeTimeNow,
                  )}
                </time>
              </li>
            )
          })}
        </ol>
      ) : null}
    </section>
  )
}
