import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import {
  OPERATION_SUCCESS_EVENT,
  showOperationSuccess,
  type OperationSuccessNotification,
  type OperationSuccessVariant,
} from './operationSuccess'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('showOperationSuccess', () => {
  it.each<{
    message: string
    variant: OperationSuccessVariant
  }>([
    {
      message: 'Column created',
      variant: 'create',
    },
    {
      message: 'Changes saved',
      variant: 'update',
    },
    {
      message: 'Task moved to In Progress',
      variant: 'move',
    },
    {
      message: 'Member removed',
      variant: 'delete',
    },
  ])(
    'dispatches the $variant notification',
    ({ message, variant }) => {
      const listener = vi.fn()

      window.addEventListener(
        OPERATION_SUCCESS_EVENT,
        listener,
      )

      showOperationSuccess(message, variant)

      expect(listener).toHaveBeenCalledOnce()

      const event = listener.mock.calls[0][0] as
        CustomEvent<OperationSuccessNotification>

      expect(event.detail).toEqual({
        id: expect.any(Number),
        message,
        variant,
      })

      window.removeEventListener(
        OPERATION_SUCCESS_EVENT,
        listener,
      )
    },
  )

  it('creates a new notification identity for each operation', () => {
    const listener = vi.fn()

    window.addEventListener(
      OPERATION_SUCCESS_EVENT,
      listener,
    )

    showOperationSuccess('Board created', 'create')
    showOperationSuccess('Board deleted', 'delete')

    const firstEvent = listener.mock.calls[0][0] as
      CustomEvent<OperationSuccessNotification>
    const secondEvent = listener.mock.calls[1][0] as
      CustomEvent<OperationSuccessNotification>

    expect(firstEvent.detail.id).toEqual(expect.any(Number))
    expect(secondEvent.detail.id).toBeGreaterThan(
      firstEvent.detail.id,
    )

    window.removeEventListener(
      OPERATION_SUCCESS_EVENT,
      listener,
    )
  })
})
