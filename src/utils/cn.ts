import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Combines conditional classNames and resolves conflicting Tailwind utilities (last one wins), shadcn/ui-style. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
