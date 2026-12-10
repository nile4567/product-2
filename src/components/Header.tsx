import { Bell, CalendarPlus, ClipboardList, Search } from 'lucide-react';

export type ActiveRoute = 'intake' | 'lookup' | 'admin-queue' | 'admin-automation';

interface HeaderProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
}

export function Header({ activeRoute, onNavigate }: HeaderProps) {
  const isAdmin =
    activeRoute === 'admin-queue' || activeRoute === 'admin-automation';

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-13 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('intake')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
          >
            Northbridge Advising
          </button>

          {/* Zone 2: Clean text navigation links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => onNavigate('intake')}
              className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeRoute === 'intake'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Student Intake
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lookup')}
              className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeRoute === 'lookup'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Check Status
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-queue')}
              className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeRoute === 'admin-queue'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Staff Queue
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-automation')}
              className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                activeRoute === 'admin-automation'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Automations
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => onNavigate('intake')}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
              >
                New Intake
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('admin-queue')}
                className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-900"
              >
                Staff Console
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Navigation (56px height; total sticky <= 108px / 12.8% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4"
      >
        <button
          type="button"
          onClick={() => onNavigate('intake')}
          className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium transition-colors ${
            activeRoute === 'intake'
              ? 'text-blue-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <CalendarPlus className="w-5 h-5" aria-hidden="true" />
          <span className="mt-0.5 whitespace-nowrap">Intake</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('lookup')}
          className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium transition-colors ${
            activeRoute === 'lookup'
              ? 'text-blue-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Search className="w-5 h-5" aria-hidden="true" />
          <span className="mt-0.5 whitespace-nowrap">Status</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin-queue')}
          className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium transition-colors ${
            activeRoute === 'admin-queue'
              ? 'text-blue-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-5 h-5" aria-hidden="true" />
          <span className="mt-0.5 whitespace-nowrap">Queue</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin-automation')}
          className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] font-medium transition-colors ${
            activeRoute === 'admin-automation'
              ? 'text-blue-700'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Bell className="w-5 h-5" aria-hidden="true" />
          <span className="mt-0.5 whitespace-nowrap">Alerts</span>
        </button>
      </nav>
    </>
  );
}
