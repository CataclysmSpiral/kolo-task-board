export const OPERATION_SUCCESS_EVENT =
  'engineering-board-operation-success'

export type OperationSuccessVariant =
  | 'create'
  | 'update'
  | 'move'
  | 'delete'

export type OperationSuccessNotification = {
  id: number
  message: string
  variant: OperationSuccessVariant
}

let nextNotificationId = 0

/**
 * Sends one application-wide success notification.
 *
 * App owns the only toast renderer, so notifications from nested board,
 * column, task, and membership components always appear in the same viewport
 * location and replace the previous toast instead of overlapping it.
 */
export function showOperationSuccess(
  message: string,
  variant: OperationSuccessVariant,
): void {
  window.dispatchEvent(
    new CustomEvent<OperationSuccessNotification>(
      OPERATION_SUCCESS_EVENT,
      {
        detail: {
          id: ++nextNotificationId,
          message,
          variant,
        },
      },
    ),
  )
}
