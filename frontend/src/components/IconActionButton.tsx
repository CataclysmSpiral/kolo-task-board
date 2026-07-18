import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react'

export type IconActionButtonVariant =
  | 'edit'
  | 'delete'
  | 'move-up'
  | 'move-down'

type IconActionButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'type'
> & {
  label: string
  variant: IconActionButtonVariant
}

function EditIcon(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="icon-action-button-svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M12 20H5a1 1 0 0 1-1-1v-7" />
      <path d="m16.5 3.5 4 4L11 17l-5 1 1-5 9.5-9.5Z" />
    </svg>
  )
}

function DeleteIcon(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="icon-action-button-svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
    </svg>
  )
}

function MoveIcon({
  direction,
}: {
  direction: 'up' | 'down'
}): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="icon-action-button-svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      {direction === 'up' ? (
        <path d="m6 15 6-6 6 6" />
      ) : (
        <path d="m6 9 6 6 6-6" />
      )}
    </svg>
  )
}

function getActionIcon(
  variant: IconActionButtonVariant,
): ReactNode {
  if (variant === 'edit') {
    return <EditIcon />
  }

  if (variant === 'delete') {
    return <DeleteIcon />
  }

  return (
    <MoveIcon
      direction={variant === 'move-up' ? 'up' : 'down'}
    />
  )
}

/**
 * Renders a compact, accessible icon-only action button
 *
 * The visible icon is decorative while the label remains available to screen
 * readers and appears as a native tooltip for pointer users
 */
export function IconActionButton({
  className,
  label,
  variant,
  ...buttonProps
}: IconActionButtonProps) {
  const classes = [
    'icon-action-button',
    variant,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      {...buttonProps}
      aria-label={label}
      className={classes}
      title={label}
      type="button"
    >
      {getActionIcon(variant)}
    </button>
  )
}
