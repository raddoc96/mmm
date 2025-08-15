import React from 'react';
import Button from './Button';
import { ArrowPathIcon } from './Icons';

interface HeaderProps {
  onRestart: () => void;
}

const Header: React.FC<HeaderProps> = ({ onRestart }) => {
  return (
    <header className="flex items-center justify-between whitespace-nowrap border-b border-solid border-b-[#223649] px-4 sm:px-10 py-3">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="size-7 text-[#0c7ff2]">
          {/* Simplified SVG Icon for "SlideAI" like effect - can be replaced with actual logo SVG */}
          <svg fill="currentColor" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <path d="M24 4L4 44H44L24 4ZM24 9.6L36.8 39H11.2L24 9.6Z"/>
          </svg>
        </div>
        {/* Wrapper for title. The separate emoji div has been removed. */}
        <h1 className="text-lg sm:text-xl font-bold leading-tight tracking-[-0.015em] text-slate-100">
          Presentation Generator <span className="text-slate-400 text-sm">by RADDOC☯</span>
        </h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-4">
        <Button
          onClick={onRestart}
          variant="primary"
          size="md"
          Icon={ArrowPathIcon}
          className="!px-3 sm:!px-4 !text-xs sm:!text-sm"
        >
          <span className="truncate">Start Over</span>
        </Button>
      </div>
    </header>
  );
};

export default Header;