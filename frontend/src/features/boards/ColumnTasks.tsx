import { useEffect, useRef, useState } from 'react'
import type {
  ChangeEvent,
  DragEvent as ReactDragEvent,
  FormEvent,
} from 'react'
import {
  deleteTask,
  getColumnTasks,
  moveTask,
  updateTask,
} from '../../api/tasks'
import { ConfirmationDialog } from '../../components/ConfirmationDialog'
import { Presence } from '../../components/Presence'
import { IconActionButton } from '../../components/IconActionButton'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import { CreateTaskForm } from './CreateTaskForm'
import { CollapsibleForm } from '../../components/CollapsibleForm'
import type { BoardColumn } from '../../types/column'
import type { Task } from '../../types/task'

const TASK_ID_TRANSFER_KEY = 'application/x-task-id'
const SOURCE_COLUMN_ID_TRANSFER_KEY = 'application/x-source-column-id'
const AUTO_SCROLL_EDGE_THRESHOLD_PX = 300
const MAX_AUTO_SCROLL_SPEED_PX = 650

type ColumnTasksProps = {
  allColumns: BoardColumn[]
  column: BoardColumn
  refreshKey: number
  onActivityChanged: () => void
  onTaskMoved: (
    targetColumn?: BoardColumn,
  ) => void
  onTaskCountChange?: (
    columnId: number,
    taskCount: number | null,
  ) => void
}

type TaskState =
  | { status: 'loading' }
  | { status: 'success'; tasks: Task[] }
  | { status: 'error'; message: string }

export function ColumnTasks({
  allColumns,
  column,
  refreshKey,
  onActivityChanged,
  onTaskMoved,
  onTaskCountChange,
}: ColumnTasksProps) {
  const autoScrollFrameRef = useRef<number | null>(null)
  const autoScrollVelocityRef = useRef({ x: 0, y: 0 })
  const autoScrollEnabledRef = useRef(false)

  const [state, setState] = useState<TaskState>({ status: 'loading' })
  const stateRef = useRef<TaskState>(state)
  stateRef.current = state
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false)
  const [createTaskFormKey, setCreateTaskFormKey] = useState(0)
  const addTaskButtonRef = useRef<HTMLButtonElement>(null)
  const shouldRestoreAddTaskFocusRef = useRef(false)

  const [movingTaskId, setMovingTaskId] = useState<number | null>(null)
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null)
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null)
  const [deletingTaskId, setDeletingTaskId] = useState<number | null>(null)
  const [taskPendingDeletion, setTaskPendingDeletion] =
    useState<Task | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [taskEditWarning, setTaskEditWarning] = useState<string | null>(null)
  const [isDragOverColumn, setIsDragOverColumn] = useState(false)
  const {
    feedback: taskFeedback,
    showSuccess: showTaskSuccess,
    showError: showTaskError,
    clearFeedback: clearTaskFeedback,
  } = useOperationFeedback()

  useEffect(() => {
    if (
      !isCreateTaskOpen &&
      shouldRestoreAddTaskFocusRef.current
    ) {
      shouldRestoreAddTaskFocusRef.current = false
      addTaskButtonRef.current?.focus()
    }
  }, [isCreateTaskOpen])

  function stopAutoScroll() {
    autoScrollEnabledRef.current = false
    autoScrollVelocityRef.current = { x: 0, y: 0 }

    if (autoScrollFrameRef.current !== null) {
      window.cancelAnimationFrame(autoScrollFrameRef.current)
      autoScrollFrameRef.current = null
    }
  }

  function runAutoScroll() {
    if (!autoScrollEnabledRef.current) {
      autoScrollFrameRef.current = null
      return
    }

    const { x, y } = autoScrollVelocityRef.current

    if (x === 0 && y === 0) {
      autoScrollFrameRef.current = null
      return
    }

    window.scrollBy(x, y)
    autoScrollFrameRef.current = window.requestAnimationFrame(runAutoScroll)
  }

  function scheduleAutoScroll(x: number, y: number) {
    if (!autoScrollEnabledRef.current) {
      return
    }

    autoScrollVelocityRef.current = { x, y }

    if (x === 0 && y === 0) {
      autoScrollVelocityRef.current = { x: 0, y: 0 }
      return
    }

    if (autoScrollFrameRef.current === null) {
      autoScrollFrameRef.current = window.requestAnimationFrame(runAutoScroll)
    }
  }

  function getAutoScrollSpeed(distanceIntoEdge: number): number {
    const edgeRatio = Math.min(
      Math.max(distanceIntoEdge / AUTO_SCROLL_EDGE_THRESHOLD_PX, 0),
      1,
    )

    return Math.ceil(edgeRatio * MAX_AUTO_SCROLL_SPEED_PX)
  }

  function updateAutoScroll(clientX: number, clientY: number) {
    if (!autoScrollEnabledRef.current) {
      return
    }

    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    let scrollX = 0
    let scrollY = 0

    if (clientY < AUTO_SCROLL_EDGE_THRESHOLD_PX) {
      scrollY = -getAutoScrollSpeed(AUTO_SCROLL_EDGE_THRESHOLD_PX - clientY)
    } else if (viewportHeight - clientY < AUTO_SCROLL_EDGE_THRESHOLD_PX) {
      scrollY = getAutoScrollSpeed(
        AUTO_SCROLL_EDGE_THRESHOLD_PX - (viewportHeight - clientY),
      )
    }

    if (clientX < AUTO_SCROLL_EDGE_THRESHOLD_PX) {
      scrollX = -getAutoScrollSpeed(AUTO_SCROLL_EDGE_THRESHOLD_PX - clientX)
    } else if (viewportWidth - clientX < AUTO_SCROLL_EDGE_THRESHOLD_PX) {
      scrollX = getAutoScrollSpeed(
        AUTO_SCROLL_EDGE_THRESHOLD_PX - (viewportWidth - clientX),
      )
    }

    scheduleAutoScroll(scrollX, scrollY)
  }

  useEffect(() => {
    let ignoreResult = false

    async function loadTasks() {
      setState((currentState) =>
        currentState.status === 'success'
          ? currentState
          : { status: 'loading' },
      )
      if (stateRef.current.status !== 'success') {
        onTaskCountChange?.(
          column.id,
          null,
        )
      }

      try {
        const tasks = await getColumnTasks(column.id)

        if (!ignoreResult) {
          setState({ status: 'success', tasks })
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
                  : 'An unknown error occurred while loading tasks',
            }
          })
        }
      }
    }

    void loadTasks()

    return () => {
      ignoreResult = true
    }
  }, [
    column.id,
    onTaskCountChange,
    refreshKey,
  ])

  useEffect(() => {
    if (state.status === 'success') {
      onTaskCountChange?.(
        column.id,
        state.tasks.length,
      )
    }
  }, [
    column.id,
    onTaskCountChange,
    state,
  ])

  useEffect(() => {
    if (draggingTaskId === null) {
      stopAutoScroll()
      return undefined
    }

    function handleWindowDragOver(event: globalThis.DragEvent) {
      updateAutoScroll(event.clientX, event.clientY)
    }

    function handleGlobalDragEnd() {
      stopAutoScroll()
      setDraggingTaskId(null)
      setIsDragOverColumn(false)
    }

    window.addEventListener('dragover', handleWindowDragOver)
    window.addEventListener('drop', handleGlobalDragEnd, true)
    window.addEventListener('dragend', handleGlobalDragEnd, true)
    window.addEventListener('mouseup', handleGlobalDragEnd, true)
    window.addEventListener('blur', handleGlobalDragEnd)

    return () => {
      window.removeEventListener('dragover', handleWindowDragOver)
      window.removeEventListener('drop', handleGlobalDragEnd, true)
      window.removeEventListener('dragend', handleGlobalDragEnd, true)
      window.removeEventListener('mouseup', handleGlobalDragEnd, true)
      window.removeEventListener('blur', handleGlobalDragEnd)
      stopAutoScroll()
    }
  }, [draggingTaskId])

  function getNextTaskPosition() {
    if (state.status !== 'success' || state.tasks.length === 0) {
      return 0
    }

    return Math.max(...state.tasks.map((task) => task.position)) + 1
  }

  function closeCreateTaskForm() {
    shouldRestoreAddTaskFocusRef.current = true
    setIsCreateTaskOpen(false)
    setCreateTaskFormKey((key) => key + 1)
  }

  function collapseCreateTaskForm() {
    setIsCreateTaskOpen(false)
  }

  function handleTaskCreated(task: Task) {
    closeCreateTaskForm()
    showTaskSuccess(
      `Task added to ${column.name}`,
      'create',
    )

    setState((currentState) => {
      if (currentState.status !== 'success') {
        return { status: 'success', tasks: [task] }
      }

      return {
        status: 'success',
        tasks: [...currentState.tasks, task].sort(
          (firstTask, secondTask) => firstTask.position - secondTask.position,
        ),
      }
    })

    onActivityChanged()
  }

  function beginEditingTask(task: Task) {
    setEditingTaskId(task.id)
    setEditTitle(task.title)
    setEditDescription(task.description ?? '')
    setTaskEditWarning(null)
    clearTaskFeedback()
  }

  function cancelEditingTask() {
    setEditingTaskId(null)
    setEditTitle('')
    setEditDescription('')
    setTaskEditWarning(null)
  }

  async function handleUpdateTask(task: Task, event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedTitle = editTitle.trim()
    const trimmedDescription = editDescription.trim()

    if (!trimmedTitle) {
      setTaskEditWarning('Task title is required')
      return
    }

    const originalDescription = task.description?.trim() ?? ''
    const titleChanged = trimmedTitle !== task.title
    const descriptionChanged =
      trimmedDescription !== originalDescription

    if (!titleChanged && !descriptionChanged) {
      setTaskEditWarning(
        'Change the task title or description before saving',
      )
      return
    }

    setTaskEditWarning(null)
    setUpdatingTaskId(task.id)
    clearTaskFeedback()

    try {
      const updatedTask = await updateTask(task.id, {
        title: trimmedTitle,
        description: trimmedDescription || null,
      })

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          tasks: currentState.tasks
            .map((currentTask) =>
              currentTask.id === updatedTask.id ? updatedTask : currentTask,
            )
            .sort(
              (firstTask, secondTask) =>
                firstTask.position - secondTask.position,
            ),
        }
      })

      cancelEditingTask()
      onActivityChanged()
      showTaskSuccess('Changes saved', 'update')
    } catch (error) {
      showTaskError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while updating the task',
      )
    } finally {
      setUpdatingTaskId(null)
    }
  }

  async function handleDeleteTask(task: Task) {
    setDeletingTaskId(task.id)
    clearTaskFeedback()

    try {
      await deleteTask(task.id)

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          tasks: currentState.tasks.filter(
            (currentTask) => currentTask.id !== task.id,
          ),
        }
      })

      if (editingTaskId === task.id) {
        cancelEditingTask()
      }

      onActivityChanged()
      setTaskPendingDeletion(null)
      showTaskSuccess('Task deleted', 'delete')
    } catch (error) {
      showTaskError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while deleting the task',
      )
    } finally {
      setDeletingTaskId(null)
    }
  }

  async function moveTaskToColumn(
    taskId: number,
    sourceColumnId: number,
    targetColumnId: number,
  ) {
    if (!targetColumnId || targetColumnId === sourceColumnId) {
      return
    }

    const targetColumn = allColumns.find(
      (candidateColumn) => candidateColumn.id === targetColumnId,
    )

    setMovingTaskId(taskId)
    clearTaskFeedback()

    try {
      const targetTasks = await getColumnTasks(targetColumnId)
      const newPosition =
        targetTasks.length === 0
          ? 0
          : Math.max(...targetTasks.map((targetTask) => targetTask.position)) + 1

      await moveTask(taskId, {
        targetColumnId,
        newPosition,
      })

      onTaskMoved(targetColumn)
    } catch (error) {
      showTaskError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while moving the task',
      )
    } finally {
      stopAutoScroll()
      setMovingTaskId(null)
    }
  }

  async function handleMoveTask(
    task: Task,
    event: ChangeEvent<HTMLSelectElement>,
  ) {
    const targetColumnId = Number(event.target.value)
    event.target.value = ''

    await moveTaskToColumn(task.id, task.columnId, targetColumnId)
  }

  async function handleReorderTask(
    task: Task,
    newPosition: number,
  ) {
    if (
      state.status !== 'success' ||
      newPosition < 0 ||
      newPosition >= state.tasks.length ||
      newPosition === task.position
    ) {
      return
    }

    setMovingTaskId(task.id)
    clearTaskFeedback()

    try {
      await moveTask(task.id, {
        targetColumnId: column.id,
        newPosition,
      })

      onTaskMoved()
    } catch (error) {
      showTaskError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while reordering the task',
      )
    } finally {
      setMovingTaskId(null)
    }
  }

  function handleTaskDragStart(
    task: Task,
    event: ReactDragEvent<HTMLElement>,
  ): void {
    if (editingTaskId === task.id) {
      event.preventDefault()
      return
    }

    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(TASK_ID_TRANSFER_KEY, String(task.id))
    event.dataTransfer.setData(
      SOURCE_COLUMN_ID_TRANSFER_KEY,
      String(task.columnId),
    )
    event.dataTransfer.setData('text/plain', task.title)
    autoScrollEnabledRef.current = true
    setDraggingTaskId(task.id)
  }

  function handleTaskDragEnd(): void {
    stopAutoScroll()
    setDraggingTaskId(null)
    setIsDragOverColumn(false)
  }

  function handleColumnDragEnter(event: ReactDragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setIsDragOverColumn(true)
  }

  function handleColumnDragOver(event: ReactDragEvent<HTMLDivElement>): void {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    updateAutoScroll(event.clientX, event.clientY)
    setIsDragOverColumn(true)
  }

  function handleColumnDragLeave(event: ReactDragEvent<HTMLDivElement>): void {
    const nextTarget = event.relatedTarget

    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
      return
    }

    setIsDragOverColumn(false)
  }

  async function handleTaskDrop(event: ReactDragEvent<HTMLDivElement>) {
    event.preventDefault()
    stopAutoScroll()
    setDraggingTaskId(null)
    setIsDragOverColumn(false)

    const taskId = Number(event.dataTransfer.getData(TASK_ID_TRANSFER_KEY))
    const sourceColumnId = Number(
      event.dataTransfer.getData(SOURCE_COLUMN_ID_TRANSFER_KEY),
    )

    if (!taskId || !sourceColumnId) {
      return
    }

    await moveTaskToColumn(taskId, sourceColumnId, column.id)
  }

  if (state.status === 'loading') {
    return <p className="task-state-message">Loading tasks...</p>
  }

  if (state.status === 'error') {
    return (
      <div className="task-state-message task-error-message" role="alert">
        <strong>Could not load tasks.</strong>
        <span>{state.message}</span>
      </div>
    )
  }

  return (
    <>
      {!isCreateTaskOpen ? (
        <button
          ref={addTaskButtonRef}
          className="add-task-button"
          onClick={() => setIsCreateTaskOpen(true)}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="add-task-button-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>

          Add task
        </button>
      ) : null}

      <CollapsibleForm
        isOpen={isCreateTaskOpen}
        onCollapse={collapseCreateTaskForm}
      >
        <CreateTaskForm
          key={createTaskFormKey}
          columnId={column.id}
          nextPosition={getNextTaskPosition()}
          onTaskCreated={handleTaskCreated}
          onCancel={closeCreateTaskForm}
        />
      </CollapsibleForm>

      <OperationFeedbackMessage feedback={taskFeedback} />

      <p className="task-drag-hint">
        Drag tasks into this column or use the Move to dropdown
      </p>

      <div
        className={`task-drop-zone ${isDragOverColumn ? 'drag-over' : ''}`}
        onDragEnter={handleColumnDragEnter}
        onDragOver={handleColumnDragOver}
        onDragLeave={handleColumnDragLeave}
        onDrop={(event) => void handleTaskDrop(event)}
      >
        {state.tasks.length === 0 ? (
          <div className="task-placeholder">
            No tasks in this column yet. Select Add task to create the first
          task, or drag a task here
          </div>
        ) : (
          <div className="task-list">
            {state.tasks.map((task, taskIndex) => {
              const isTaskBusy =
                movingTaskId === task.id ||
                updatingTaskId === task.id ||
                deletingTaskId === task.id
              const isEditing = editingTaskId === task.id

              return (
                <article
                  className={`task-card ${
                    draggingTaskId === task.id ? 'dragging' : ''
                  }`}
                  draggable={!isTaskBusy && !isEditing}
id={`workspace-task-${task.id}`}
tabIndex={-1}
                  key={task.id}
                  onDragStart={(event) => handleTaskDragStart(task, event)}
                  onDragEnd={handleTaskDragEnd}
                >
                  {isEditing ? (
                    <form
                      className="task-edit-form"
                      onSubmit={(event) => void handleUpdateTask(task, event)}
                    >
                      <label>
                        <span>Title</span>
                        <input
                          disabled={updatingTaskId === task.id}
                          maxLength={160}
                          value={editTitle}
                          onChange={(event) => {
                            setEditTitle(event.target.value)

                            if (taskEditWarning) {
                              setTaskEditWarning(null)
                            }
                          }}
                        />
                      </label>

                      <label>
                        <span>Description</span>
                        <textarea
                          disabled={updatingTaskId === task.id}
                          maxLength={1000}
                          rows={3}
                          value={editDescription}
                          onChange={(event) => {
                            setEditDescription(event.target.value)

                            if (taskEditWarning) {
                              setTaskEditWarning(null)
                            }
                          }}
                        />
                      </label>

                      {taskEditWarning ? (
                        <p
                          className="form-error edit-form-warning"
                          role="alert"
                        >
                          {taskEditWarning}
                        </p>
                      ) : null}

                      <div className="task-card-actions edit-form-actions">
                        <button
                          className="secondary-button small-button edit-save-button"
                          disabled={updatingTaskId === task.id}
                          type="submit"
                        >
                          {updatingTaskId === task.id ? 'Saving...' : 'Save'}
                        </button>

                        <button
                          className="ghost-button small-button edit-cancel-button"
                          disabled={updatingTaskId === task.id}
                          type="button"
                          onClick={cancelEditingTask}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="task-card-content">
                        <div className="task-card-header">
                          <h4>{task.title}</h4>

                          <div
                            className="task-card-actions"
                            aria-label={`Actions for task ${task.title}`}
                          >
                            <IconActionButton
                              disabled={isTaskBusy}
                              label={`Edit task ${task.title}`}
                              variant="edit"
                              onClick={() => beginEditingTask(task)}
                            />

                            <IconActionButton
                              disabled={isTaskBusy}
                              label={
                                deletingTaskId === task.id
                                  ? `Deleting task ${task.title}`
                                  : `Delete task ${task.title}`
                              }
                              variant="delete"
                              onClick={() =>
                                setTaskPendingDeletion(task)
                              }
                            />
                          </div>
                        </div>

                        {task.description ? (
                          <p>{task.description}</p>
                        ) : (
                          <p className="muted-text">No description provided</p>
                        )}

                      </div>

                      <div className="task-card-movement">
                        <div
                          aria-label={`Order controls for task ${task.title}`}
                          className="task-order-controls"
                        >
                          <span>Order</span>

                          <div className="task-order-actions">
                            <IconActionButton
                              disabled={isTaskBusy || taskIndex === 0}
                              label={`Move task ${task.title} up`}
                              variant="move-up"
                              onClick={() =>
                                void handleReorderTask(
                                  task,
                                  taskIndex - 1,
                                )
                              }
                            />

                            <IconActionButton
                              disabled={
                                isTaskBusy ||
                                taskIndex === state.tasks.length - 1
                              }
                              label={`Move task ${task.title} down`}
                              variant="move-down"
                              onClick={() =>
                                void handleReorderTask(
                                  task,
                                  taskIndex + 1,
                                )
                              }
                            />
                          </div>
                        </div>

                        <label className="task-move-field">
                          <span>Move to</span>
                          <select
                            aria-label="Move to"
                            disabled={isTaskBusy}
                            value=""
                            onChange={(event) =>
                              void handleMoveTask(task, event)
                            }
                          >
                            <option disabled value="">
                              Choose column
                            </option>

                            {allColumns
                              .filter(
                                (targetColumn) =>
                                  targetColumn.id !== task.columnId,
                              )
                              .map((targetColumn) => (
                                <option
                                  key={targetColumn.id}
                                  value={targetColumn.id}
                                >
                                  {targetColumn.name}
                                </option>
                              ))}
                          </select>
                        </label>
                      </div>
                    </>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>

      <Presence>
        {taskPendingDeletion ? (
          <ConfirmationDialog
            confirmLabel="Delete task"
            confirmingLabel="Deleting task..."
            description={
              <p>
                <strong>{taskPendingDeletion.title}</strong> will be
                permanently deleted
              </p>
            }
            isConfirming={
              deletingTaskId === taskPendingDeletion.id
            }
            onCancel={() => setTaskPendingDeletion(null)}
            onConfirm={() =>
              void handleDeleteTask(taskPendingDeletion)
            }
            title="Delete task?"
            warning="This action cannot be undone"
          />
        ) : null}
      </Presence>
    </>
  )
}
