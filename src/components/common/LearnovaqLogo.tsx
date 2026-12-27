import React from 'react';

interface LearnovaqLogoProps {
  variant?: 'dark' | 'light';
  showMark?: boolean;
  className?: string;
}

export const LearnovaqLogo: React.FC<LearnovaqLogoProps> = ({
  variant = 'light',
  showMark = true,
  className = '',
}) => {
  const isLightText = variant === 'dark';
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      {showMark && (
        <svg
          width="30"
          height="30"
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            width="48"
            height="48"
            rx="10"
            fill={isLightText ? '#122B4E' : '#0B1F3A'}
            stroke={isLightText ? '#C59B27' : 'none'}
            strokeOpacity="0.45"
          />
          <path
            d="M12 31V17.5C12 16.1 13.1 15 14.5 15H20C21.8 15 23.3 15.9 24 17.3C24.7 15.9 26.2 15 28 15H33.5C34.9 15 36 16.1 36 17.5V31C36 32.1 35.1 33 34 33H27.8C26.2 33 24.8 33.8 24 35C23.2 33.8 21.8 33 20.2 33H14C12.9 33 12 32.1 12 31Z"
            stroke="#F8FAFC"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <line x1="24" y1="17.5" x2="24" y2="34.2" stroke="#F8FAFC" strokeWidth="1.8" />
          <path d="M24 8.5L29 11.4L24 14.3L19 11.4L24 8.5Z" fill="#D8B44B" />
          <path d="M16.5 21H20.5M16.5 25.5H20.5M27.5 21H31.5M27.5 25.5H31.5" stroke="#D8B44B" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      )}
      <span
        className={`font-display text-lg font-extrabold tracking-[0.06em] leading-none ${
          isLightText ? 'text-white' : 'text-[#0B1F3A]'
        }`}
      >
        LEARNOVAQ
      </span>
    </span>
  );
};
