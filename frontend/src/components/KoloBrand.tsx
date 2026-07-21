function KoloLogoMark() {
  return (
    <svg
      aria-hidden="true"
      className="kolo-brand-mark"
      fill="none"
      viewBox="0 0 64 64"
    >
      <rect
        className="kolo-brand-mark-background"
        x="2"
        y="2"
        width="60"
        height="60"
        rx="18"
      />

      <rect
        className="kolo-brand-bar kolo-brand-bar-primary"
        x="13"
        y="18"
        width="12"
        height="36"
        rx="5"
      />

      <rect
        className="kolo-brand-bar kolo-brand-bar-secondary"
        x="29"
        y="18"
        width="12"
        height="36"
        rx="5"
      />

      <rect
        className="kolo-brand-bar kolo-brand-bar-tertiary"
        x="45"
        y="18"
        width="12"
        height="36"
        rx="5"
      />

      <circle
        className="kolo-brand-status"
        cx="56"
        cy="18"
        r="5"
      />
    </svg>
  )
}

type KoloBrandProps = {
  alwaysExpanded?: boolean
}

export function KoloBrand({
  alwaysExpanded = false,
}: KoloBrandProps) {
  const className = alwaysExpanded
    ? 'kolo-brand kolo-brand-always-expanded'
    : 'kolo-brand'

  return (
    <button
      aria-label="Refresh Kolo"
      className={className}
      type="button"
      onClick={() => {
        window.location.reload()
      }}
    >
      <KoloLogoMark />

      <span
        aria-hidden="true"
        className="kolo-brand-wordmark"
      >
        <span>Kolo</span>
        <span className="kolo-brand-period">.</span>
      </span>
    </button>
  )
}
