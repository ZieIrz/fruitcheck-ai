import React from 'react';

/**
 * Ikon garis bersih dan tegas untuk ketiga buah yang didukung:
 * Pisang, Stroberi, dan Tomat.
 */
export default function FruitIcon({ fruitKey, className = 'h-6 w-6' }) {
  if (fruitKey === 'pisang') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M5 17c4.5 2.5 11.5.5 14-5.5 1.2-3 .8-6-.5-8-.7-.5-2-.3-2.5.4 0 2.5-.8 5.2-3 7.4C10.5 13.8 7.5 14.5 5 14c-1.1.3-1.4 2.1 0 3Z" />
        <path d="M16 4l1.8-1.5" />
      </svg>
    );
  }

  if (fruitKey === 'stroberi') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 7c-4.5 0-7 2.8-6.4 6.8C6.2 17.8 9.2 21 12 21s5.8-3.2 6.4-7.2C19 9.8 16.5 7 12 7Z" />
        <path d="M12 7c-1.8-2-4-2.5-5.5-2 1 1.6 2.8 2.2 5.5 2Z" />
        <path d="M12 7c1.8-2 4-2.5 5.5-2-1 1.6-2.8 2.2-5.5 2Z" />
        <path d="M12 7V3.5" />
        <circle cx="9.8" cy="12.5" r="0.6" fill="currentColor" stroke="none" />
        <circle cx="14.2" cy="12.5" r="0.6" fill="currentColor" stroke="none" />
        <circle cx="12" cy="15.8" r="0.6" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // Tomat
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="13.5" r="7.5" />
      <path d="M12 6c-1.6-1.8-3.5-2-4.8-1.4C8.4 6 10.2 6.5 12 6Z" />
      <path d="M12 6c1.6-1.8 3.5-2 4.8-1.4C15.6 6 13.8 6.5 12 6Z" />
      <path d="M12 6V3.5" />
      <path d="M9.5 11.5a3.5 3.5 0 0 1 2.2-1" />
    </svg>
  );
}
