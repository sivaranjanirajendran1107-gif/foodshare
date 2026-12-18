import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppPage } from '../types/foodshare';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
  unreadCount: number;
}

export function Navbar({
  currentPage,
  onNavigate,
  onOpenAuth,
  unreadCount,
}: NavbarProps) {
  const { firebaseUser, profile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { id: AppPage; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'listings', label: 'Listings' },
    { id: 'donate', label: 'Donate' },
    { id: 'request', label: 'Request' },
    { id: 'about', label: 'About' },
  ];

  function handleNav(page: AppPage) {
    onNavigate(page);
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-sm border-b border-[#E5DEC9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#1E5B3A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5B3A] rounded"
        >
          FoodShare
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A554E]"
        >
          {navLinks.map((item) => {
            const active =
              currentPage === item.id ||
              (item.id === 'about' && currentPage === 'contact');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5B3A] ${
                  active
                    ? 'text-[#1E5B3A] border-[#E06D2B]'
                    : 'border-transparent hover:text-[#1C2520] hover:border-[#D5CCB4]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5B3A] ${
                currentPage === 'dashboard'
                  ? 'bg-[#17482E] text-white'
                  : 'bg-[#1E5B3A] text-white hover:bg-[#17482E]'
              }`}
            >
              {profile?.displayName ? `${profile.displayName.split(' ')[0]} · Dashboard` : 'Dashboard'}
              {unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 rounded-lg bg-[#E06D2B] text-white text-sm font-medium hover:bg-[#C85A1B] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E06D2B]"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 rounded-lg text-[#1C2520] hover:bg-[#F3EFE6] cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5DEC9] bg-[#FDFBF7] px-4 py-4 space-y-1">
          {navLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentPage === item.id
                  ? 'bg-[#EDF3EE] text-[#1E5B3A]'
                  : 'text-[#1C2520] hover:bg-[#F3EFE6]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('contact')}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              currentPage === 'contact'
                ? 'bg-[#EDF3EE] text-[#1E5B3A]'
                : 'text-[#1C2520] hover:bg-[#F3EFE6]'
            }`}
          >
            Contact Us
          </button>
        </div>
      )}
    </header>
  );
}
