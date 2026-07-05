import { useEffect, useState } from 'react'
import { getColumnTasks } from '../../api/tasks'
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

  if (state.tasks.length === 0) {
    return (
      <div className="task-placeholder">
        No tasks in this column yet. Task creation will be added next.
      </div>
    )
  }

  return (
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
  )
}
