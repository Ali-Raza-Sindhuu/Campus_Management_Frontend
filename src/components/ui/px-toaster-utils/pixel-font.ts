export type StatusTone = 'success' | 'error' | 'warning' | 'info';

export const STATUS_COLORS: Record<StatusTone, StatusTone> = {
  success: 'success',
  error: 'error',
  warning: 'warning',
  info: 'info',
};

export const STATUS_ICONS: Record<StatusTone, readonly (readonly [number, number])[]> = {
  success: [
    [1, 3],
    [2, 4],
    [3, 5],
    [4, 4],
    [5, 3],
    [6, 2],
  ],
  error: [
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 5],
    [6, 6],
    [6, 1],
    [5, 2],
    [4, 3],
    [3, 4],
    [2, 5],
    [1, 6],
  ],
  warning: [
    [3, 1],
    [3, 2],
    [3, 3],
    [3, 4],
    [3, 6],
  ],
  info: [
    [3, 1],
    [3, 3],
    [3, 4],
    [3, 5],
    [4, 3],
    [4, 4],
    [4, 5],
  ],
};
