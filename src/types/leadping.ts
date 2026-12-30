export type SyncFrequency = '60s' | '5m' | 'webhook';

export type EscalationDelay = '15m' | '30m' | 'none';

export type WatcherStatus = 'connected' | 'paused' | 'disconnected';

export type ActiveView = 'settings' | 'queue';

export type LeadStatus = 'pending' | 'overdue' | 'snoozed' | 'done';

export type DeliveryChannel = 'whatsapp' | 'sms_fallback';

export interface WorksheetColumn {
  id: string;
  label: string;
  letter: string;
  header: string;
}

export interface WorksheetTab {
  gid: string;
  name: string;
  label: string;
  rowCount: number;
  lastRowTime: string;
  columns: WorksheetColumn[];
  sampleRow: Record<string, string>;
}

export interface ColumnMapping {
  name: string;
  phone: string;
  property: string;
  budget: string;
}

export interface IntegrationSettings {
  sheetUrl: string;
  selectedTabGid: string;
  syncFrequency: SyncFrequency;
  headerRow: number;
  mapping: ColumnMapping;
  whatsappNumber: string;
  escalationDelay: EscalationDelay;
  smsFallback: boolean;
  alertTemplate: string;
  watcherStatus: WatcherStatus;
  lastVerifiedAt: string | null;
  lastSavedAt: string | null;
}

export interface AlertLogEntry {
  id: string;
  timestamp: string;
  channel: DeliveryChannel;
  recipient: string;
  message: string;
  status: 'delivered' | 'fallback_sent' | 'read';
}

export interface LeadItem {
  id: string;
  rowNumber: number;
  tabName: string;
  name: string;
  phone: string;
  property: string;
  budget: string;
  budgetNumeric: number;
  source: string;
  status: LeadStatus;
  receivedAt: string; // ISO string
  lastAlertAt: string; // ISO string
  channel: DeliveryChannel;
  nudgeCount: number;
  snoozedUntil?: string;
  completedAt?: string;
  notes?: string;
  logs: AlertLogEntry[];
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'neutral';
  title: string;
  detail?: string;
}
