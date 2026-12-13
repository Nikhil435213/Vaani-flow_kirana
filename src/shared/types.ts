export type RiskStatus = 'nominal' | 'warning' | 'blocked';

export interface KhataTransaction {
  id: string;
  timestamp: string;
  type: 'credit' | 'payment';
  amount: number;
  itemsSummary: string;
  note: string;
  channel: 'voice' | 'manual';
  language?: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  aliases: string[];
  phone: string;
  neighborhood: string;
  preferredLanguage: string;
  balance: number;
  creditLimit: number;
  overdueDays: number;
  reliabilityScore: number;
  riskStatus: RiskStatus;
  lastActivity: string;
  transactions: KhataTransaction[];
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  localNames: string[];
  category: 'Grains & Pulses' | 'Oils & Staples' | 'Dairy & Fresh' | 'Packaged FMCG';
  unit: string;
  stock: number;
  reorderLevel: number;
  unitPrice: number;
  wholesalePrice: number;
  gstRate: number;
  supplierName: string;
  supplierPhone: string;
  lastUpdated: string;
}

export interface BillLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  lineTotal: number;
}

export interface BillRecord {
  id: string;
  billNumber: string;
  timestamp: string;
  customerName: string;
  paymentMode: 'cash' | 'upi' | 'udhaar';
  items: BillLineItem[];
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  whatsappReceipt: string;
  channel: 'voice' | 'manual';
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  timestamp: string;
  productId: string;
  productName: string;
  supplierName: string;
  quantity: number;
  unit: string;
  estimatedCost: number;
  urgency: 'standard' | 'urgent';
  status: 'dispatched' | 'confirmed';
}

export interface ShopStory {
  id: string;
  timestamp: string;
  title: string;
  spokenSummary: string;
  curatedMessage: string;
  language: string;
  channel: 'whatsapp_status' | 'neighborhood_broadcast';
  estimatedReach: number;
  published: boolean;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  toolName: string;
  summary: string;
  status: 'executed' | 'warning' | 'error';
  executionMs: number;
  entityRef: string;
  details: string;
}

export interface SessionMetrics {
  voiceTransactionsCount: number;
  manualTimeBaselineSec: number;
  actualVoiceTimeSec: number;
  interruptionsHandled: number;
  averageToolMs: number;
  lastFirstAudioLatencyMs: number | null;
  revenueProcessedToday: number;
  udhaarTrackedToday: number;
  lowStockAlertsCaught: number;
  languagesUsed: string[];
}

export interface StoreState {
  storeName: string;
  ownerName: string;
  location: string;
  customers: CustomerAccount[];
  inventory: InventoryItem[];
  bills: BillRecord[];
  purchaseOrders: PurchaseOrder[];
  stories: ShopStory[];
  actionLogs: ActionLogEntry[];
  metrics: SessionMetrics;
}

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'agent' | 'system';
  text: string;
  timestamp: string;
  interrupted?: boolean;
  latencyMs?: number;
  toolUsed?: string;
}
