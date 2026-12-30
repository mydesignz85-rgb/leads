import type { IntegrationSettings, LeadItem, WorksheetTab } from '../types/leadping';

export const SERVICE_ACCOUNT_EMAIL = 'watcher@leadping.app';

export const STORAGE_KEYS = {
  settings: 'leadping_integration_settings_v1',
  leads: 'leadping_reminder_queue_v1',
} as const;

export const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1AYlMxnrqbTdu0DfSevDipjYvlZMuA72gak5rDRS461w/edit?gid=0#gid=0';

export const WORKSHEET_TABS: WorksheetTab[] = [
  {
    gid: '0',
    name: 'Sales Leads Q1',
    label: 'Sales Leads Q1 (gid=0)',
    rowCount: 148,
    lastRowTime: '3 min ago',
    columns: [
      { id: 'col_a', letter: 'A', header: 'Buyer Name', label: 'Col A — Buyer Name' },
      { id: 'col_b', letter: 'B', header: 'Phone', label: 'Col B — Phone' },
      { id: 'col_c', letter: 'C', header: 'Property', label: 'Col C — Property' },
      { id: 'col_d', letter: 'D', header: 'Budget', label: 'Col D — Budget' },
      { id: 'col_e', letter: 'E', header: 'Source', label: 'Col E — Source' },
      { id: 'col_f', letter: 'F', header: 'Notes', label: 'Col F — Notes' },
    ],
    sampleRow: {
      col_a: 'Priya Nair',
      col_b: '+1 (415) 555-0148',
      col_c: '412 Laurel Heights Blvd #4B',
      col_d: '$1,280,000',
      col_e: 'Open House QR',
      col_f: 'Pre-approved, prefers weekend tour',
    },
  },
  {
    gid: '1042',
    name: 'Archived Leads',
    label: 'Archived Leads (gid=1042)',
    rowCount: 612,
    lastRowTime: '2 days ago',
    columns: [
      { id: 'col_a', letter: 'A', header: 'Buyer Name', label: 'Col A — Buyer Name' },
      { id: 'col_b', letter: 'B', header: 'Phone', label: 'Col B — Phone' },
      { id: 'col_c', letter: 'C', header: 'Property', label: 'Col C — Property' },
      { id: 'col_d', letter: 'D', header: 'Budget', label: 'Col D — Budget' },
      { id: 'col_e', letter: 'E', header: 'Closed Reason', label: 'Col E — Closed Reason' },
    ],
    sampleRow: {
      col_a: 'Thomas Lindholm',
      col_b: '+1 (650) 555-0182',
      col_c: '988 Potrero Hill Row',
      col_d: '$1,540,000',
      col_e: 'Purchased elsewhere',
    },
  },
  {
    gid: '2291',
    name: 'Broker Referrals',
    label: 'Broker Referrals (gid=2291)',
    rowCount: 43,
    lastRowTime: '41 min ago',
    columns: [
      { id: 'col_a', letter: 'A', header: 'Client Name', label: 'Col A — Client Name' },
      { id: 'col_b', letter: 'B', header: 'Direct Phone', label: 'Col B — Direct Phone' },
      { id: 'col_c', letter: 'C', header: 'Listing Address', label: 'Col C — Listing Address' },
      { id: 'col_d', letter: 'D', header: 'Price Range', label: 'Col D — Price Range' },
      { id: 'col_e', letter: 'E', header: 'Referring Broker', label: 'Col E — Referring Broker' },
    ],
    sampleRow: {
      col_a: 'Elena Rostova',
      col_b: '+1 (408) 555-0133',
      col_c: '240 Noe Valley Terrace',
      col_d: '$2,150,000',
      col_e: 'K. Mercer · Compass',
    },
  },
];

export const DEFAULT_SETTINGS: IntegrationSettings = {
  sheetUrl: DEFAULT_SHEET_URL,
  selectedTabGid: '0',
  syncFrequency: '60s',
  headerRow: 1,
  mapping: {
    name: 'col_a',
    phone: 'col_b',
    property: 'col_c',
    budget: 'col_d',
  },
  whatsappNumber: '+1 (415) 555-0194',
  escalationDelay: '15m',
  smsFallback: true,
  alertTemplate:
    'New lead in Sales Leads Q1 (Row #{{row}}): {{name}} · {{property}} ({{budget}}) · {{phone}}. Reply DONE once contacted.',
  watcherStatus: 'connected',
  lastVerifiedAt: '2026-12-30T08:12:00.000Z',
  lastSavedAt: '2026-12-30T08:12:00.000Z',
};

const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

export const INITIAL_LEADS: LeadItem[] = [
  {
    id: 'lead-148',
    rowNumber: 148,
    tabName: 'Sales Leads Q1',
    name: 'Priya Nair',
    phone: '+1 (415) 555-0148',
    property: '412 Laurel Heights Blvd #4B',
    budget: '$1,280,000',
    budgetNumeric: 1280000,
    source: 'Open House QR',
    status: 'pending',
    receivedAt: minsAgo(4),
    lastAlertAt: minsAgo(4),
    channel: 'whatsapp',
    nudgeCount: 1,
    notes: 'Pre-approved buyer, requested Friday afternoon showing.',
    logs: [
      {
        id: 'log-148-1',
        timestamp: minsAgo(4),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Sales Leads Q1 (Row #148): Priya Nair · 412 Laurel Heights Blvd #4B ($1,280,000) · +1 (415) 555-0148. Reply DONE once contacted.',
        status: 'delivered',
      },
    ],
  },
  {
    id: 'lead-147',
    rowNumber: 147,
    tabName: 'Sales Leads Q1',
    name: 'David Morales',
    phone: '+1 (650) 555-0172',
    property: '1850 Chestnut St Garden Unit',
    budget: '$945,000',
    budgetNumeric: 945000,
    source: 'Website Form',
    status: 'overdue',
    receivedAt: minsAgo(26),
    lastAlertAt: minsAgo(11),
    channel: 'sms_fallback',
    nudgeCount: 2,
    notes: 'WhatsApp unread after 2 minutes; automatic SMS fallback dispatched.',
    logs: [
      {
        id: 'log-147-1',
        timestamp: minsAgo(26),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Sales Leads Q1 (Row #147): David Morales · 1850 Chestnut St Garden Unit ($945,000) · +1 (650) 555-0172. Reply DONE once contacted.',
        status: 'delivered',
      },
      {
        id: 'log-147-2',
        timestamp: minsAgo(11),
        channel: 'sms_fallback',
        recipient: '+1 (415) 555-0194',
        message:
          'Reminder (Overdue 15m): David Morales · 1850 Chestnut St Garden Unit ($945,000) · +1 (650) 555-0172. Reply DONE once contacted.',
        status: 'fallback_sent',
      },
    ],
  },
  {
    id: 'lead-146',
    rowNumber: 146,
    tabName: 'Broker Referrals',
    name: 'Hannah Lindstrom',
    phone: '+1 (408) 555-0191',
    property: '774 Bernal Heights Overlook',
    budget: '$1,650,000',
    budgetNumeric: 1650000,
    source: 'Broker Referral',
    status: 'overdue',
    receivedAt: minsAgo(38),
    lastAlertAt: minsAgo(23),
    channel: 'whatsapp',
    nudgeCount: 2,
    notes: 'Relocating from Seattle in Q1; looking for 3BR with home office.',
    logs: [
      {
        id: 'log-146-1',
        timestamp: minsAgo(38),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Broker Referrals (Row #146): Hannah Lindstrom · 774 Bernal Heights Overlook ($1,650,000) · +1 (408) 555-0191. Reply DONE once contacted.',
        status: 'read',
      },
      {
        id: 'log-146-2',
        timestamp: minsAgo(23),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'Overdue nudge (15m): Hannah Lindstrom · 774 Bernal Heights Overlook ($1,650,000) · +1 (408) 555-0191.',
        status: 'delivered',
      },
    ],
  },
  {
    id: 'lead-145',
    rowNumber: 145,
    tabName: 'Sales Leads Q1',
    name: 'Kenneth Okafor',
    phone: '+1 (510) 555-0126',
    property: '309 Valencia Loft #302',
    budget: '$820,000',
    budgetNumeric: 820000,
    source: 'Listing Portal',
    status: 'snoozed',
    receivedAt: minsAgo(52),
    lastAlertAt: minsAgo(40),
    channel: 'whatsapp',
    nudgeCount: 1,
    snoozedUntil: new Date(now + 12 * 60_000).toISOString(),
    notes: 'Asked for callback after 11:00 AM.',
    logs: [
      {
        id: 'log-145-1',
        timestamp: minsAgo(52),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Sales Leads Q1 (Row #145): Kenneth Okafor · 309 Valencia Loft #302 ($820,000) · +1 (510) 555-0126. Reply DONE once contacted.',
        status: 'read',
      },
    ],
  },
  {
    id: 'lead-144',
    rowNumber: 144,
    tabName: 'Sales Leads Q1',
    name: 'Claire Takahashi',
    phone: '+1 (415) 555-0164',
    property: '2205 Divisadero Townhome',
    budget: '$1,890,000',
    budgetNumeric: 1890000,
    source: 'Referral Email',
    status: 'done',
    receivedAt: minsAgo(94),
    lastAlertAt: minsAgo(94),
    completedAt: minsAgo(87),
    channel: 'whatsapp',
    nudgeCount: 1,
    notes: 'Confirmed private tour for Saturday at 10:30 AM.',
    logs: [
      {
        id: 'log-144-1',
        timestamp: minsAgo(94),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Sales Leads Q1 (Row #144): Claire Takahashi · 2205 Divisadero Townhome ($1,890,000) · +1 (415) 555-0164. Reply DONE once contacted.',
        status: 'read',
      },
    ],
  },
  {
    id: 'lead-143',
    rowNumber: 143,
    tabName: 'Sales Leads Q1',
    name: 'Martin Bergstrom',
    phone: '+1 (925) 555-0119',
    property: '618 Cole Valley Flat',
    budget: '$1,120,000',
    budgetNumeric: 1120000,
    source: 'Open House QR',
    status: 'done',
    receivedAt: minsAgo(140),
    lastAlertAt: minsAgo(140),
    completedAt: minsAgo(131),
    channel: 'whatsapp',
    nudgeCount: 1,
    notes: 'Sent disclosures packet and HOA summary.',
    logs: [
      {
        id: 'log-143-1',
        timestamp: minsAgo(140),
        channel: 'whatsapp',
        recipient: '+1 (415) 555-0194',
        message:
          'New lead in Sales Leads Q1 (Row #143): Martin Bergstrom · 618 Cole Valley Flat ($1,120,000) · +1 (925) 555-0119. Reply DONE once contacted.',
        status: 'read',
      },
    ],
  },
];

export const SIMULATED_NEW_LEADS = [
  {
    name: 'Nadia Benali',
    phone: '+1 (415) 555-0187',
    property: '1120 Fillmore St Penthouse',
    budget: '$1,475,000',
    budgetNumeric: 1475000,
    source: 'Open House QR',
    notes: 'Cash buyer inquiring about immediate move-in timeline.',
  },
  {
    name: 'Samuel Chen',
    phone: '+1 (650) 555-0151',
    property: '542 Inner Sunset Craftsman',
    budget: '$1,340,000',
    budgetNumeric: 1340000,
    source: 'Website Form',
    notes: 'Interested in ADU potential in backyard.',
  },
  {
    name: 'Rachel Alvarez',
    phone: '+1 (510) 555-0179',
    property: '890 Hayes Valley Condo #2A',
    budget: '$985,000',
    budgetNumeric: 985000,
    source: 'Broker Referral',
    notes: 'Asking about monthly HOA dues and deeded parking.',
  },
  {
    name: 'Owen Gallagher',
    phone: '+1 (408) 555-0142',
    property: '310 Pacific Heights Corner',
    budget: '$2,420,000',
    budgetNumeric: 2420000,
    source: 'Referral Email',
    notes: 'Requested floor plan PDF before scheduling call.',
  },
];

export const TEMPLATE_TOKENS = [
  { token: '{{row}}', label: 'Row #' },
  { token: '{{name}}', label: 'Lead Name' },
  { token: '{{property}}', label: 'Property' },
  { token: '{{budget}}', label: 'Budget' },
  { token: '{{phone}}', label: 'Phone' },
] as const;
