import type {
  IntegrationSettings,
  SyncFrequency,
  WatcherStatus,
  WorksheetTab,
} from '../types/leadping';

export interface ParsedSheetUrl {
  valid: boolean;
  spreadsheetId: string | null;
  gid: string | null;
  error?: string;
}

export function parseGoogleSheetUrl(rawUrl: string): ParsedSheetUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      spreadsheetId: null,
      gid: null,
      error: 'Enter a Google Sheets URL to watch.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      spreadsheetId: null,
      gid: null,
      error: 'URL must start with https://docs.google.com/spreadsheets/d/…',
    };
  }

  if (parsed.hostname !== 'docs.google.com' || !parsed.pathname.includes('/spreadsheets/d/')) {
    return {
      valid: false,
      spreadsheetId: null,
      gid: null,
      error: 'Link must point to a Google Sheets document (docs.google.com/spreadsheets/d/…).',
    };
  }

  const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!match || match[1].length < 10) {
    return {
      valid: false,
      spreadsheetId: null,
      gid: null,
      error: 'Could not extract a valid spreadsheet ID from this URL.',
    };
  }

  const queryGid = parsed.searchParams.get('gid');
  const hashGidMatch = parsed.hash.match(/gid=(\d+)/);
  const gid = queryGid ?? hashGidMatch?.[1] ?? '0';

  return {
    valid: true,
    spreadsheetId: match[1],
    gid,
  };
}

export function updateSheetUrlGid(rawUrl: string, newGid: string): string {
  try {
    const url = new URL(rawUrl.trim());
    if (url.hostname === 'docs.google.com' && url.pathname.includes('/spreadsheets/d/')) {
      url.searchParams.set('gid', newGid);
      url.hash = `gid=${newGid}`;
      return url.toString();
    }
  } catch {
    // Keep original string if user is mid-edit
  }
  return rawUrl;
}

export function renderAlertTemplate(
  template: string,
  values: {
    row: number | string;
    name: string;
    property: string;
    budget: string;
    phone: string;
    tabName?: string;
  }
): string {
  return template
    .replaceAll('{{row}}', String(values.row))
    .replaceAll('{{name}}', values.name)
    .replaceAll('{{property}}', values.property)
    .replaceAll('{{budget}}', values.budget)
    .replaceAll('{{phone}}', values.phone)
    .replaceAll('{{tab}}', values.tabName ?? '');
}

export function getMappedSampleValues(
  tab: WorksheetTab,
  mapping: IntegrationSettings['mapping']
) {
  return {
    name: tab.sampleRow[mapping.name] ?? '—',
    phone: tab.sampleRow[mapping.phone] ?? '—',
    property: tab.sampleRow[mapping.property] ?? '—',
    budget: tab.sampleRow[mapping.budget] ?? '—',
  };
}

export function getDuplicateMappingColumns(
  mapping: IntegrationSettings['mapping']
): string[] {
  const counts = new Map<string, number>();
  Object.values(mapping).forEach((colId) => {
    counts.set(colId, (counts.get(colId) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([colId]) => colId);
}

export function getStatusLabel(status: WatcherStatus, freq: SyncFrequency): string {
  if (status === 'disconnected') return 'Disconnected';
  if (status === 'paused') return 'Watcher Paused';
  if (freq === 'webhook') return 'Connected · Webhook Active';
  if (freq === '5m') return 'Connected · Polling 5m';
  return 'Connected · Polling 60s';
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatClockTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function generateAppsScriptSnippet(tabName: string): string {
  return `function onSheetEdit(e) {
  const sheet = e.source.getActiveSheet();
  if (sheet.getName() !== "${tabName}") return;
  const row = e.range.getRow();
  if (row <= 1) return;
  UrlFetchApp.fetch("https://hooks.leadping.app/v1/sheet-row", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      sheetId: e.source.getId(),
      tab: sheet.getName(),
      rowNumber: row,
      values: sheet.getRange(row, 1, 1, 6).getValues()[0]
    })
  });
}`;
}

export function safeTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}
