import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { ConfirmModal } from './components/ConfirmModal';
import { QueueView } from './components/QueueView';
import { SettingsView } from './components/SettingsView';
import { ToastStack } from './components/ToastStack';
import {
  DEFAULT_SETTINGS,
  INITIAL_LEADS,
  SIMULATED_NEW_LEADS,
  STORAGE_KEYS,
  WORKSHEET_TABS,
} from './data/defaults';
import type {
  ActiveView,
  ColumnMapping,
  IntegrationSettings,
  LeadItem,
  ToastMessage,
} from './types/leadping';
import {
  formatClockTime,
  isValidPhoneNumber,
  parseGoogleSheetUrl,
  renderAlertTemplate,
} from './utils/sheetUtils';

function loadSettings(): IntegrationSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<IntegrationSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      mapping: {
        ...DEFAULT_SETTINGS.mapping,
        ...(parsed.mapping ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadLeads(): LeadItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.leads);
    if (!raw) return INITIAL_LEADS;
    const parsed = JSON.parse(raw) as LeadItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_LEADS;
  } catch {
    return INITIAL_LEADS;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('settings');
  const [savedSettings, setSavedSettings] = useState<IntegrationSettings>(() => loadSettings());
  const [draftSettings, setDraftSettings] = useState<IntegrationSettings>(() => loadSettings());
  const [leads, setLeads] = useState<LeadItem[]>(() => loadLeads());
  const [verifyState, setVerifyState] = useState<'idle' | 'verifying' | 'verified' | 'error'>(
    'idle'
  );
  const [saveFeedback, setSaveFeedback] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string>(() => new Date().toISOString());
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const simIndexRef = useRef(0);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, detail?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, tone, title, detail }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist leads whenever they change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(leads));
    } catch {
      // Ignore storage quota issues
    }
  }, [leads]);

  // Sync browser document title with active view
  useEffect(() => {
    document.title =
      activeView === 'settings'
        ? 'Google Sheet Integration Settings — LeadPing'
        : 'Lead Reminder Queue — LeadPing';
  }, [activeView]);

  const isDirty = useMemo(() => {
    return JSON.stringify(draftSettings) !== JSON.stringify(savedSettings);
  }, [draftSettings, savedSettings]);

  const pendingCount = useMemo(() => {
    return leads.filter((l) => l.status === 'pending' || l.status === 'overdue').length;
  }, [leads]);

  const persistSettings = useCallback((next: IntegrationSettings) => {
    setSavedSettings(next);
    setDraftSettings(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const handleSettingsChange = useCallback((patch: Partial<IntegrationSettings>) => {
    setDraftSettings((prev) => ({ ...prev, ...patch }));
    if (patch.sheetUrl !== undefined) {
      setVerifyState('idle');
    }
  }, []);

  const handleMappingChange = useCallback((field: keyof ColumnMapping, colId: string) => {
    setDraftSettings((prev) => ({
      ...prev,
      mapping: {
        ...prev.mapping,
        [field]: colId,
      },
    }));
  }, []);

  const handleSaveSettings = useCallback(() => {
    const parsedUrl = parseGoogleSheetUrl(draftSettings.sheetUrl);
    if (!parsedUrl.valid) {
      pushToast('error', 'Cannot save settings', parsedUrl.error);
      return;
    }
    if (!isValidPhoneNumber(draftSettings.whatsappNumber)) {
      pushToast('error', 'Invalid WhatsApp number', 'Enter a valid phone number before saving.');
      return;
    }

    const updated: IntegrationSettings = {
      ...draftSettings,
      lastSavedAt: new Date().toISOString(),
    };
    persistSettings(updated);
    setSaveFeedback(true);
    pushToast('success', 'Settings saved', 'Integration rules updated for LeadPing watcher.');
    window.setTimeout(() => setSaveFeedback(false), 1800);
  }, [draftSettings, persistSettings, pushToast]);

  const handleVerifyAccess = useCallback(async () => {
    const parsed = parseGoogleSheetUrl(draftSettings.sheetUrl);
    if (!parsed.valid) {
      setVerifyState('error');
      pushToast('error', 'Invalid Google Sheet URL', parsed.error);
      return false;
    }

    setVerifyState('verifying');
    await new Promise((resolve) => window.setTimeout(resolve, 650));

    const nowIso = new Date().toISOString();
    const updated: IntegrationSettings = {
      ...draftSettings,
      lastVerifiedAt: nowIso,
    };
    setDraftSettings(updated);
    setSavedSettings((prev) => ({ ...prev, lastVerifiedAt: nowIso }));
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.settings,
        JSON.stringify({ ...savedSettings, lastVerifiedAt: nowIso })
      );
    } catch {
      // Ignore storage errors
    }

    setLastSyncAt(nowIso);
    setVerifyState('verified');
    pushToast(
      'success',
      'Access verified',
      `Read access confirmed for ${WORKSHEET_TABS.length} worksheet tabs.`
    );
    window.setTimeout(() => {
      setVerifyState((curr) => (curr === 'verified' ? 'idle' : curr));
    }, 2600);
    return true;
  }, [draftSettings, savedSettings, pushToast]);

  const handleTogglePause = useCallback(() => {
    const nextStatus = draftSettings.watcherStatus === 'paused' ? 'connected' : 'paused';
    const next: IntegrationSettings = {
      ...draftSettings,
      watcherStatus: nextStatus,
      lastSavedAt: new Date().toISOString(),
    };
    persistSettings(next);
    if (nextStatus === 'paused') {
      pushToast('warning', 'Watcher paused', 'New spreadsheet rows will not trigger reminders.');
    } else {
      setLastSyncAt(new Date().toISOString());
      pushToast('success', 'Watcher resumed', 'LeadPing is actively watching your Google Sheet.');
    }
  }, [draftSettings, persistSettings, pushToast]);

  const handleConfirmDisconnect = useCallback(() => {
    const next: IntegrationSettings = {
      ...draftSettings,
      watcherStatus: 'disconnected',
      lastSavedAt: new Date().toISOString(),
    };
    persistSettings(next);
    setDisconnectModalOpen(false);
    pushToast('warning', 'Sheet disconnected', 'Existing lead queue history has been preserved.');
  }, [draftSettings, persistSettings, pushToast]);

  const handleReconnect = useCallback(() => {
    const next: IntegrationSettings = {
      ...draftSettings,
      watcherStatus: 'connected',
      lastVerifiedAt: new Date().toISOString(),
      lastSavedAt: new Date().toISOString(),
    };
    persistSettings(next);
    setLastSyncAt(new Date().toISOString());
    pushToast('success', 'Sheet reconnected', 'LeadPing resumed watching your spreadsheet.');
  }, [draftSettings, persistSettings, pushToast]);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        pushToast('success', `${label} copied`);
      } catch {
        pushToast('neutral', `Ready to copy ${label}`, text.slice(0, 64));
      }
    },
    [pushToast]
  );

  const handleSendTestAlert = useCallback(
    (renderedMessage: string) => {
      pushToast(
        'success',
        `Test alert queued for ${draftSettings.whatsappNumber}`,
        renderedMessage.length > 92 ? `${renderedMessage.slice(0, 92)}…` : renderedMessage
      );
    },
    [draftSettings.whatsappNumber, pushToast]
  );

  const handleSimulateRow = useCallback(() => {
    const selectedTab =
      WORKSHEET_TABS.find((t) => t.gid === draftSettings.selectedTabGid) ?? WORKSHEET_TABS[0];
    const sample = SIMULATED_NEW_LEADS[simIndexRef.current % SIMULATED_NEW_LEADS.length];
    simIndexRef.current += 1;

    const maxRow = leads.reduce((max, l) => Math.max(max, l.rowNumber), selectedTab.rowCount);
    const rowNumber = maxRow + 1;
    const nowIso = new Date().toISOString();
    const message = renderAlertTemplate(draftSettings.alertTemplate, {
      row: rowNumber,
      name: sample.name,
      property: sample.property,
      budget: sample.budget,
      phone: sample.phone,
      tabName: selectedTab.name,
    });

    const newLead: LeadItem = {
      id: `lead-${Date.now()}`,
      rowNumber,
      tabName: selectedTab.name,
      name: sample.name,
      phone: sample.phone,
      property: sample.property,
      budget: sample.budget,
      budgetNumeric: sample.budgetNumeric,
      source: sample.source,
      status: 'pending',
      receivedAt: nowIso,
      lastAlertAt: nowIso,
      channel: 'whatsapp',
      nudgeCount: 1,
      notes: sample.notes,
      logs: [
        {
          id: `log-${Date.now()}`,
          timestamp: nowIso,
          channel: 'whatsapp',
          recipient: draftSettings.whatsappNumber,
          message,
          status: 'delivered',
        },
      ],
    };

    setLeads((prev) => [newLead, ...prev]);
    setLastSyncAt(nowIso);
    pushToast(
      'success',
      `New row imported (#${rowNumber})`,
      `${sample.name} added to queue and alert sent.`
    );
  }, [draftSettings, leads, pushToast]);

  const handleSyncNow = useCallback(async () => {
    if (draftSettings.watcherStatus === 'disconnected') return;
    setIsSyncing(true);
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    setIsSyncing(false);
    setLastSyncAt(new Date().toISOString());
    pushToast(
      'neutral',
      'Sheet check complete',
      draftSettings.watcherStatus === 'paused'
        ? 'Watcher is paused. Resume in Sheet Settings to auto-import rows.'
        : 'All worksheet rows are up to date.'
    );
  }, [draftSettings.watcherStatus, pushToast]);

  const handleMarkDone = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === id ? { ...lead, status: 'done', completedAt: nowIso } : lead
        )
      );
      const target = leads.find((l) => l.id === id);
      pushToast('success', 'Marked as Done', target ? `${target.name} completed.` : undefined);
    },
    [leads, pushToast]
  );

  const handleReopen = useCallback(
    (id: string) => {
      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === id ? { ...lead, status: 'pending', completedAt: undefined } : lead
        )
      );
      pushToast('neutral', 'Lead re-opened', 'Moved back to Needs Call queue.');
    },
    [pushToast]
  );

  const handleSnooze = useCallback(
    (id: string) => {
      const snoozedUntil = new Date(Date.now() + 15 * 60_000).toISOString();
      setLeads((prev) =>
        prev.map((lead) => (lead.id === id ? { ...lead, status: 'snoozed', snoozedUntil } : lead))
      );
      pushToast('warning', 'Reminder snoozed for 15 minutes');
    },
    [pushToast]
  );

  const handleSendNudge = useCallback(
    (id: string) => {
      const nowIso = new Date().toISOString();
      const target = leads.find((l) => l.id === id);
      if (!target) return;

      const useSmsFallback = draftSettings.smsFallback && target.channel === 'whatsapp' && target.nudgeCount >= 1;
      const nextChannel = useSmsFallback ? 'sms_fallback' : 'whatsapp';
      const message = renderAlertTemplate(draftSettings.alertTemplate, {
        row: target.rowNumber,
        name: target.name,
        property: target.property,
        budget: target.budget,
        phone: target.phone,
        tabName: target.tabName,
      });

      setLeads((prev) =>
        prev.map((lead) =>
          lead.id === id
            ? {
                ...lead,
                lastAlertAt: nowIso,
                channel: nextChannel,
                nudgeCount: lead.nudgeCount + 1,
                logs: [
                  ...lead.logs,
                  {
                    id: `log-${Date.now()}`,
                    timestamp: nowIso,
                    channel: nextChannel,
                    recipient: draftSettings.whatsappNumber,
                    message,
                    status: useSmsFallback ? 'fallback_sent' : 'delivered',
                  },
                ],
              }
            : lead
        )
      );

      pushToast(
        'success',
        useSmsFallback ? 'SMS fallback nudge sent' : 'WhatsApp nudge sent',
        `${target.name} · to ${draftSettings.whatsappNumber}`
      );
    },
    [draftSettings, leads, pushToast]
  );

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <AppHeader
        activeView={activeView}
        onNavigate={setActiveView}
        onSaveSettings={handleSaveSettings}
        saveFeedback={saveFeedback}
        isDirty={isDirty}
        onSyncNow={handleSyncNow}
        isSyncing={isSyncing}
        pendingCount={pendingCount}
        watcherDisconnected={draftSettings.watcherStatus === 'disconnected'}
      />

      {activeView === 'settings' ? (
        <SettingsView
          settings={draftSettings}
          onChange={handleSettingsChange}
          onMappingChange={handleMappingChange}
          onTogglePause={handleTogglePause}
          onRequestDisconnect={() => setDisconnectModalOpen(true)}
          onReconnect={handleReconnect}
          onVerifyAccess={handleVerifyAccess}
          onSendTestAlert={handleSendTestAlert}
          onCopy={handleCopy}
          verifyState={verifyState}
          lastSyncAt={lastSyncAt}
        />
      ) : (
        <QueueView
          leads={leads}
          settings={draftSettings}
          lastSyncAt={lastSyncAt}
          onMarkDone={handleMarkDone}
          onReopen={handleReopen}
          onSnooze={handleSnooze}
          onSendNudge={handleSendNudge}
          onSimulateRow={handleSimulateRow}
          onGoToSettings={() => setActiveView('settings')}
          onCopy={handleCopy}
        />
      )}

      <footer className="border-t border-light-outline-variant/70 mt-auto">
        <div className="max-w-4xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-body text-body-sm text-light-on-surface-variant">
          <span>LeadPing · Sheet Watcher</span>
          <span className="tabular-nums">
            {savedSettings.lastSavedAt
              ? `Saved locally at ${formatClockTime(savedSettings.lastSavedAt)}`
              : 'Local preview storage active'}
          </span>
        </div>
      </footer>

      <ConfirmModal
        open={disconnectModalOpen}
        title="Disconnect Google Sheet?"
        description="LeadPing will stop watching this spreadsheet for new leads and stop dispatching WhatsApp or SMS alerts. Your existing queue history will be preserved, and you can reconnect anytime."
        confirmLabel="Disconnect Sheet"
        destructive
        onConfirm={handleConfirmDisconnect}
        onCancel={() => setDisconnectModalOpen(false)}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
