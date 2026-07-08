import { useEffect, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { getColumnTasks, moveTask } from '../../api/tasks'
import { CreateTaskForm } from './CreateTaskForm'
import type { BoardColumn } from '../../types/column'
import type { Task } from '../../types/task'

const TASK_ID_TRANSFER_KEY = 'application/x-task-id'
const SOURCE_COLUMN_ID_TRANSFER_KEY = 'application/x-source-column-id'

type ColumnTasksProps = {
  allColumns: BoardColumn[]
  column: BoardColumn
  refreshKey: number
  onActivityChanged: () => void
  onTaskMoved: () => void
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
}: ColumnTasksProps) {
  const [state, setState] = useState<TaskState>({ status: 'loading' })
  const [movingTaskId, setMovingTaskId] = useState<number | null>(null)
  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null)
  const [isDragOverColumn, setIsDragOverColumn] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)

  useEffect(() => {
    let ignoreResult = false

    async function loadTasks() {
      setState({ status: 'loading' })

      try {
        const tasks = await getColumnTasks(column.id)

        if (!ignoreResult) {
          setState({ status: 'success', tasks })
        }
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while loading tasks.',
          })
        }
      }
    }

    void loadTasks()

    return () => {
      ignoreResult = true
    }
  }, [column.id, refreshKey])

  function getNextTaskPosition() {
    if (state.status !== 'success' || state.tasks.length === 0) {
      return 0
    }

    return Math.max(...state.tasks.map((task) => task.position)) + 1
  }

  function handleTaskCreated(task: Task) {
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

  async function moveTaskToColumn(
    taskId: number,
    sourceColumnId: number,
    targetColumnId: number,
  ) {
    if (!targetColumnId || targetColumnId === sourceColumnId) {
      return
    }

    setMovingTaskId(taskId)
    setMoveError(null)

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

      onTaskMoved()
    } catch (error) {
      setMoveError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while moving the task.',
      )
    } finally {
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

  function handleTaskDragStart(
    task: Task,
    event: DragEvent<HTMLElement>,
  ): void {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData(TASK_ID_TRANSFER_KEY, String(task.id))
    event.dataTransfer.setData(
      SOURCE_COLUMN_ID_TRANSFER_KEY,
      String(task.columnId),
    )
    event.dataTransfer.setData('text/plain', task.title)
    setDraggingTaskId(task.id)
  }

  function handleTaskDragEnd(): void {
    setDraggingTaskId(null)
    setIsDragOverColumn(false)
  }

  function handleColumnDragEnter(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    setIsDragOverColumn(true)
  }

  function handleColumnDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setIsDragOverColumn(true)
  }

  function handleColumnDragLeave(event: DragEvent<HTMLDivElement>): void {
    const nextTarget = event.relatedTarget

    if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
      return
    }

    setIsDragOverColumn(false)
  }

  async function handleTaskDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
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
      <CreateTaskForm
        columnId={column.id}
        nextPosition={getNextTaskPosition()}
        onTaskCreated={handleTaskCreated}
      />

      {moveError ? (
        <p className="form-error" role="alert">
          {moveError}
        </p>
      ) : null}

      <p className="task-drag-hint">
        Drag tasks into this column or use the Move to dropdown.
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
            No tasks in this column yet. Use the form above to create the first
            task, or drag a task here.
          </div>
        ) : (
          <div className="task-list">
            {state.tasks.map((task) => (
              <article
                className={`task-card ${
                  draggingTaskId === task.id ? 'dragging' : ''
                }`}
                draggable={movingTaskId !== task.id}
                key={task.id}
                onDragStart={(event) => handleTaskDragStart(task, event)}
                onDragEnd={handleTaskDragEnd}
              >
                <h4>{task.title}</h4>

                {task.description ? (
                  <p>{task.description}</p>
                ) : (
                  <p className="muted-text">No description provided.</p>
                )}

                <span className="task-position">
                  Position {task.position}
                </span>

                <label className="task-move-field">
                  <span>Move to</span>
                  <select
                    disabled={movingTaskId === task.id}
                    value=""
                    onChange={(event) => void handleMoveTask(task, event)}
                  >
                    <option disabled value="">
                      Choose column
                    </option>

                    {allColumns
                      .filter(
                        (targetColumn) => targetColumn.id !== task.columnId,
                      )
                      .map((targetColumn) => (
                        <option key={targetColumn.id} value={targetColumn.id}>
                          {targetColumn.name}
                        </option>
                      ))}
                  </select>
                </label>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
