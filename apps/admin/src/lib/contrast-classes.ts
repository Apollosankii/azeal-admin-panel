/** Explicit contrast-safe classes using Stitch design tokens. */
// Using CSS variables for theme-aware contrast.

export const textHeading =
  "text-[var(--color-on-surface)] dark:text-[var(--color-on-surface)] font-family-heading";

export const textDescription =
  "text-[var(--color-on-surface-variant)] dark:text-[var(--color-on-surface-variant)]";

export const textDescriptionSm =
  "text-sm text-[var(--color-on-surface-variant)] dark:text-[var(--color-on-surface-variant)]";

export const textDescriptionXs =
  "text-xs text-[var(--color-on-surface-variant)] dark:text-[var(--color-on-surface-variant)]";

export const tableHeaderRow =
  "border-b bg-[var(--color-surface-container-low)] dark:bg-[var(--color-surface-container-low)]";

export const tableHeaderCell =
  "text-left font-medium text-[var(--color-on-surface)] dark:text-[var(--color-on-surface-variant)]";

export const tableRowHover =
  "border-b last:border-0 transition-colors hover:bg-[var(--color-surface-container-low)] dark:hover:bg-[var(--color-surface-container-high)]";

/** Hover highlight for feed rows, list items, and nested cards (no border utilities). */
export const surfaceRowHover =
  "transition-colors hover:bg-[var(--color-surface-container-low)] dark:hover:bg-[var(--color-surface-container-high)]";

/** Selected table/list row — avoids light-theme blue washes in dark mode. */
export const tableRowSelected =
  "bg-[var(--color-primary-fixed)]/30 dark:bg-[var(--color-surface-container-high)]";

/** Unread notification or highlighted list item. */
export const unreadItemHighlight =
  "bg-[var(--color-primary-fixed)]/25 dark:bg-[var(--color-surface-container-high)]";

export const iconMuted =
  "text-[var(--color-on-surface-variant)] dark:text-[var(--color-on-surface-variant)]";
