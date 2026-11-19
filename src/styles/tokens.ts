/** Shared visual tokens for the NorthBridge application shell and admin UI. */
export const adminTokens = {
  fontFamily: "'Inter Variable', Inter, system-ui, sans-serif",
  fontFamilyClass: 'font-admin',
  colors: {
    sidebarBackground: 'var(--color-surface)',
    activeTeal: 'var(--color-primary)',
    activeTealLight: 'var(--color-primary-soft)',
    contentBackground: 'var(--color-page)',
    ink: 'var(--color-ink)',
    sky: 'var(--color-primary-soft)',
    danger: 'var(--color-danger)',
    tealDark: 'var(--color-primary-hover)',
    financePrimary: 'var(--color-primary)',
    financePrimaryHover: 'var(--color-primary-hover)',
    financeBackground: 'var(--color-page)',
    financeBorder: 'var(--color-line)',
    primary: 'var(--color-primary)',
    primaryHover: 'var(--color-primary-hover)',
    primarySoft: 'var(--color-primary-soft)',
    success: 'var(--color-success)',
    successSoft: 'var(--color-success-soft)',
    warning: 'var(--color-warning)',
    warningSoft: 'var(--color-warning-soft)',
    dangerSoft: 'var(--color-danger-soft)',
    neutral: 'var(--color-neutral)',
    neutralSoft: 'var(--color-neutral-soft)',
    info: 'var(--color-info)',
    infoSoft: 'var(--color-info-soft)',
  },
  spacing: {
    cardPadding: 'p-5',
  },
  radius: {
    input: 'rounded-lg',
    card: 'rounded-xl',
    pill: 'rounded-full',
  },
  shadow: {
    card: 'shadow-none',
    popover: 'shadow-xl',
  },
} as const;

export const fontFamilyClass = adminTokens.fontFamilyClass;
