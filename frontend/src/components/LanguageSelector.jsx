import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { SUPPORTED_LANGUAGES } from '../constants/languages';

export default function LanguageSelector({
  selectedLanguage,
  defaultLanguage = 'en',
  onSelectLanguage,
  dropdownPosition = 'right',
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [internalLang, setInternalLang] = useState(defaultLanguage);
  const [coords, setCoords] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    openUpwards: false,
  });

  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const currentLang = selectedLanguage !== undefined ? selectedLanguage : internalLang;

  // Calculate coordinates relative to viewport
  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuHeight = 280; // approximate dropdown height
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < menuHeight && rect.top > menuHeight;

    setCoords({
      top: rect.bottom + 6,
      bottom: window.innerHeight - rect.top + 6,
      left: rect.left,
      right: window.innerWidth - rect.right,
      openUpwards,
    });
  }, []);

  // Recalculate on open, window scroll (including child scroll containers), and window resize
  useEffect(() => {
    if (isOpen) {
      updatePosition();

      const handleScrollOrResize = () => {
        updatePosition();
      };

      window.addEventListener('scroll', handleScrollOrResize, true);
      window.addEventListener('resize', handleScrollOrResize);

      return () => {
        window.removeEventListener('scroll', handleScrollOrResize, true);
        window.removeEventListener('resize', handleScrollOrResize);
      };
    }
  }, [isOpen, updatePosition]);

  // Click outside and ESC key listeners
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        buttonRef.current && buttonRef.current.contains(event.target)
      ) {
        return;
      }
      if (
        menuRef.current && menuRef.current.contains(event.target)
      ) {
        return;
      }
      setIsOpen(false);
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const activeLanguageObj =
    SUPPORTED_LANGUAGES.find((lang) => lang.code === currentLang) ||
    SUPPORTED_LANGUAGES[0];

  const handleSelect = (code) => {
    setInternalLang(code);
    setIsOpen(false);
    if (onSelectLanguage) {
      onSelectLanguage(code);
    }
  };

  // Fixed style calculation for portalled menu
  const menuStyle = {
    position: 'fixed',
    zIndex: 99999,
    width: '13.5rem',
    ...(coords.openUpwards
      ? { bottom: `${coords.bottom}px` }
      : { top: `${coords.top}px` }),
    ...(dropdownPosition === 'left'
      ? { left: `${Math.max(12, Math.min(coords.left, window.innerWidth - 228))}px` }
      : { right: `${Math.max(12, Math.min(coords.right, window.innerWidth - 228))}px` }),
  };

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        id="language-selector-button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Select language"
        className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium text-zinc-300 bg-zinc-900/80 hover:bg-zinc-800/90 border border-zinc-800/80 hover:border-zinc-700 transition-all duration-200 backdrop-blur-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
      >
        {/* Globe icon */}
        <svg
          className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-400 group-hover:text-indigo-400 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
          />
        </svg>

        <span className="text-xs text-zinc-400 mr-0.5">{activeLanguageObj.flag}</span>
        <span className="text-zinc-200 font-medium tracking-wide">
          {activeLanguageObj.label}
        </span>

        {/* Chevron icon */}
        <svg
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-zinc-200' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {/* Portalled Dropdown Menu to document.body */}
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id="language-dropdown-menu"
            role="menu"
            aria-orientation="vertical"
            style={menuStyle}
            className="rounded-2xl bg-[#0f1117] border border-zinc-700/80 shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl py-2 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150"
          >
            <div className="px-3.5 py-1.5 border-b border-zinc-800/80 mb-1">
              <p className="text-[10px] font-bold tracking-wider uppercase text-zinc-400 font-mono">
                Select Language
              </p>
            </div>
            <div className="max-h-64 overflow-y-auto py-0.5 space-y-0.5 custom-scrollbar">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLang;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelect(lang.code)}
                    className={`w-full text-left px-3.5 py-2 text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/20 text-indigo-300 font-semibold'
                        : 'text-zinc-300 hover:bg-zinc-800/70 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm">{lang.flag}</span>
                      <span className="font-medium">{lang.label}</span>
                      {lang.nativeLabel && (
                        <span className="text-[11px] text-zinc-400 font-normal">
                          ({lang.nativeLabel})
                        </span>
                      )}
                    </div>

                    {isSelected && (
                      <svg
                        className="w-4 h-4 text-indigo-400 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.4"
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
