import { useEffect, useState } from 'react'
import { getBoardActivityEvents } from '../../api/activity'
import type { ActivityEvent } from '../../types/activity'

type ActivityFeedProps = {
  boardId: number
  refreshKey: number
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

function formatEventType(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export function ActivityFeed({ boardId, refreshKey }: ActivityFeedProps) {
  const [state, setState] = useState<ActivityState>({ status: 'loading' })

  useEffect(() => {
    let ignoreResult = false

    async function loadActivity() {
      setState({ status: 'loading' })

      try {
        const events = await getBoardActivityEvents(boardId)

        if (!ignoreResult) {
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

  return (
    <section className="activity-feed" aria-label="Board activity feed">
      <div className="section-heading">
        <p className="eyebrow">Activity history</p>
        <h3>Recent board activity</h3>
      </div>

      {state.status === 'loading' ? (
        <p className="state-message">Loading board activity...</p>
      ) : null}

      {state.status === 'error' ? (
        <div className="state-message error-message" role="alert">
          <strong>Could not load activity.</strong>
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === 'success' && state.events.length === 0 ? (
        <p className="state-message">
          No activity events exist for this board yet.
        </p>
      ) : null}

      {state.status === 'success' && state.events.length > 0 ? (
        <ol className="activity-list">
          {state.events.map((event) => (
            <li className="activity-item" key={event.id}>
              <div>
                <span className="activity-type">
                  {formatEventType(event.eventType)}
                </span>
                <p>{event.message}</p>
              </div>

              <time dateTime={event.createdAt}>
                {formatActivityTime(event.createdAt)}
              </time>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  )
}
