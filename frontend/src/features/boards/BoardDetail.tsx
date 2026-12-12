import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { FormEvent } from 'react'
import {
  deleteBoardColumn,
  getBoardColumns,
  updateBoardColumn,
} from '../../api/columns'
import { ConfirmationDialog } from '../../components/ConfirmationDialog'
import { Presence } from '../../components/Presence'
import { IconActionButton } from '../../components/IconActionButton'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import { CreateColumnForm } from './CreateColumnForm'
import { CollapsibleForm } from '../../components/CollapsibleForm'
import { ActivityFeed } from './ActivityFeed'
import { BoardMembersPanel } from './BoardMembersPanel'
import type { BoardMember } from '../../types/boardMember'
import { ColumnTasks } from './ColumnTasks'
import type { ActivityEvent } from '../../types/activity'
import type { Board } from '../../types/board'
import type { BoardColumn } from '../../types/column'

function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return (
    parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toUpperCase()
}

type BoardDetailProps = {
  board: Board
  isOwner: boolean
  profileRefreshKey?: number
}

type ColumnState =
  | { status: 'loading' }
  | { status: 'success'; columns: BoardColumn[] }
  | { status: 'error'; message: string }

export function BoardDetail({
  board,
  isOwner,
  profileRefreshKey = 0,
}: BoardDetailProps) {
  const [state, setState] = useState<ColumnState>({ status: 'loading' })
  const [taskRefreshKey, setTaskRefreshKey] = useState(0)
  const [activityRefreshKey, setActivityRefreshKey] = useState(0)
  const [columnRefreshKey, setColumnRefreshKey] = useState(0)
  const [
    taskCountsByColumn,
    setTaskCountsByColumn,
  ] = useState<Record<number, number>>({})
  const [editingColumnId, setEditingColumnId] = useState<number | null>(
    null,
  )
  const [updatingColumnId, setUpdatingColumnId] = useState<number | null>(
    null,
  )
  const [deletingColumnId, setDeletingColumnId] = useState<number | null>(
    null,
  )
  const [columnPendingDeletion, setColumnPendingDeletion] =
    useState<BoardColumn | null>(null)
  const [isCreateColumnOpen, setIsCreateColumnOpen] =
    useState(false)
  const [createColumnFormKey, setCreateColumnFormKey] = useState(0)
  const [isMembersOpen, setIsMembersOpen] = useState(false)
  const [members, setMembers] = useState<BoardMember[] | null>(null)
  const addColumnButtonRef =
    useRef<HTMLButtonElement>(null)
  const shouldRestoreAddColumnFocusRef =
    useRef(false)
  const [editColumnName, setEditColumnName] = useState('')
  const [editColumnPosition, setEditColumnPosition] = useState('')
  const [columnEditWarning, setColumnEditWarning] =
    useState<string | null>(null)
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
    setTaskCountsByColumn({})
    setState({ status: 'loading' })
    setIsCreateColumnOpen(false)
    shouldRestoreAddColumnFocusRef.current = false
  }, [board.id])

  useEffect(() => {
    if (
      !isCreateColumnOpen &&
      shouldRestoreAddColumnFocusRef.current
    ) {
      shouldRestoreAddColumnFocusRef.current = false
      addColumnButtonRef.current?.focus()
    }
  }, [isCreateColumnOpen])

  useEffect(() => {
    let ignoreResult = false

    async function loadColumns() {
      setState((currentState) =>
        currentState.status === 'success'
          ? currentState
          : { status: 'loading' },
      )

      try {
        const columns = await getBoardColumns(board.id)

        if (!ignoreResult) {
          setState({ status: 'success', columns })
        }
      } catch (error) {
        if (!ignoreResult) {
          setState((currentState) => {
            if (currentState.status === 'success') {
              return currentState
            }

            return {
              status: 'error',
              message:
                error instanceof Error
                  ? error.message
                  : 'An unknown error occurred while loading columns',
            }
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

  function closeCreateColumnForm() {
    shouldRestoreAddColumnFocusRef.current = true
    setIsCreateColumnOpen(false)
    setCreateColumnFormKey((key) => key + 1)
  }

  function collapseCreateColumnForm() {
    setIsCreateColumnOpen(false)
  }

  function handleColumnCreated(column: BoardColumn) {
    handleActivityChanged()
    closeCreateColumnForm()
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
    setColumnEditWarning(null)
    clearColumnFeedback()
  }

  function cancelEditingColumn() {
    setEditingColumnId(null)
    setEditColumnName('')
    setEditColumnPosition('')
    setColumnEditWarning(null)
  }

  async function handleUpdateColumn(
    column: BoardColumn,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const trimmedName = editColumnName.trim()
    const position = Number(editColumnPosition)

    if (!trimmedName) {
      showColumnError('Column name is required')
      return
    }

    if (trimmedName.length > 120) {
      showColumnError(
        'Column name must be at most 120 characters',
      )
      return
    }

    if (!Number.isInteger(position) || position < 0) {
      showColumnError(
        'Column position must be a non-negative whole number',
      )
      return
    }

    const nameChanged = trimmedName !== column.name
    const positionChanged = position !== column.position

    if (!nameChanged && !positionChanged) {
      setColumnEditWarning(
        'Change the column name or position before saving',
      )
      return
    }

    setColumnEditWarning(null)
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
          : 'An unknown error occurred while updating the column',
      )
    } finally {
      setUpdatingColumnId(null)
    }
  }

  async function handleDeleteColumn(column: BoardColumn) {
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
      setColumnPendingDeletion(null)
      showColumnSuccess('Column deleted', 'delete')
    } catch (error) {
      showColumnError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while deleting the column',
      )
    } finally {
      setDeletingColumnId(null)
    }
  }

  function handleActivityChanged() {
    setActivityRefreshKey((currentKey) => currentKey + 1)
  }

  const handleTaskCountChange = useCallback(
    (
      columnId: number,
      taskCount: number | null,
    ) => {
      setTaskCountsByColumn(
        (currentCounts) => {
          if (taskCount === null) {
            if (
              !Object.prototype.hasOwnProperty.call(
                currentCounts,
                columnId,
              )
            ) {
              return currentCounts
            }

            const nextCounts = {
              ...currentCounts,
            }

            delete nextCounts[columnId]

            return nextCounts
          }

          if (
            currentCounts[columnId] ===
            taskCount
          ) {
            return currentCounts
          }

          const nextCounts = {
            ...currentCounts,
          }

          Reflect.set(
            nextCounts,
            columnId,
            taskCount,
          )

          return nextCounts
        },
      )
    },
    [],
  )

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

  const loadedColumns =
    state.status === 'success'
      ? state.columns
      : null

  const columnCount =
    loadedColumns?.length ?? null

  const hasCompleteTaskCount =
    loadedColumns !== null &&
    loadedColumns.every((column) =>
      Object.prototype.hasOwnProperty.call(
        taskCountsByColumn,
        column.id,
      ),
    )

  const taskCount =
    hasCompleteTaskCount && loadedColumns
      ? loadedColumns.reduce(
          (total, column) =>
            total +
            taskCountsByColumn[column.id],
          0,
        )
      : null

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
    <section
      id="board-detail-section"
      className="board-detail-section"
      aria-label="Selected board details"
      tabIndex={-1}
    >
      <div className="section-heading selected-board-heading">
        <div
          className="selected-board-identity"
          aria-hidden="true"
        >
          <svg fill="none" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16M15 4v16" />
          </svg>
        </div>

        <div className="selected-board-copy">
          <div className="board-detail-title">
            <h2>{board.name}</h2>

            <span
              className={
                isOwner
                  ? 'board-access-badge owned'
                  : 'board-access-badge shared'
              }
            >
              <svg
                aria-hidden="true"
                className="board-access-badge-icon"
                fill="none"
                viewBox="0 0 24 24"
              >
                {isOwner ? (
                  <path d="m12 4 8 8-8 8-8-8 8-8Zm0 5-3 3 3 3 3-3-3-3Z" />
                ) : (
                  <>
                    <path d="M9 15 15 9" />
                    <path d="m8 12-2 2a3 3 0 0 0 4 4l2-2" />
                    <path d="m16 12 2-2a3 3 0 0 0-4-4l-2 2" />
                  </>
                )}
              </svg>

              {isOwner ? 'Owned' : 'Shared'}
            </span>
          </div>

          {!isOwner ? (
            <p className="board-access-summary">
              Shared by {board.ownerDisplayName}
            </p>
          ) : null}

          {board.description ? (
            <p className="board-detail-description">{board.description}</p>
          ) : (
            <p className="board-detail-description muted-text">
              No description provided for this board
            </p>
          )}

          {columnCount !== null ? (
            <dl
              className="selected-board-statistics"
              aria-label="Selected board statistics"
              role="group"
            >
              <div>
                <dt>Columns</dt>
                <dd>{columnCount}</dd>
              </div>

              {taskCount !== null ? (
                <div>
                  <dt>Tasks</dt>
                  <dd>{taskCount}</dd>
                </div>
              ) : null}

              {isOwner && members !== null ? (
                <div className="board-collaborators-stat">
                  <dt>Collaborators</dt>
                  <dd>
                    {members.length === 0 ? (
                      <span className="board-collaborators-empty">
                        Only you
                      </span>
                    ) : (
                      <span
                        className="board-collaborator-avatars"
                        role="list"
                        aria-label={`${members.length} collaborators`}
                      >
                        {members.slice(0, 4).map((member) => (
                          <span
                            key={member.membershipId}
                            className="board-collaborator-avatar"
                            role="listitem"
                            title={`${member.displayName} (${member.email})`}
                            aria-label={member.displayName}
                          >
                            {getInitials(member.displayName)}
                          </span>
                        ))}

                        {members.length > 4 ? (
                          <span
                            className="board-collaborator-avatar board-collaborator-more"
                            role="listitem"
                            title={members
                              .slice(4)
                              .map((member) => member.displayName)
                              .join(', ')}
                            aria-label={`${members.length - 4} more collaborators`}
                          >
                            +{members.length - 4}
                          </span>
                        ) : null}
                      </span>
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </div>

        <div className="selected-board-actions">
          {state.status === 'success' && !isCreateColumnOpen ? (
            <button
              ref={addColumnButtonRef}
              className="add-column-button"
              onClick={() => setIsCreateColumnOpen(true)}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="add-column-button-icon"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>

              Add column
            </button>
          ) : null}

          {isOwner ? (
            <button
              className={
                isMembersOpen
                  ? 'add-column-button members-toggle-open'
                  : 'add-column-button'
              }
              aria-expanded={isMembersOpen}
              onClick={() => setIsMembersOpen((open) => !open)}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="add-column-button-icon"
                fill="none"
                viewBox="0 0 24 24"
              >
                {isMembersOpen ? (
                  <path d="m6 15 6-6 6 6" />
                ) : (
                  <path d="M12 5v14M5 12h14" />
                )}
              </svg>

              {isMembersOpen ? 'Hide members' : 'Add member'}
            </button>
          ) : null}
        </div>
      </div>

      {isOwner ? (
        <CollapsibleForm
          isOpen={isMembersOpen}
          onCollapse={() => setIsMembersOpen(false)}
        >
          <BoardMembersPanel
            boardId={board.id}
            profileRefreshKey={profileRefreshKey}
            onMembersChange={setMembers}
          />
        </CollapsibleForm>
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

      <section
        id="column-workflow-section"
        className="column-workflow-section"
        aria-label="Board columns"
        tabIndex={-1}
      >
        {state.status === 'success' ? (
          <CollapsibleForm
            isOpen={isCreateColumnOpen}
            onCollapse={collapseCreateColumnForm}
          >
            <CreateColumnForm
              key={createColumnFormKey}
              boardId={board.id}
              nextPosition={getNextColumnPosition()}
              onColumnCreated={handleColumnCreated}
              onCancel={closeCreateColumnForm}
            />
          </CollapsibleForm>
        ) : null}

        {state.status === 'success' && state.columns.length === 0 ? (
          <p className="state-message">
            This board does not have columns yet. Select Add column to create the first workflow stage.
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
              <article
  className="column-card"
  id={`workspace-column-${column.id}`}
  key={column.id}
  tabIndex={-1}
>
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
                        onChange={(event) => {
                          setEditColumnName(event.target.value)

                          if (columnEditWarning) {
                            setColumnEditWarning(null)
                          }
                        }}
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
                        onChange={(event) => {
                          setEditColumnPosition(event.target.value)

                          if (columnEditWarning) {
                            setColumnEditWarning(null)
                          }
                        }}
                      />
                    </label>

                    {columnEditWarning ? (
                      <p
                        className="form-error edit-form-warning"
                        role="alert"
                      >
                        {columnEditWarning}
                      </p>
                    ) : null}

                    <div className="column-card-actions edit-form-actions">
                      <button
                        className="secondary-button small-button edit-save-button"
                        disabled={updatingColumnId === column.id}
                        type="submit"
                      >
                        {updatingColumnId === column.id
                          ? 'Saving...'
                          : 'Save'}
                      </button>

                      <button
                        className="ghost-button small-button edit-cancel-button"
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
                      <div className="column-card-title">
                        <h3>{column.name}</h3>
                        <span>Column {column.position}</span>
                      </div>

                      <div
                        className="column-card-actions"
                        aria-label={`Actions for column ${column.name}`}
                      >
                        <IconActionButton
                          disabled={isColumnBusy}
                          label={`Edit column ${column.name}`}
                          variant="edit"
                          onClick={() => beginEditingColumn(column)}
                        />

                        <IconActionButton
                          disabled={isColumnBusy}
                          label={
                            deletingColumnId === column.id
                              ? `Deleting column ${column.name}`
                              : `Delete column ${column.name}`
                          }
                          variant="delete"
                          onClick={() =>
                            setColumnPendingDeletion(column)
                          }
                        />
                      </div>
                    </div>

                    <ColumnTasks
                      allColumns={state.columns}
                      column={column}
                      refreshKey={taskRefreshKey}
                      onActivityChanged={handleActivityChanged}
                      onTaskMoved={handleTaskMoved}
                      onTaskCountChange={
                        handleTaskCountChange
                      }
                    />
                  </>
                )}
              </article>
            )
          })}
          </div>
        ) : null}
      </section>

      <Presence>
        {columnPendingDeletion ? (
          <ConfirmationDialog
            confirmLabel="Delete column"
            confirmingLabel="Deleting column..."
            description={
              <p>
                <strong>{columnPendingDeletion.name}</strong> and every
                task inside it will be permanently deleted
              </p>
            }
            isConfirming={
              deletingColumnId === columnPendingDeletion.id
            }
            onCancel={() => setColumnPendingDeletion(null)}
            onConfirm={() =>
              void handleDeleteColumn(columnPendingDeletion)
            }
            title="Delete column?"
            warning="This action cannot be undone"
          />
        ) : null}
      </Presence>

      <ActivityFeed
        boardId={board.id}
        refreshKey={
          activityRefreshKey + profileRefreshKey
        }
        onRealtimeActivity={handleRealtimeActivity}
      />
    </section>
  )
}
