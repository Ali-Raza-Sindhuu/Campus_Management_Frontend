import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Tone used by StatusBadge/ProgressBar/StatCard icon chips — maps to the
 * admin-* color tokens defined in src/index.css (@theme). */
export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'primary';

export interface StatCardData {
  id: string;
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: Tone;
  trend?: {
    direction: 'up' | 'down';
    value: string;
    caption?: string;
  };
  /** Optional mini trend line (any numeric series). Shown instead of the icon chip. */
  spark?: number[];
}

export interface FilterTab {
  id: string;
  label: string;
  count?: number;
}

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  align?: 'left' | 'right' | 'center';
  /** Hide this column below the given breakpoint, e.g. 'md' hides on mobile. */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
  /** Renders the header as a sort button. Requires `onSortChange` on TableLayout.
   * `key` is the value reported in `sort.key`. */
  sortable?: boolean;
}

export interface TableLayoutAction {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}

export interface TableSort {
  key: string;
  dir: 'asc' | 'desc';
}

/** Optional row-selection props for TableLayout. Fully controlled: the parent
 * owns `selectedKeys` (values returned by `rowKey`). */
export interface TableSelectionProps<T> {
  /** Adds a leading checkbox column with a select-all header checkbox. */
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
  /** Rendered in the bulk bar while at least one row is selected. Receives the
   * selected rows that are currently loaded in `rows`. */
  bulkActions?: (selectedRows: T[]) => ReactNode;
}