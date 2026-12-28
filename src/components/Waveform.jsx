import React from 'react';

const BAR_HEIGHTS = [35, 65, 95, 55, 85, 45, 75, 50];
const BAR_DELAYS = [0, 0.14, 0.28, 0.1, 0.22, 0.34, 0.18, 0.06];

export default function Waveform({ active = false, colorClass = 'bg-current', label }) {
  return (
    <div
      className={`inline-flex h-6 items-end gap-[3px] ${active ? 'waveform-active' : ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      {BAR_HEIGHTS.map((height, idx) => (
        <span
          key={idx}
          className={`waveform-bar w-[3.5px] rounded-full ${colorClass} transition-opacity duration-200 ${
            active ? 'opacity-100' : 'opacity-35'
          }`}
          style={{
            height: `${height}%`,
            animationDelay: `${BAR_DELAYS[idx]}s`,
          }}
        />
      ))}
    </div>
  );
}
