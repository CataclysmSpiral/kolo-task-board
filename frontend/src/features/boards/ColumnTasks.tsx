import { useEffect, useState } from 'react'
import { getColumnTasks } from '../../api/tasks'
import { CreateTaskForm } from './CreateTaskForm'
import type { BoardColumn } from '../../types/column'
import type { Task } from '../../types/task'

type ColumnTasksProps = {
  column: BoardColumn
}

type TaskState =
  | { status: 'loading' }
  | { status: 'success'; tasks: Task[] }
  | { status: 'error'; message: string }

export function ColumnTasks({ column }: ColumnTasksProps) {
  const [state, setState] = useState<TaskState>({ status: 'loading' })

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
  }, [column.id])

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

      {state.tasks.length === 0 ? (
        <div className="task-placeholder">
          No tasks in this column yet. Use the form above to create the first task.
        </div>
      ) : (
        <div className="task-list">
          {state.tasks.map((task) => (
            <article className="task-card" key={task.id}>
              <h4>{task.title}</h4>

              {task.description ? (
                <p>{task.description}</p>
              ) : (
                <p className="muted-text">No description provided.</p>
              )}

              <span className="task-position">Position {task.position}</span>
            </article>
          ))}
        </div>
      )}
    </>
  )
}
