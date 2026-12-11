import { useState } from 'react'
import { createTask } from '../../api/tasks'
import type { Task } from '../../types/task'

type CreateTaskFormProps = {
  columnId: number
  nextPosition: number
  onTaskCreated: (task: Task) => void
  onCancel: () => void
}

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function CreateTaskForm({
  columnId,
  nextPosition,
  onTaskCreated,
  onCancel,
}: CreateTaskFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    if (!trimmedTitle) {
      setStatus({ type: 'error', message: 'Task title is required' })
      return
    }

    if (trimmedTitle.length > 160) {
      setStatus({
        type: 'error',
        message: 'Task title must be at most 160 characters',
      })
      return
    }

    if (trimmedDescription.length > 1000) {
      setStatus({
        type: 'error',
        message: 'Task description must be at most 1000 characters',
      })
      return
    }

    setStatus({ type: 'submitting' })

    try {
      const createdTask = await createTask(columnId, {
        title: trimmedTitle,
        description: trimmedDescription || null,
        position: nextPosition,
      })

      onTaskCreated(createdTask)
      setTitle('')
      setDescription('')
      setStatus({ type: 'idle' })
    } catch (error) {
      setStatus({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'An unknown error occurred while creating the task',
      })
    }
  }

  const isSubmitting = status.type === 'submitting'

  return (
    <form className="create-task-form" onSubmit={handleSubmit}>
      <div className="form-header compact create-task-form-header">
        <h4>Add task</h4>
      </div>

      <label className="form-field">
        <span>Task title</span>
        <input
          autoFocus
        maxLength={160}
          name="title"
          placeholder="e.g. Build task form"
          type="text"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)

            if (status.type === 'error') {
              setStatus({ type: 'idle' })
            }
          }}
        />
      </label>

      <label className="form-field">
        <span>Description</span>
        <textarea
          maxLength={1000}
          name="description"
          placeholder="Optional task details"
          rows={3}
          value={description}
          onChange={(event) => {
            setDescription(event.target.value)

            if (status.type === 'error') {
              setStatus({ type: 'idle' })
            }
          }}
        />
      </label>

      {status.type === 'error' ? (
        <p className="form-error" role="alert">
          {status.message}
        </p>
      ) : null}

      <div className="form-actions create-task-actions">
        <button
          className="submit-button compact create-task-submit"
          disabled={isSubmitting}
          type="submit"
        >
          {!isSubmitting ? (
          <svg
            aria-hidden="true"
            className="create-task-submit-icon"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        ) : null}

        {isSubmitting ? 'Creating task...' : 'Create task'}
        </button>

        <button
          className="secondary-button compact"
          disabled={isSubmitting}
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
