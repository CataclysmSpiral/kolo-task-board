import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  deleteBoardColumn,
  getBoardColumns,
  updateBoardColumn,
} from '../../api/columns'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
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
  const [editingColumnId, setEditingColumnId] = useState<number | null>(
    null,
  )
  const [updatingColumnId, setUpdatingColumnId] = useState<number | null>(
    null,
  )
  const [deletingColumnId, setDeletingColumnId] = useState<number | null>(
    null,
  )
  const [editColumnName, setEditColumnName] = useState('')
  const [editColumnPosition, setEditColumnPosition] = useState('')
  const {
    feedback: columnFeedback,
    showSuccess: showColumnSuccess,
    showError: showColumnError,
    clearFeedback: clearColumnFeedback,
  } = useOperationFeedback()
  const {
    showSuccess: showTaskMovementSuccess,
  } = useOperationFeedback()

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
    showColumnSuccess('Column created', 'create')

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

  function beginEditingColumn(column: BoardColumn) {
    setEditingColumnId(column.id)
    setEditColumnName(column.name)
    setEditColumnPosition(String(column.position))
    clearColumnFeedback()
  }

  function cancelEditingColumn() {
    setEditingColumnId(null)
    setEditColumnName('')
    setEditColumnPosition('')
  }

  async function handleUpdateColumn(
    column: BoardColumn,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const trimmedName = editColumnName.trim()
    const position = Number(editColumnPosition)

    if (!trimmedName) {
      showColumnError('Column name is required.')
      return
    }

    if (trimmedName.length > 120) {
      showColumnError(
        'Column name must be at most 120 characters.',
      )
      return
    }

    if (!Number.isInteger(position) || position < 0) {
      showColumnError(
        'Column position must be a non-negative whole number.',
      )
      return
    }

    const nameChanged = trimmedName !== column.name
    const positionChanged = position !== column.position

    if (!nameChanged && !positionChanged) {
      showColumnError('Change the column name or position before saving')
      return
    }

    setUpdatingColumnId(column.id)
    clearColumnFeedback()

    try {
      const updatedColumn = await updateBoardColumn(column.id, {
        name: trimmedName,
        position,
      })

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          columns: currentState.columns
            .map((currentColumn) =>
              currentColumn.id === updatedColumn.id
                ? updatedColumn
                : currentColumn,
            )
            .sort(
              (firstColumn, secondColumn) =>
                firstColumn.position - secondColumn.position,
            ),
        }
      })

      cancelEditingColumn()
      handleActivityChanged()

      if (nameChanged && positionChanged) {
        showColumnSuccess(
          `Column renamed to “${updatedColumn.name}” and moved from position ${column.position} to ${updatedColumn.position}`,
          'update',
        )
      } else if (positionChanged) {
        showColumnSuccess(
          `Column moved to position ${updatedColumn.position}`,
          'move',
        )
      } else {
        showColumnSuccess(
          `Column renamed to “${updatedColumn.name}”`,
          'update',
        )
      }
    } catch (error) {
      showColumnError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while updating the column.',
      )
    } finally {
      setUpdatingColumnId(null)
    }
  }

  async function handleDeleteColumn(column: BoardColumn) {
    const shouldDelete = window.confirm(
      `Delete column "${column.name}"? ` +
        'This also deletes all tasks inside it. ' +
        'This action cannot be undone.',
    )

    if (!shouldDelete) {
      return
    }

    setDeletingColumnId(column.id)
    clearColumnFeedback()

    try {
      await deleteBoardColumn(column.id)

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          columns: currentState.columns.filter(
            (currentColumn) => currentColumn.id !== column.id,
          ),
        }
      })

      if (editingColumnId === column.id) {
        cancelEditingColumn()
      }

      setTaskRefreshKey((currentKey) => currentKey + 1)
      handleActivityChanged()
      showColumnSuccess('Column deleted', 'delete')
    } catch (error) {
      showColumnError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while deleting the column.',
      )
    } finally {
      setDeletingColumnId(null)
    }
  }

  function handleActivityChanged() {
    setActivityRefreshKey((currentKey) => currentKey + 1)
  }

  function handleTaskMoved(
    targetColumn?: BoardColumn,
  ) {
    setTaskRefreshKey((currentKey) => currentKey + 1)
    handleActivityChanged()
    showTaskMovementSuccess(
      targetColumn
        ? `Task moved to ${targetColumn.name}`
        : 'Task moved',
      'move',
    )
  }

  const handleRealtimeActivity = useCallback((event: ActivityEvent) => {
    if (
      event.eventType === 'COLUMN_CREATED' ||
      event.eventType === 'COLUMN_UPDATED' ||
      event.eventType === 'COLUMN_DELETED'
    ) {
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

      <OperationFeedbackMessage feedback={columnFeedback} />

      {state.status === 'success' && state.columns.length > 0 ? (
        <div className="column-board">
          {state.columns.map((column) => {
            const isEditing = editingColumnId === column.id
            const isColumnBusy =
              updatingColumnId === column.id ||
              deletingColumnId === column.id

            return (
              <article className="column-card" key={column.id}>
                {isEditing ? (
                  <form
                    className="column-edit-form"
                    onSubmit={(event) =>
                      void handleUpdateColumn(column, event)
                    }
                  >
                    <label>
                      <span>Column name</span>
                      <input
                        disabled={updatingColumnId === column.id}
                        maxLength={120}
                        value={editColumnName}
                        onChange={(event) =>
                          setEditColumnName(event.target.value)
                        }
                      />
                    </label>

                    <label>
                      <span>Position</span>
                      <input
                        disabled={updatingColumnId === column.id}
                        min={0}
                        step={1}
                        type="number"
                        value={editColumnPosition}
                        onChange={(event) =>
                          setEditColumnPosition(event.target.value)
                        }
                      />
                    </label>

                    <div className="column-card-actions">
                      <button
                        className="secondary-button small-button"
                        disabled={updatingColumnId === column.id}
                        type="submit"
                      >
                        {updatingColumnId === column.id
                          ? 'Saving...'
                          : 'Save'}
                      </button>

                      <button
                        className="ghost-button small-button"
                        disabled={updatingColumnId === column.id}
                        type="button"
                        onClick={cancelEditingColumn}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="column-card-header">
                      <div>
                        <h3>{column.name}</h3>
                        <span>Position {column.position}</span>
                      </div>

                      <div className="column-card-actions">
                        <button
                          className="ghost-button small-button"
                          disabled={isColumnBusy}
                          type="button"
                          onClick={() => beginEditingColumn(column)}
                        >
                          Edit
                        </button>

                        <button
                          className="danger-button small-button"
                          disabled={isColumnBusy}
                          type="button"
                          onClick={() =>
                            void handleDeleteColumn(column)
                          }
                        >
                          {deletingColumnId === column.id
                            ? 'Deleting...'
                            : 'Delete'}
                        </button>
                      </div>
                    </div>

                    <ColumnTasks
                      allColumns={state.columns}
                      column={column}
                      refreshKey={taskRefreshKey}
                      onActivityChanged={handleActivityChanged}
                      onTaskMoved={handleTaskMoved}
                    />
                  </>
                )}
              </article>
            )
          })}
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
