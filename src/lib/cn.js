import { clsx } from 'clsx';

/**
 * Combines class names cleanly without requiring Tailwind Merge.
 * @param {...import('clsx').ClassValue} inputs
 * @returns {string}
 */
export function cn(...inputs) {
  return clsx(inputs);
}
