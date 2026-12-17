import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ currentLanguage, onLanguageChange }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const userMenuRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();

  const isLandingPage = location.pathname === '/';
  const isSubscriptionsPage = location.pathname === '/subscriptions';
  const isComparePage = location.pathname === '/compare';

  const userTier = (user?.subscription?.tier || 'free').toLowerCase();
  const isPaidUser = isAuthenticated && (userTier === 'pro' || userTier === 'premium');

  // Close user dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    }
    if (userDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userDropdownOpen]);

  const navLinks = [
    { label: 'Home', href: '/' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Features', href: '/#features' },
    { label: 'About', href: '/#about' },
  ];

  const handleNavClick = (e, href) => {
    setMobileMenuOpen(false);
    if (href.startsWith('/#')) {
      const targetId = href.replace('/#', '');
      if (location.pathname === '/') {
        e.preventDefault();
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  };

  const handleAuthClick = () => {
    setMobileMenuOpen(false);
    openAuthModal('login');
  };

  const handleLogoutClick = () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-[#08090c]/85 backdrop-blur-xl transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
        
        {/* Left: Brand Logo & Name */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/"
            className="group flex items-center gap-2.5 sm:gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50 rounded-xl"
            aria-label="LegalLens AI Home"
            onClick={() => setMobileMenuOpen(false)}
          >
            {/* Custom LegalLens Brand Icon */}
            <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-zinc-700/60 shadow-inner group-hover:border-indigo-500/50 transition-colors duration-300">
              <div className="absolute inset-0 rounded-xl bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
              <svg
                className="w-5 h-5 sm:w-5.5 sm:h-5.5 text-indigo-400 group-hover:text-indigo-300 transition-colors"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 3L4 6.5V11.5C4 16.5 7.4 20.9 12 22C16.6 20.9 20 16.5 20 11.5V6.5L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="opacity-70"
                />
                <circle cx="12" cy="12" r="3.5" stroke="#38bdf8" strokeWidth="1.8" />
                <path d="M14.5 14.5L17 17" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>

            {/* Wordmark: LegalLens AI */}
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-lg sm:text-xl font-bold tracking-tight text-white group-hover:text-zinc-100 transition-colors">
                  Legal<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400">Lens</span>
                  <span className="ml-1.5 text-xs sm:text-sm font-semibold tracking-wider text-indigo-300 font-mono">
                    AI
                  </span>
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* Center: Desktop Navigation Links */}
        <nav
          className="hidden md:flex items-center gap-1 lg:gap-2 px-3 py-1.5 rounded-full bg-zinc-900/40 border border-white/[0.05] shadow-inner"
          aria-label="Main Navigation"
        >
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/60 transition-all duration-200"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: Desktop Actions (Compare, Subscriptions & Auth) */}
        <div className="hidden md:flex items-center gap-3 lg:gap-4 shrink-0">
          <Link
            to="/compare"
            className={`px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-200 flex items-center gap-1.5 ${
              isComparePage
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
            }`}
          >
            <span>Compare</span>
            {!isPaidUser && (
              <span className="text-[10px] text-amber-400 font-mono">🔒</span>
            )}
          </Link>

          <Link
            to="/subscriptions"
            className={`px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium transition-all duration-200 ${
              isSubscriptionsPage
                ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
                : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
            }`}
          >
            Subscriptions
          </Link>

          {/* User Account / Login CTA */}
          {isAuthenticated && user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-xs lg:text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 shadow-sm transition-colors cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 flex items-center justify-center text-xs font-bold text-white uppercase">
                  {user.name ? user.name.charAt(0) : 'U'}
                </div>
                <span className="max-w-[120px] truncate font-medium">{user.name || user.email}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {user.subscription?.tierName || 'Free'}
                </span>
                <svg
                  className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                    userDropdownOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* User Dropdown Menu */}
              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#111318]/95 border border-zinc-800/90 shadow-2xl backdrop-blur-xl z-50 py-2 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-zinc-800/60">
                    <p className="text-xs font-bold text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>Plan: <strong className="text-indigo-300">{user.subscription?.tierName || 'Free'} (INR)</strong></span>
                      <span>{user.subscription?.analysesUsed || 0} used</span>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/compare"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800/60 flex items-center justify-between transition-colors"
                    >
                      <span>Compare Contracts</span>
                      {!isPaidUser && <span className="text-[10px] text-amber-400">🔒 Pro</span>}
                    </Link>
                    <Link
                      to="/subscriptions"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800/60 flex items-center justify-between transition-colors"
                    >
                      <span>Upgrade / Manage Plan</span>
                      <span className="text-indigo-400 font-mono text-[10px]">₹ INR</span>
                    </Link>
                    <Link
                      to="/upload"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800/60 flex items-center justify-between transition-colors"
                    >
                      <span>Upload New Document</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-zinc-800/60">
                    <button
                      type="button"
                      onClick={handleLogoutClick}
                      className="w-full text-left px-4 py-2 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAuthClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-md shadow-indigo-600/20 hover:shadow-indigo-600/35 transition-all duration-200 active:scale-95 cursor-pointer border border-indigo-400/30"
            >
              <svg className="w-4 h-4 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Login / Register</span>
            </button>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-xl text-zinc-400 hover:text-white bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-800/80 bg-[#0c0e12]/95 backdrop-blur-2xl px-4 pt-3 pb-6 space-y-3 animate-in fade-in slide-in-from-top-3 duration-200">
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="px-3.5 py-2.5 rounded-lg text-sm font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/60 transition-colors"
              >
                {link.label}
              </a>
            ))}

            <Link
              to="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between ${
                isComparePage
                  ? 'bg-indigo-600/20 text-indigo-300 font-semibold'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
              }`}
            >
              <span>Compare Contracts</span>
              {!isPaidUser && <span className="text-[10px] text-amber-400">🔒 Pro</span>}
            </Link>

            <Link
              to="/subscriptions"
              onClick={() => setMobileMenuOpen(false)}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isSubscriptionsPage
                  ? 'bg-indigo-600/20 text-indigo-300 font-semibold'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
              }`}
            >
              Subscriptions
            </Link>
          </nav>

          <div className="pt-3 border-t border-zinc-800/60 flex flex-col gap-2.5">
            {isAuthenticated && user ? (
              <div className="space-y-2">
                <div className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">{user.name}</p>
                    <p className="text-[11px] text-zinc-400">{user.email}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {user.subscription?.tierName || 'Free'} (INR)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-red-400 bg-red-950/20 border border-red-500/30 hover:bg-red-950/40 transition-colors cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAuthClick}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 shadow-lg shadow-indigo-600/25 transition-all active:scale-98 cursor-pointer"
              >
                <svg className="w-4 h-4 text-indigo-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Login / Register</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

