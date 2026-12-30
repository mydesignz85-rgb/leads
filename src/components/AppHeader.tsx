import { ArrowLeft, BellRing, Check, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { ActiveView } from '../types/leadping';

interface AppHeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onSaveSettings: () => void;
  saveFeedback: boolean;
  isDirty: boolean;
  onSyncNow: () => void;
  isSyncing: boolean;
  pendingCount: number;
  watcherDisconnected: boolean;
}

export function AppHeader({
  activeView,
  onNavigate,
  onSaveSettings,
  saveFeedback,
  isDirty,
  onSyncNow,
  isSyncing,
  pendingCount,
  watcherDisconnected,
}: AppHeaderProps) {
  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-20">
      <div className="max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
        {/* Brand Lockup (matches Stitch LeadPing shell parity) */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="flex items-center gap-gutter-md text-left shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 rounded"
        >
          <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <BellRing className="w-[18px] h-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="flex items-baseline gap-gutter-sm whitespace-nowrap">
            <span className="font-headline text-title-lg text-light-on-surface">LeadPing</span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant hidden sm:inline">
              Sheet Watcher
            </span>
          </span>
        </button>

        {/* Primary Navigation Actions */}
        <nav aria-label="Primary" className="flex items-center gap-gutter-sm shrink-0">
          {activeView === 'settings' ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Back to Queue</span>
                {pendingCount > 0 && (
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums ml-0.5">
                    ({pendingCount})
                  </span>
                )}
              </button>

              <button
                id="save-settings-btn"
                type="button"
                onClick={onSaveSettings}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                {saveFeedback ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Settings Saved</span>
                  </>
                ) : (
                  <span>{isDirty ? 'Save Settings*' : 'Save Settings'}</span>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Sheet Settings</span>
                <span className="sm:hidden">Settings</span>
              </button>

              <button
                type="button"
                onClick={onSyncNow}
                disabled={isSyncing || watcherDisconnected}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-lg border border-light-primary hover:bg-light-primary-container disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncing ? 'Checking…' : 'Sync Sheet'}</span>
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
