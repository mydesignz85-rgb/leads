import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  PauseCircle,
  PlayCircle,
  Send,
  Unlink,
} from 'lucide-react';
import {
  SERVICE_ACCOUNT_EMAIL,
  TEMPLATE_TOKENS,
  WORKSHEET_TABS,
} from '../data/defaults';
import type {
  ColumnMapping,
  EscalationDelay,
  IntegrationSettings,
  SyncFrequency,
} from '../types/leadping';
import {
  formatClockTime,
  generateAppsScriptSnippet,
  getDuplicateMappingColumns,
  getMappedSampleValues,
  getStatusLabel,
  isValidPhoneNumber,
  parseGoogleSheetUrl,
  renderAlertTemplate,
  updateSheetUrlGid,
} from '../utils/sheetUtils';

interface SettingsViewProps {
  settings: IntegrationSettings;
  onChange: (patch: Partial<IntegrationSettings>) => void;
  onMappingChange: (field: keyof ColumnMapping, colId: string) => void;
  onTogglePause: () => void;
  onRequestDisconnect: () => void;
  onReconnect: () => void;
  onVerifyAccess: () => Promise<boolean>;
  onSendTestAlert: (renderedMessage: string) => void;
  onCopy: (text: string, label: string) => void;
  verifyState: 'idle' | 'verifying' | 'verified' | 'error';
  lastSyncAt: string;
}

export function SettingsView({
  settings,
  onChange,
  onMappingChange,
  onTogglePause,
  onRequestDisconnect,
  onReconnect,
  onVerifyAccess,
  onSendTestAlert,
  onCopy,
  verifyState,
  lastSyncAt,
}: SettingsViewProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [showWebhookSnippet, setShowWebhookSnippet] = useState(true);

  const selectedTab =
    WORKSHEET_TABS.find((t) => t.gid === settings.selectedTabGid) ?? WORKSHEET_TABS[0];

  const parsedUrl = parseGoogleSheetUrl(settings.sheetUrl);
  const phoneValid = isValidPhoneNumber(settings.whatsappNumber);
  const duplicateCols = getDuplicateMappingColumns(settings.mapping);
  const mappedSample = getMappedSampleValues(selectedTab, settings.mapping);

  const renderedPreview = renderAlertTemplate(settings.alertTemplate, {
    row: selectedTab.rowCount + 1,
    name: mappedSample.name,
    property: mappedSample.property,
    budget: mappedSample.budget,
    phone: mappedSample.phone,
    tabName: selectedTab.name,
  });

  const statusLabel = getStatusLabel(settings.watcherStatus, settings.syncFrequency);
  const badgeClasses =
    settings.watcherStatus === 'disconnected'
      ? 'bg-light-error-container text-light-on-error-container'
      : settings.watcherStatus === 'paused'
        ? 'bg-light-secondary-container text-light-on-secondary-container'
        : 'bg-light-surface-variant text-light-primary';

  const StatusIcon =
    settings.watcherStatus === 'disconnected'
      ? Unlink
      : settings.watcherStatus === 'paused'
        ? PauseCircle
        : CheckCircle2;

  const handleCopyEmail = () => {
    onCopy(SERVICE_ACCOUNT_EMAIL, 'Service account email');
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const handleCopyScript = () => {
    onCopy(generateAppsScriptSnippet(selectedTab.name), 'Apps Script webhook code');
    setCopiedScript(true);
    window.setTimeout(() => setCopiedScript(false), 1800);
  };

  const handleTabSelect = (newGid: string) => {
    const newTab = WORKSHEET_TABS.find((t) => t.gid === newGid);
    if (!newTab) return;
    const validColIds = new Set(newTab.columns.map((c) => c.id));
    const safeMapping: ColumnMapping = {
      name: validColIds.has(settings.mapping.name) ? settings.mapping.name : newTab.columns[0].id,
      phone: validColIds.has(settings.mapping.phone) ? settings.mapping.phone : newTab.columns[1].id,
      property: validColIds.has(settings.mapping.property)
        ? settings.mapping.property
        : newTab.columns[2].id,
      budget: validColIds.has(settings.mapping.budget)
        ? settings.mapping.budget
        : newTab.columns[3].id,
    };

    const previousTab = selectedTab;
    const nextTemplate = settings.alertTemplate.includes(previousTab.name)
      ? settings.alertTemplate.replaceAll(previousTab.name, newTab.name)
      : settings.alertTemplate;

    onChange({
      selectedTabGid: newGid,
      sheetUrl: updateSheetUrlGid(settings.sheetUrl, newGid),
      mapping: safeMapping,
      alertTemplate: nextTemplate,
    });
  };

  const insertTokenAtCursor = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange({ alertTemplate: `${settings.alertTemplate} ${token}` });
      return;
    }
    const start = el.selectionStart ?? settings.alertTemplate.length;
    const end = el.selectionEnd ?? settings.alertTemplate.length;
    const nextValue =
      settings.alertTemplate.slice(0, start) + token + settings.alertTemplate.slice(end);
    onChange({ alertTemplate: nextValue });

    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + token.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const mappingFields: { key: keyof ColumnMapping; label: string; id: string }[] = [
    { key: 'name', label: 'Lead Name', id: 'map-name' },
    { key: 'phone', label: 'Phone Number', id: 'map-phone' },
    { key: 'property', label: 'Inquiry / Property', id: 'map-property' },
    { key: 'budget', label: 'Budget / Value', id: 'map-budget' },
  ];

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Page Heading */}
      <section className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-2xl">
          <h1 className="font-display text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
            Google Sheet Integration
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Configure the shared spreadsheet LeadPing watches, how columns map to lead cards, and
            when WhatsApp or SMS reminders fire.
          </p>
        </div>

        <span
          id="connection-badge"
          role="status"
          className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 whitespace-nowrap ${badgeClasses}`}
        >
          <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{statusLabel}</span>
        </span>
      </section>

      {/* Section 1: Connected Spreadsheet */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              1. Connected Spreadsheet
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Paste the Google Sheet URL shared with your LeadPing service account{' '}
              <button
                type="button"
                onClick={handleCopyEmail}
                title="Copy service account email"
                className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-primary hover:underline cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span>{SERVICE_ACCOUNT_EMAIL}</span>
                {copiedEmail ? (
                  <Check className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
              .
            </p>
          </div>
          {parsedUrl.valid && (
            <a
              href={settings.sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline whitespace-nowrap shrink-0 mt-1"
            >
              <span>Open Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </header>

        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="sheet-url-input" className="font-label text-label-md text-light-on-surface">
              Google Sheet URL
            </label>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-gutter-sm">
              <input
                id="sheet-url-input"
                type="url"
                value={settings.sheetUrl}
                onChange={(e) => onChange({ sheetUrl: e.target.value })}
                aria-invalid={!parsedUrl.valid}
                aria-describedby={!parsedUrl.valid ? 'sheet-url-error' : 'sheet-url-meta'}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className={`flex-1 w-full bg-light-surface-container-low border rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:outline-none focus:ring-1 ${
                  !parsedUrl.valid
                    ? 'border-light-error focus:border-light-error focus:ring-light-error'
                    : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                }`}
              />
              <button
                id="verify-sheet-btn"
                type="button"
                onClick={onVerifyAccess}
                disabled={verifyState === 'verifying'}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low disabled:opacity-60 transition-colors duration-state-change shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
              >
                {verifyState === 'verifying' ? (
                  <>
                    <Loader2 className="w-4 h-4 text-light-primary animate-spin" aria-hidden="true" />
                    <span>Verifying…</span>
                  </>
                ) : verifyState === 'verified' ? (
                  <>
                    <Check className="w-4 h-4 text-light-primary" aria-hidden="true" />
                    <span>Access Verified</span>
                  </>
                ) : (
                  <>
                    <BadgeCheck className="w-4 h-4 text-light-primary" aria-hidden="true" />
                    <span>Verify Access</span>
                  </>
                )}
              </button>
            </div>

            {!parsedUrl.valid ? (
              <p
                id="sheet-url-error"
                className="font-body text-body-sm text-light-error flex items-center gap-1.5 mt-0.5"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{parsedUrl.error}</span>
              </p>
            ) : (
              <p
                id="sheet-url-meta"
                className="font-body text-body-sm text-light-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 tabular-nums"
              >
                <span className="font-mono text-mono-sm">
                  ID: {parsedUrl.spreadsheetId?.slice(0, 14)}…{parsedUrl.spreadsheetId?.slice(-4)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedTab.rowCount} rows detected</span>
                <span aria-hidden="true">·</span>
                <span>Last check {formatClockTime(lastSyncAt)}</span>
                {settings.lastVerifiedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-light-primary font-semibold">
                      Verified {formatClockTime(settings.lastVerifiedAt)}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="sheet-tab-select" className="font-label text-label-md text-light-on-surface">
                Worksheet Tab
              </label>
              <select
                id="sheet-tab-select"
                value={settings.selectedTabGid}
                onChange={(e) => handleTabSelect(e.target.value)}
                className="w-full bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer"
              >
                {WORKSHEET_TABS.map((tab) => (
                  <option key={tab.gid} value={tab.gid}>
                    {tab.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="poll-interval-select"
                className="font-label text-label-md text-light-on-surface"
              >
                Sync Frequency
              </label>
              <select
                id="poll-interval-select"
                value={settings.syncFrequency}
                onChange={(e) => onChange({ syncFrequency: e.target.value as SyncFrequency })}
                className="w-full bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer"
              >
                <option value="60s">Every 60 seconds (Recommended)</option>
                <option value="5m">Every 5 minutes</option>
                <option value="webhook">Instant via Apps Script Webhook</option>
              </select>
            </div>
          </div>

          {settings.syncFrequency === 'webhook' && (
            <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div>
                  <p className="font-label text-label-md text-light-on-surface">
                    Google Apps Script Webhook Trigger
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Paste this trigger into Extensions → Apps Script to push new rows immediately.
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setShowWebhookSnippet((v) => !v)}
                    className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                  >
                    {showWebhookSnippet ? 'Hide Code' : 'Show Code'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
                  >
                    {copiedScript ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Script</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              {showWebhookSnippet && (
                <pre className="bg-light-surface-container-low rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface overflow-x-auto leading-relaxed">
                  {generateAppsScriptSnippet(selectedTab.name)}
                </pre>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: Column Mapping */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              2. Column Mapping
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Match your spreadsheet columns to LeadPing reminder fields.
            </p>
          </div>
          <label className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant shrink-0">
            <span>Header Row:</span>
            <select
              aria-label="Header row number"
              value={settings.headerRow}
              onChange={(e) => onChange({ headerRow: Number(e.target.value) })}
              className="bg-light-surface-container-low border border-light-outline-variant rounded pl-2.5 pr-7 py-1 font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary cursor-pointer tabular-nums"
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {mappingFields.map(({ key, label, id }) => {
            const isDuplicate = duplicateCols.includes(settings.mapping[key]);
            return (
              <div key={key} className="flex flex-col gap-gutter-xs">
                <label htmlFor={id} className="font-label text-label-md text-light-on-surface">
                  {label}
                </label>
                <select
                  id={id}
                  value={settings.mapping[key]}
                  onChange={(e) => onMappingChange(key, e.target.value)}
                  className={`w-full bg-light-surface-container-low border rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:outline-none focus:ring-1 cursor-pointer ${
                    isDuplicate
                      ? 'border-light-secondary focus:border-light-secondary focus:ring-light-secondary'
                      : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                  }`}
                >
                  {selectedTab.columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {duplicateCols.length > 0 && (
          <p className="font-body text-body-sm text-light-on-secondary-container bg-light-secondary-container rounded px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
            <AlertTriangle className="w-4 h-4 text-light-secondary shrink-0" aria-hidden="true" />
            <span>
              Two or more lead fields are mapped to the same spreadsheet column. Assign distinct
              columns so reminder cards display complete data.
            </span>
          </p>
        )}

        {/* Live Sample Row Preview (unboxed hairline separation, no nested card clutter) */}
        <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Sample Preview · Row #{settings.headerRow + 1} from {selectedTab.name}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {selectedTab.lastRowTime}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md bg-light-surface-container-low rounded px-gutter-md py-gutter-sm">
            <div className="min-w-0">
              <div className="font-body text-body-sm text-light-on-surface-variant">Lead Name</div>
              <div className="font-body text-body-md font-semibold text-light-on-surface truncate">
                {mappedSample.name}
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-body text-body-sm text-light-on-surface-variant">Phone</div>
              <div className="font-mono text-mono-sm text-light-on-surface tabular-nums truncate">
                {mappedSample.phone}
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-body text-body-sm text-light-on-surface-variant">
                Inquiry / Property
              </div>
              <div className="font-body text-body-md text-light-on-surface truncate">
                {mappedSample.property}
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-body text-body-sm text-light-on-surface-variant">
                Budget / Value
              </div>
              <div className="font-mono text-mono-md text-light-primary tabular-nums truncate">
                {mappedSample.budget}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: WhatsApp & SMS Reminder Rules */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-col gap-gutter-xs pb-gutter-sm border-b border-light-outline-variant">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            3. WhatsApp &amp; SMS Reminder Rules
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Control where alerts are sent when a new row is detected and when overdue nudges repeat.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="whatsapp-number"
              className="font-label text-label-md text-light-on-surface"
            >
              Recipient WhatsApp Number
            </label>
            <input
              id="whatsapp-number"
              type="tel"
              value={settings.whatsappNumber}
              onChange={(e) => onChange({ whatsappNumber: e.target.value })}
              aria-invalid={!phoneValid}
              className={`w-full bg-light-surface-container-low border rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-1 ${
                !phoneValid
                  ? 'border-light-error focus:border-light-error focus:ring-light-error'
                  : 'border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
              }`}
            />
            {!phoneValid && (
              <span className="font-body text-body-sm text-light-error">
                Enter a valid phone number including country or area code.
              </span>
            )}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="escalation-delay"
              className="font-label text-label-md text-light-on-surface"
            >
              Overdue Escalation Nudge
            </label>
            <select
              id="escalation-delay"
              value={settings.escalationDelay}
              onChange={(e) => onChange({ escalationDelay: e.target.value as EscalationDelay })}
              className="w-full bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer"
            >
              <option value="15m">Re-ping after 15 minutes if not Done</option>
              <option value="30m">Re-ping after 30 minutes if not Done</option>
              <option value="none">Send once only (no repeat nudge)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between gap-gutter-md p-gutter-md bg-light-surface-container-low border border-light-outline-variant rounded cursor-pointer hover:bg-light-surface-container transition-colors duration-state-change">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Automatic SMS Fallback
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              If WhatsApp delivery fails or is unread after 2 minutes, send an SMS to the same
              number.
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.smsFallback}
            onChange={(e) => onChange({ smsFallback: e.target.checked })}
            className="w-5 h-5 rounded border-light-outline text-light-primary focus:ring-light-primary shrink-0 cursor-pointer"
          />
        </label>

        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="alert-template"
              className="font-label text-label-md text-light-on-surface"
            >
              Alert Message Template
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-body text-body-sm text-light-on-surface-variant mr-1">
                Insert:
              </span>
              {TEMPLATE_TOKENS.map(({ token, label }) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => insertTokenAtCursor(token)}
                  title={`Insert ${label}`}
                  className="px-2 py-0.5 rounded bg-light-surface-container-low hover:bg-light-surface-variant text-light-primary font-mono text-mono-sm transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  {token}
                </button>
              ))}
            </div>
          </div>

          <textarea
            ref={textareaRef}
            id="alert-template"
            rows={2}
            value={settings.alertTemplate}
            onChange={(e) => onChange({ alertTemplate: e.target.value })}
            className="w-full bg-light-surface-container-low border border-light-outline-variant rounded px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary leading-relaxed"
          />
        </div>

        {/* Live Rendered Message Preview + Test Alert trigger */}
        <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
            <span className="font-label text-label-md text-light-on-surface-variant">
              Rendered Preview · WhatsApp
              {settings.smsFallback ? ' / SMS fallback enabled' : ''}
            </span>
            <p className="bg-light-surface-container-low rounded px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface leading-relaxed">
              {renderedPreview || 'Type a message template above to preview your alert.'}
            </p>
          </div>
          <button
            type="button"
            disabled={!phoneValid || !settings.alertTemplate.trim()}
            onClick={() => onSendTestAlert(renderedPreview)}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <Send className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
            <span>Send Test Alert</span>
          </button>
        </div>
      </section>

      {/* Section 4: Danger Zone (Isolated at bottom) */}
      <section className="bg-light-surface-container-lowest border border-light-error/40 rounded p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs max-w-xl">
          <h2 className="font-headline text-title-lg text-light-error">
            Pause or Disconnect Sheet
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {settings.watcherStatus === 'disconnected'
              ? 'This spreadsheet is currently disconnected. New rows will not be imported until you reconnect.'
              : settings.watcherStatus === 'paused'
                ? 'Polling is paused. Existing queue history is preserved and no new reminders will fire until resumed.'
                : 'Stop watching this Google Sheet for new leads. Existing queue history will be preserved.'}
          </p>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {settings.watcherStatus === 'disconnected' ? (
            <button
              type="button"
              onClick={onReconnect}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary border border-light-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <PlayCircle className="w-4 h-4" aria-hidden="true" />
              <span>Reconnect Sheet</span>
            </button>
          ) : (
            <>
              <button
                id="pause-watcher-btn"
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {settings.watcherStatus === 'paused' ? (
                  <>
                    <PlayCircle className="w-4 h-4 text-light-primary" aria-hidden="true" />
                    <span>Resume Watcher</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Pause Watcher</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onRequestDisconnect}
                className="px-gutter-md py-gutter-sm rounded bg-light-error text-light-on-error border border-light-error font-label text-label-md hover:opacity-90 transition-opacity duration-state-change whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error focus-visible:ring-offset-2"
              >
                Disconnect Sheet
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
