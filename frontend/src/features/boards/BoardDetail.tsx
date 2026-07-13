import { useCallback, useEffect, useState } from 'react'
import { getBoardColumns } from '../../api/columns'
import { CreateColumnForm } from './CreateColumnForm'
import { ActivityFeed } from './ActivityFeed'
import { BoardMembersPanel } from './BoardMembersPanel'
import { ColumnTasks } from './ColumnTasks'
import type { ActivityEvent } from '../../types/activity'
import type { Board } from '../../types/board'
import type { BoardColumn } from '../../types/column'

type BoardDetailProps = {
  board: Board
  isOwner: boolean
}

type ColumnState =
  | { status: 'loading' }
  | { status: 'success'; columns: BoardColumn[] }
  | { status: 'error'; message: string }

export function BoardDetail({
  board,
  isOwner,
}: BoardDetailProps) {
  const [state, setState] = useState<ColumnState>({ status: 'loading' })
  const [taskRefreshKey, setTaskRefreshKey] = useState(0)
  const [activityRefreshKey, setActivityRefreshKey] = useState(0)
  const [columnRefreshKey, setColumnRefreshKey] = useState(0)

  useEffect(() => {
    let ignoreResult = false

    async function loadColumns() {
      setState({ status: 'loading' })

      try {
        const columns = await getBoardColumns(board.id)

        if (!ignoreResult) {
          setState({ status: 'success', columns })
        }
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while loading columns.',
          })
        }
      }
    }

    void loadColumns()

    return () => {
      ignoreResult = true
    }
  }, [board.id, columnRefreshKey])

  function getNextColumnPosition() {
    if (state.status !== 'success' || state.columns.length === 0) {
      return 0
    }

    return Math.max(...state.columns.map((column) => column.position)) + 1
  }

  function handleColumnCreated(column: BoardColumn) {
    handleActivityChanged()

    setState((currentState) => {
      if (currentState.status !== 'success') {
        return { status: 'success', columns: [column] }
      }

      return {
        status: 'success',
        columns: [...currentState.columns, column].sort(
          (firstColumn, secondColumn) =>
            firstColumn.position - secondColumn.position,
        ),
      }
    })
  }

  function handleActivityChanged() {
    setActivityRefreshKey((currentKey) => currentKey + 1)
  }

  function handleTaskMoved() {
    setTaskRefreshKey((currentKey) => currentKey + 1)
    handleActivityChanged()
  }

  const handleRealtimeActivity = useCallback((event: ActivityEvent) => {
    if (event.eventType === 'COLUMN_CREATED') {
      setColumnRefreshKey((currentKey) => currentKey + 1)
      setTaskRefreshKey((currentKey) => currentKey + 1)
      return
    }

    if (
      event.eventType === 'TASK_CREATED' ||
      event.eventType === 'TASK_UPDATED' ||
      event.eventType === 'TASK_MOVED' ||
      event.eventType === 'TASK_DELETED'
    ) {
      setTaskRefreshKey((currentKey) => currentKey + 1)
    }
  }, [])

  return (
    <section className="board-detail-section" aria-label="Selected board details">
      <div className="section-heading">
        <p className="eyebrow">Selected board</p>
        <div className="board-detail-title">
          <h2>{board.name}</h2>
          <span
            className={
              isOwner
                ? 'board-access-badge owned'
                : 'board-access-badge shared'
            }
          >
            {isOwner ? 'Owned' : 'Shared'}
          </span>
        </div>
        <p className="board-access-summary">
          {isOwner
            ? 'You own this board.'
            : `Shared with you by ${board.ownerDisplayName}.`}
        </p>

        {board.description ? (
          <p className="board-detail-description">{board.description}</p>
        ) : (
          <p className="board-detail-description muted-text">
            No description provided for this board.
          </p>
        )}
      </div>

      {isOwner ? (
        <BoardMembersPanel boardId={board.id} />
      ) : null}

      {state.status === 'success' ? (
        <CreateColumnForm
          boardId={board.id}
          nextPosition={getNextColumnPosition()}
          onColumnCreated={handleColumnCreated}
        />
      ) : null}

      {state.status === 'loading' ? (
        <p className="state-message">Loading columns for this board...</p>
      ) : null}

      {state.status === 'error' ? (
        <div className="state-message error-message" role="alert">
          <strong>Could not load columns.</strong>
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === 'success' && state.columns.length === 0 ? (
        <p className="state-message">
          This board does not have columns yet. Use the form above to create the first workflow stage.
        </p>
      ) : null}

      {state.status === 'success' && state.columns.length > 0 ? (
        <div className="column-board">
          {state.columns.map((column) => (
            <article className="column-card" key={column.id}>
              <div className="column-card-header">
                <h3>{column.name}</h3>
                <span>Position {column.position}</span>
              </div>

              <ColumnTasks
                allColumns={state.columns}
                column={column}
                refreshKey={taskRefreshKey}
                onActivityChanged={handleActivityChanged}
                onTaskMoved={handleTaskMoved}
              />
            </article>
          ))}
        </div>
      ) : null}
      <ActivityFeed
        boardId={board.id}
        refreshKey={activityRefreshKey}
        onRealtimeActivity={handleRealtimeActivity}
      />
    </section>
  )
}
