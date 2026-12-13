import type {
  ActionLogEntry,
  BillLineItem,
  BillRecord,
  CustomerAccount,
  InventoryItem,
  PurchaseOrder,
  RiskStatus,
  ShopStory,
  StoreState,
} from '../src/shared/types.ts';

function nowTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function computeRiskStatus(balance: number, creditLimit: number, overdueDays: number): RiskStatus {
  if (balance >= creditLimit || overdueDays >= 21) return 'blocked';
  if (balance >= creditLimit * 0.78 || overdueDays >= 12) return 'warning';
  return 'nominal';
}

function createInitialState(): StoreState {
  return {
    storeName: 'Verma Kirana & General Store',
    ownerName: 'Ramesh Verma',
    location: '100 Feet Road, Indiranagar, Bengaluru',
    customers: [
      {
        id: 'cust_suresh',
        name: 'Suresh Sharma',
        aliases: ['suresh', 'sharma ji', 'sharmaji', 'suresh bhai'],
        phone: '+91 98450 21840',
        neighborhood: '2nd Cross, HAL Layout',
        preferredLanguage: 'Hinglish',
        balance: 3650,
        creditLimit: 4500,
        overdueDays: 14,
        reliabilityScore: 76,
        riskStatus: 'warning',
        lastActivity: 'Yesterday, 7:15 PM',
        transactions: [
          {
            id: 'tx_101',
            timestamp: 'Yesterday, 7:15 PM',
            type: 'credit',
            amount: 850,
            itemsSummary: 'Aashirvaad Atta 10kg, Fortune Oil 1L',
            note: 'Monthly ration credit',
            channel: 'voice',
            language: 'Hinglish',
          },
          {
            id: 'tx_100',
            timestamp: '4 days ago',
            type: 'payment',
            amount: 1200,
            itemsSummary: 'UPI partial settlement',
            note: 'Paid via PhonePe',
            channel: 'manual',
          },
        ],
      },
      {
        id: 'cust_lakshmi',
        name: 'Lakshmi Narayanan',
        aliases: ['lakshmi', 'lakshmi amma', 'narayanan', 'lakshmi madam'],
        phone: '+91 97412 66409',
        neighborhood: '12th Main, Indiranagar',
        preferredLanguage: 'Tanglish',
        balance: 1120,
        creditLimit: 5000,
        overdueDays: 3,
        reliabilityScore: 95,
        riskStatus: 'nominal',
        lastActivity: 'Today, 8:40 AM',
        transactions: [
          {
            id: 'tx_102',
            timestamp: 'Today, 8:40 AM',
            type: 'credit',
            amount: 420,
            itemsSummary: 'Toor Dal 2kg, Amul Gold Milk 2L',
            note: 'Morning delivery',
            channel: 'voice',
            language: 'Tanglish',
          },
        ],
      },
      {
        id: 'cust_prakash',
        name: 'Prakash Patil',
        aliases: ['prakash', 'patil', 'patil sahab', 'prakash bhai'],
        phone: '+91 99001 48320',
        neighborhood: 'Domlur Flyover Road',
        preferredLanguage: 'Marathi',
        balance: 4850,
        creditLimit: 5000,
        overdueDays: 22,
        reliabilityScore: 61,
        riskStatus: 'blocked',
        lastActivity: '3 days ago',
        transactions: [
          {
            id: 'tx_103',
            timestamp: '3 days ago',
            type: 'credit',
            amount: 1450,
            itemsSummary: 'India Gate Basmati 10kg, Red Label Tea 500g',
            note: 'Promised settlement on Friday',
            channel: 'manual',
          },
        ],
      },
      {
        id: 'cust_karim',
        name: 'Abdul Karim',
        aliases: ['abdul', 'karim', 'karim bhai', 'karim chacha'],
        phone: '+91 96115 39022',
        neighborhood: 'CMH Road',
        preferredLanguage: 'Hindi',
        balance: 680,
        creditLimit: 3500,
        overdueDays: 2,
        reliabilityScore: 92,
        riskStatus: 'nominal',
        lastActivity: 'Today, 9:10 AM',
        transactions: [
          {
            id: 'tx_104',
            timestamp: 'Today, 9:10 AM',
            type: 'payment',
            amount: 900,
            itemsSummary: 'Cash jama',
            note: 'Cleared last week balance',
            channel: 'voice',
            language: 'Hindi',
          },
        ],
      },
      {
        id: 'cust_kavita',
        name: 'Kavita Deshmukh',
        aliases: ['kavita', 'deshmukh', 'kavita ji', 'kavita didi'],
        phone: '+91 98862 77314',
        neighborhood: 'Defence Colony',
        preferredLanguage: 'Hinglish',
        balance: 1940,
        creditLimit: 4000,
        overdueDays: 6,
        reliabilityScore: 88,
        riskStatus: 'nominal',
        lastActivity: 'Yesterday, 5:50 PM',
        transactions: [
          {
            id: 'tx_105',
            timestamp: 'Yesterday, 5:50 PM',
            type: 'credit',
            amount: 640,
            itemsSummary: 'Sugar 4kg, Tata Salt 2kg, Maggi 4-pack',
            note: 'Home delivery',
            channel: 'voice',
            language: 'Hinglish',
          },
        ],
      },
    ],
    inventory: [
      {
        id: 'inv_atta',
        sku: 'GRN-001',
        name: 'Aashirvaad Shudh Chakki Atta',
        localNames: ['atta', 'aata', 'wheat flour', 'aashirvaad', 'godhumai maavu', 'gehu atta'],
        category: 'Grains & Pulses',
        unit: 'kg',
        stock: 18,
        reorderLevel: 15,
        unitPrice: 48,
        wholesalePrice: 41,
        gstRate: 5,
        supplierName: 'Annapurna Agro Wholesale',
        supplierPhone: '+91 98451 10200',
        lastUpdated: 'Today, 8:30 AM',
      },
      {
        id: 'inv_toor',
        sku: 'GRN-002',
        name: 'Toor Dal (Arhar)',
        localNames: ['toor dal', 'tur dal', 'arhar', 'arhar dal', 'dal', 'thuvaram paruppu', 'paruppu'],
        category: 'Grains & Pulses',
        unit: 'kg',
        stock: 9,
        reorderLevel: 12,
        unitPrice: 162,
        wholesalePrice: 142,
        gstRate: 0,
        supplierName: 'Kaveri Grain Traders',
        supplierPhone: '+91 98452 77811',
        lastUpdated: 'Today, 9:05 AM',
      },
      {
        id: 'inv_rice',
        sku: 'GRN-003',
        name: 'India Gate Basmati Rice',
        localNames: ['basmati', 'rice', 'chawal', 'arisi', 'india gate', 'biryani rice'],
        category: 'Grains & Pulses',
        unit: 'kg',
        stock: 34,
        reorderLevel: 20,
        unitPrice: 125,
        wholesalePrice: 106,
        gstRate: 5,
        supplierName: 'Kaveri Grain Traders',
        supplierPhone: '+91 98452 77811',
        lastUpdated: 'Yesterday',
      },
      {
        id: 'inv_oil',
        sku: 'OIL-004',
        name: 'Fortune Sunlite Sunflower Oil',
        localNames: ['fortune oil', 'sunflower oil', 'tel', 'cooking oil', 'ennai', 'fortune tel', 'oil'],
        category: 'Oils & Staples',
        unit: 'L',
        stock: 7,
        reorderLevel: 10,
        unitPrice: 145,
        wholesalePrice: 128,
        gstRate: 5,
        supplierName: 'Metro FMCG Distributors',
        supplierPhone: '+91 98455 33490',
        lastUpdated: 'Today, 9:15 AM',
      },
      {
        id: 'inv_sugar',
        sku: 'STP-005',
        name: 'Sulphurless Sugar (Chini)',
        localNames: ['sugar', 'chini', 'sakkar', 'sakkara', 'shakkar'],
        category: 'Oils & Staples',
        unit: 'kg',
        stock: 28,
        reorderLevel: 15,
        unitPrice: 46,
        wholesalePrice: 39,
        gstRate: 5,
        supplierName: 'Annapurna Agro Wholesale',
        supplierPhone: '+91 98451 10200',
        lastUpdated: 'Yesterday',
      },
      {
        id: 'inv_salt',
        sku: 'STP-006',
        name: 'Tata Iodised Salt',
        localNames: ['salt', 'namak', 'uppu', 'tata salt', 'tata namak'],
        category: 'Oils & Staples',
        unit: 'pack',
        stock: 42,
        reorderLevel: 15,
        unitPrice: 28,
        wholesalePrice: 23,
        gstRate: 0,
        supplierName: 'Metro FMCG Distributors',
        supplierPhone: '+91 98455 33490',
        lastUpdated: 'Yesterday',
      },
      {
        id: 'inv_milk',
        sku: 'DRY-007',
        name: 'Amul Gold Full Cream Milk',
        localNames: ['milk', 'doodh', 'paal', 'amul milk', 'amul gold', 'dudh'],
        category: 'Dairy & Fresh',
        unit: 'L',
        stock: 11,
        reorderLevel: 12,
        unitPrice: 68,
        wholesalePrice: 62,
        gstRate: 0,
        supplierName: 'Nandini & Amul Dairy Depot',
        supplierPhone: '+91 97400 88210',
        lastUpdated: 'Today, 6:15 AM',
      },
      {
        id: 'inv_tea',
        sku: 'FMC-008',
        name: 'Brooke Bond Red Label Tea (250g)',
        localNames: ['tea', 'chai', 'chai patti', 'red label', 'theeyilai'],
        category: 'Packaged FMCG',
        unit: 'pack',
        stock: 16,
        reorderLevel: 8,
        unitPrice: 155,
        wholesalePrice: 136,
        gstRate: 5,
        supplierName: 'Metro FMCG Distributors',
        supplierPhone: '+91 98455 33490',
        lastUpdated: 'Yesterday',
      },
      {
        id: 'inv_maggi',
        sku: 'FMC-009',
        name: 'Maggi 2-Minute Noodles (4-Pack)',
        localNames: ['maggi', 'noodles', 'maggi pack'],
        category: 'Packaged FMCG',
        unit: 'pack',
        stock: 22,
        reorderLevel: 10,
        unitPrice: 56,
        wholesalePrice: 48,
        gstRate: 12,
        supplierName: 'Metro FMCG Distributors',
        supplierPhone: '+91 98455 33490',
        lastUpdated: 'Yesterday',
      },
    ],
    bills: [
      {
        id: 'bill_901',
        billNumber: 'VK-2026-0418',
        timestamp: 'Today, 9:18 AM',
        customerName: 'Walk-in Counter',
        paymentMode: 'upi',
        items: [
          {
            productId: 'inv_atta',
            productName: 'Aashirvaad Shudh Chakki Atta',
            quantity: 5,
            unit: 'kg',
            unitPrice: 48,
            lineTotal: 240,
          },
          {
            productId: 'inv_oil',
            productName: 'Fortune Sunlite Sunflower Oil',
            quantity: 2,
            unit: 'L',
            unitPrice: 145,
            lineTotal: 290,
          },
        ],
        subtotal: 530,
        gstAmount: 26.5,
        totalAmount: 556.5,
        whatsappReceipt:
          'Verma Kirana Store (Indiranagar)\nBill #VK-2026-0418 · UPI Paid\n• Aashirvaad Atta 5kg — ₹240\n• Fortune Oil 2L — ₹290\nGST: ₹26.50 | Total: ₹556.50\nDhanyavaad!',
        channel: 'voice',
      },
      {
        id: 'bill_900',
        billNumber: 'VK-2026-0417',
        timestamp: 'Today, 8:40 AM',
        customerName: 'Lakshmi Narayanan',
        paymentMode: 'udhaar',
        items: [
          {
            productId: 'inv_toor',
            productName: 'Toor Dal (Arhar)',
            quantity: 2,
            unit: 'kg',
            unitPrice: 162,
            lineTotal: 324,
          },
          {
            productId: 'inv_milk',
            productName: 'Amul Gold Full Cream Milk',
            quantity: 2,
            unit: 'L',
            unitPrice: 68,
            lineTotal: 136,
          },
        ],
        subtotal: 460,
        gstAmount: 0,
        totalAmount: 460,
        whatsappReceipt:
          'Verma Kirana Store (Indiranagar)\nBill #VK-2026-0417 · Khata Entry\n• Toor Dal 2kg — ₹324\n• Amul Gold Milk 2L — ₹136\nTotal: ₹460.00 | Nandri!',
        channel: 'voice',
      },
    ],
    purchaseOrders: [
      {
        id: 'po_301',
        poNumber: 'PO-8821',
        timestamp: 'Today, 7:45 AM',
        productId: 'inv_milk',
        productName: 'Amul Gold Full Cream Milk',
        supplierName: 'Nandini & Amul Dairy Depot',
        quantity: 24,
        unit: 'L',
        estimatedCost: 1488,
        urgency: 'standard',
        status: 'confirmed',
      },
    ],
    stories: [
      {
        id: 'story_1',
        timestamp: 'Today, 8:05 AM',
        title: 'Fresh Punjab Sharbati Wheat & Toor Dal Arrival',
        spokenSummary: 'Naya Sharbati atta aur unpolished arhar dal subah mandi se aa gaya hai, 5kg par ₹20 off.',
        curatedMessage:
          'Namaste Indiranagar! Verma Kirana par aaj subah taza Sharbati Chakki Atta aur unpolished Arhar Dal ka naya stock aaya hai. 5kg pack par ₹20 seedha discount — WhatsApp par reply karein free 15-min delivery ke liye.',
        language: 'Hinglish',
        channel: 'whatsapp_status',
        estimatedReach: 340,
        published: true,
      },
      {
        id: 'story_2',
        timestamp: 'Yesterday, 6:30 PM',
        title: 'Weekend South Indian Filter Coffee & Idli Rava Combo',
        spokenSummary: 'Saturday morning fresh idli rava, udad dal, and filter coffee powder combo ready at counter.',
        curatedMessage:
          'Vanakkam neighbours! Fresh Idli Rava + Urad Dal + Chikmagalur Filter Coffee combo ready at Verma Kirana Counter. Call or voice-note us for doorstep drop before 9 AM.',
        language: 'Tanglish',
        channel: 'neighborhood_broadcast',
        estimatedReach: 215,
        published: true,
      },
    ],
    actionLogs: [
      {
        id: 'log_init_1',
        timestamp: '09:18:12 AM',
        toolName: 'create_sale_and_update_inventory',
        summary: 'Billed ₹556.50 (UPI) · Deducted 5kg Atta, 2L Fortune Oil',
        status: 'warning',
        executionMs: 6,
        entityRef: 'VK-2026-0418',
        details: 'Low stock alert triggered for Fortune Sunflower Oil (7L remaining vs 10L threshold).',
      },
      {
        id: 'log_init_2',
        timestamp: '09:10:04 AM',
        toolName: 'record_udhaar_entry',
        summary: 'Recorded ₹900 payment (Jama) for Abdul Karim',
        status: 'executed',
        executionMs: 4,
        entityRef: 'cust_karim',
        details: 'Remaining Khata balance reduced to ₹680 (Nominal).',
      },
    ],
    metrics: {
      voiceTransactionsCount: 14,
      manualTimeBaselineSec: 630,
      actualVoiceTimeSec: 126,
      interruptionsHandled: 0,
      averageToolMs: 5,
      lastFirstAudioLatencyMs: null,
      revenueProcessedToday: 6840,
      udhaarTrackedToday: 2790,
      lowStockAlertsCaught: 3,
      languagesUsed: ['Hinglish', 'Tanglish', 'Hindi'],
    },
  };
}

let store: StoreState = createInitialState();
let billCounter = 419;
let poCounter = 8822;
let toolTimingTotal = 10;
let toolTimingCount = 2;

export function getStoreState(): StoreState {
  return store;
}

export function resetStoreState(): StoreState {
  store = createInitialState();
  billCounter = 419;
  poCounter = 8822;
  toolTimingTotal = 10;
  toolTimingCount = 2;
  return store;
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findCustomer(query: string): CustomerAccount | undefined {
  const q = normalize(query);
  if (!q) return undefined;
  const exact = store.customers.find(
    (c) =>
      normalize(c.name) === q ||
      c.aliases.some((alias) => normalize(alias) === q)
  );
  if (exact) return exact;

  return store.customers.find((c) => {
    const tokens = q.split(' ').filter((t) => t.length > 2);
    const haystack = [c.name, ...c.aliases].map(normalize).join(' ');
    return (
      haystack.includes(q) ||
      tokens.some((tok) => haystack.includes(tok))
    );
  });
}

function findInventoryItem(query: string): InventoryItem | undefined {
  const q = normalize(query);
  if (!q) return undefined;
  const exact = store.inventory.find(
    (item) =>
      normalize(item.name) === q ||
      item.localNames.some((alias) => normalize(alias) === q)
  );
  if (exact) return exact;

  // Score token matches so "toor dal" doesn't collide with generic words
  let bestItem: InventoryItem | undefined;
  let bestScore = 0;
  const tokens = q.split(' ').filter((t) => t.length > 1);
  for (const item of store.inventory) {
    const aliases = [item.name, ...item.localNames].map(normalize);
    let score = 0;
    for (const alias of aliases) {
      if (alias.includes(q) || q.includes(alias)) score += 5;
      for (const tok of tokens) {
        if (alias.includes(tok)) score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }
  return bestScore >= 2 ? bestItem : undefined;
}

function recordToolMetrics(executionMs: number, language?: string): void {
  toolTimingTotal += executionMs;
  toolTimingCount += 1;
  store.metrics.averageToolMs = Math.max(1, Math.round(toolTimingTotal / toolTimingCount));
  store.metrics.voiceTransactionsCount += 1;
  store.metrics.manualTimeBaselineSec += 45;
  store.metrics.actualVoiceTimeSec += 8;
  if (language) {
    const clean = language.trim();
    if (clean && !store.metrics.languagesUsed.includes(clean)) {
      store.metrics.languagesUsed.push(clean);
    }
  }
}

export function recordInterruptionMetric(): number {
  store.metrics.interruptionsHandled += 1;
  return store.metrics.interruptionsHandled;
}

export function recordFirstAudioLatency(latencyMs: number): void {
  store.metrics.lastFirstAudioLatencyMs = Math.round(latencyMs);
}

function pushActionLog(entry: Omit<ActionLogEntry, 'id' | 'timestamp'>): ActionLogEntry {
  const full: ActionLogEntry = {
    ...entry,
    id: makeId('log'),
    timestamp: nowTime(),
  };
  store.actionLogs = [full, ...store.actionLogs].slice(0, 30);
  return full;
}

export interface ToolExecutionOutcome {
  result: Record<string, unknown>;
  executionMs: number;
  actionLog: ActionLogEntry;
}

export function executeBackendTool(
  name: string,
  rawArgs: Record<string, unknown>
): ToolExecutionOutcome {
  const started = performance.now();

  if (name === 'record_udhaar_entry') {
    const customerName = String(rawArgs.customerName ?? '').trim();
    const amount = Math.max(0, Number(rawArgs.amount ?? 0));
    const entryType = String(rawArgs.type ?? 'credit').toLowerCase() === 'payment' ? 'payment' : 'credit';
    const itemsSummary = String(rawArgs.itemsSummary ?? (entryType === 'payment' ? 'Khata settlement' : 'Counter groceries'));
    const note = String(rawArgs.note ?? 'Recorded via DukaanVaani voice counter');
    const language = rawArgs.language ? String(rawArgs.language) : undefined;

    let customer = findCustomer(customerName);
    let createdNew = false;

    if (!customer && customerName) {
      createdNew = true;
      customer = {
        id: makeId('cust'),
        name: customerName,
        aliases: [customerName.toLowerCase()],
        phone: '+91 98450 ' + Math.floor(10000 + Math.random() * 89999),
        neighborhood: 'Indiranagar Local',
        preferredLanguage: language || 'Hinglish',
        balance: 0,
        creditLimit: 3000,
        overdueDays: 0,
        reliabilityScore: 85,
        riskStatus: 'nominal',
        lastActivity: 'Just now',
        transactions: [],
      };
      store.customers = [customer, ...store.customers];
    }

    if (!customer || amount <= 0) {
      const executionMs = Math.max(1, Math.round(performance.now() - started));
      const actionLog = pushActionLog({
        toolName: name,
        summary: `Invalid Khata entry request (${customerName || 'missing customer'})`,
        status: 'error',
        executionMs,
        entityRef: 'khata',
        details: 'Requires valid customer name and positive rupee amount.',
      });
      return {
        result: { success: false, error: 'Need a valid customer name and positive amount in rupees.' },
        executionMs,
        actionLog,
      };
    }

    const previousBalance = customer.balance;
    if (entryType === 'credit') {
      customer.balance = Math.round((customer.balance + amount) * 100) / 100;
      store.metrics.udhaarTrackedToday += amount;
    } else {
      customer.balance = Math.max(0, Math.round((customer.balance - amount) * 100) / 100);
      if (customer.balance === 0) {
        customer.overdueDays = 0;
        customer.reliabilityScore = Math.min(99, customer.reliabilityScore + 4);
      }
      store.metrics.revenueProcessedToday += amount;
    }

    customer.riskStatus = computeRiskStatus(customer.balance, customer.creditLimit, customer.overdueDays);
    customer.lastActivity = 'Just now';
    customer.transactions = [
      {
        id: makeId('tx'),
        timestamp: nowTime(),
        type: entryType,
        amount,
        itemsSummary,
        note,
        channel: 'voice',
        language,
      },
      ...customer.transactions,
    ];

    const exceededLimit = customer.balance > customer.creditLimit;
    const nearingLimit = !exceededLimit && customer.balance >= customer.creditLimit * 0.8;

    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs, language);

    const actionLog = pushActionLog({
      toolName: name,
      summary: `${entryType === 'credit' ? 'Added ₹' : 'Received ₹'}${amount} ${entryType === 'credit' ? 'Udhaar' : 'Jama'} · ${customer.name}`,
      status: exceededLimit || nearingLimit ? 'warning' : 'executed',
      executionMs,
      entityRef: customer.id,
      details: exceededLimit
        ? `Credit limit ₹${customer.creditLimit} exceeded! New balance: ₹${customer.balance}.`
        : `Previous ₹${previousBalance} → New balance ₹${customer.balance} (Limit ₹${customer.creditLimit}).`,
    });

    return {
      result: {
        success: true,
        createdNewCustomer: createdNew,
        customerName: customer.name,
        entryType,
        amount,
        previousBalance,
        newBalance: customer.balance,
        creditLimit: customer.creditLimit,
        riskStatus: customer.riskStatus,
        creditWarning: exceededLimit
          ? `ALERT: ${customer.name} has exceeded their ₹${customer.creditLimit} credit limit by ₹${customer.balance - customer.creditLimit}.`
          : nearingLimit
            ? `Caution: ${customer.name} is at ${Math.round((customer.balance / customer.creditLimit) * 100)}% of their ₹${customer.creditLimit} credit limit.`
            : null,
      },
      executionMs,
      actionLog,
    };
  }

  if (name === 'check_customer_credit') {
    const customerName = String(rawArgs.customerName ?? '').trim();
    const customer = findCustomer(customerName);
    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs);

    if (!customer) {
      const actionLog = pushActionLog({
        toolName: name,
        summary: `Customer "${customerName}" not found in Khata`,
        status: 'warning',
        executionMs,
        entityRef: 'lookup',
        details: 'No existing account matched. Available customers returned to agent.',
      });
      return {
        result: {
          found: false,
          message: `No Khata account found for "${customerName}".`,
          knownCustomers: store.customers.map((c) => c.name),
        },
        executionMs,
        actionLog,
      };
    }

    const availableCredit = Math.max(0, customer.creditLimit - customer.balance);
    const recommendation =
      customer.riskStatus === 'blocked'
        ? 'HOLD NEW CREDIT — request partial settlement first.'
        : customer.riskStatus === 'warning'
          ? `CAUTION — only ₹${availableCredit} credit headroom left.`
          : `SAFE — reliable customer (${customer.reliabilityScore}/100), ₹${availableCredit} headroom available.`;

    const actionLog = pushActionLog({
      toolName: name,
      summary: `Credit risk check · ${customer.name} (₹${customer.balance} / ₹${customer.creditLimit})`,
      status: customer.riskStatus === 'nominal' ? 'executed' : 'warning',
      executionMs,
      entityRef: customer.id,
      details: `${customer.overdueDays} days overdue · Reliability ${customer.reliabilityScore}/100 · ${recommendation}`,
    });

    return {
      result: {
        found: true,
        customerName: customer.name,
        balance: customer.balance,
        creditLimit: customer.creditLimit,
        availableCredit,
        overdueDays: customer.overdueDays,
        reliabilityScore: customer.reliabilityScore,
        riskStatus: customer.riskStatus,
        recommendation,
        lastTransaction: customer.transactions[0] ?? null,
      },
      executionMs,
      actionLog,
    };
  }

  if (name === 'create_sale_and_update_inventory') {
    const rawItems = Array.isArray(rawArgs.items) ? rawArgs.items : [];
    const paymentModeRaw = String(rawArgs.paymentMode ?? 'cash').toLowerCase();
    const paymentMode: 'cash' | 'upi' | 'udhaar' =
      paymentModeRaw === 'upi' ? 'upi' : paymentModeRaw === 'udhaar' ? 'udhaar' : 'cash';
    const customerName = String(rawArgs.customerName ?? 'Walk-in Counter').trim() || 'Walk-in Counter';
    const language = rawArgs.language ? String(rawArgs.language) : undefined;

    const lineItems: BillLineItem[] = [];
    const lowStockAlerts: Array<{ productName: string; remaining: number; reorderLevel: number; supplierName: string }> = [];
    const unmatched: string[] = [];
    let subtotal = 0;
    let gstAmount = 0;

    for (const entry of rawItems) {
      const obj = entry as Record<string, unknown>;
      const query = String(obj.productName ?? '');
      const qty = Math.max(0.25, Number(obj.quantity ?? 1));
      const inv = findInventoryItem(query);
      if (!inv) {
        unmatched.push(query);
        continue;
      }

      inv.stock = Math.max(0, Math.round((inv.stock - qty) * 100) / 100);
      inv.lastUpdated = 'Just now';

      const lineTotal = Math.round(inv.unitPrice * qty * 100) / 100;
      const lineGst = Math.round(((lineTotal * inv.gstRate) / 100) * 100) / 100;
      subtotal += lineTotal;
      gstAmount += lineGst;

      lineItems.push({
        productId: inv.id,
        productName: inv.name,
        quantity: qty,
        unit: inv.unit,
        unitPrice: inv.unitPrice,
        lineTotal,
      });

      if (inv.stock <= inv.reorderLevel) {
        store.metrics.lowStockAlertsCaught += 1;
        lowStockAlerts.push({
          productName: inv.name,
          remaining: inv.stock,
          reorderLevel: inv.reorderLevel,
          supplierName: inv.supplierName,
        });
      }
    }

    if (lineItems.length === 0) {
      const executionMs = Math.max(1, Math.round(performance.now() - started));
      const actionLog = pushActionLog({
        toolName: name,
        summary: `Could not match items: ${unmatched.join(', ') || 'none provided'}`,
        status: 'error',
        executionMs,
        entityRef: 'billing',
        details: 'No matching SKUs found in inventory.',
      });
      return {
        result: {
          success: false,
          unmatched,
          availableProducts: store.inventory.map((i) => i.name),
        },
        executionMs,
        actionLog,
      };
    }

    subtotal = Math.round(subtotal * 100) / 100;
    gstAmount = Math.round(gstAmount * 100) / 100;
    const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;
    const billNumber = `VK-2026-0${billCounter++}`;

    const receiptLines = lineItems
      .map((l) => `• ${l.productName} ${l.quantity}${l.unit} — ₹${l.lineTotal}`)
      .join('\n');
    const whatsappReceipt = `${store.storeName}\nBill #${billNumber} · ${paymentMode.toUpperCase()}\nCustomer: ${customerName}\n${receiptLines}\nGST: ₹${gstAmount.toFixed(2)} | Total: ₹${totalAmount.toFixed(2)}\nThank you for shopping local!`;

    const bill: BillRecord = {
      id: makeId('bill'),
      billNumber,
      timestamp: nowTime(),
      customerName,
      paymentMode,
      items: lineItems,
      subtotal,
      gstAmount,
      totalAmount,
      whatsappReceipt,
      channel: 'voice',
    };

    store.bills = [bill, ...store.bills].slice(0, 25);
    store.metrics.revenueProcessedToday = Math.round((store.metrics.revenueProcessedToday + totalAmount) * 100) / 100;

    let udhaarUpdate: Record<string, unknown> | null = null;
    if (paymentMode === 'udhaar' && customerName !== 'Walk-in Counter') {
      const cust = findCustomer(customerName);
      if (cust) {
        cust.balance = Math.round((cust.balance + totalAmount) * 100) / 100;
        cust.riskStatus = computeRiskStatus(cust.balance, cust.creditLimit, cust.overdueDays);
        cust.lastActivity = 'Just now';
        cust.transactions = [
          {
            id: makeId('tx'),
            timestamp: nowTime(),
            type: 'credit',
            amount: totalAmount,
            itemsSummary: lineItems.map((l) => `${l.productName} ${l.quantity}${l.unit}`).join(', '),
            note: `Bill ${billNumber}`,
            channel: 'voice',
            language,
          },
          ...cust.transactions,
        ];
        store.metrics.udhaarTrackedToday += totalAmount;
        udhaarUpdate = {
          customerName: cust.name,
          newBalance: cust.balance,
          creditLimit: cust.creditLimit,
          riskStatus: cust.riskStatus,
        };
      }
    }

    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs, language);

    const actionLog = pushActionLog({
      toolName: name,
      summary: `Bill ${billNumber} · ₹${totalAmount.toFixed(2)} (${paymentMode.toUpperCase()}) · ${lineItems.length} SKU${lineItems.length > 1 ? 's' : ''}`,
      status: lowStockAlerts.length > 0 ? 'warning' : 'executed',
      executionMs,
      entityRef: billNumber,
      details:
        lowStockAlerts.length > 0
          ? `Low stock alert: ${lowStockAlerts.map((a) => `${a.productName} (${a.remaining} left)`).join(', ')}`
          : `Inventory deducted & WhatsApp receipt generated for ${customerName}.`,
    });

    return {
      result: {
        success: true,
        billNumber,
        customerName,
        paymentMode,
        itemsBilled: lineItems,
        subtotal,
        gstAmount,
        totalAmount,
        lowStockAlerts,
        udhaarUpdate,
        unmatched,
      },
      executionMs,
      actionLog,
    };
  }

  if (name === 'check_inventory_stock') {
    const productName = String(rawArgs.productName ?? '').trim();
    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs);

    if (!productName || normalize(productName).includes('low') || normalize(productName).includes('all')) {
      const lowItems = store.inventory.filter((i) => i.stock <= i.reorderLevel);
      const actionLog = pushActionLog({
        toolName: name,
        summary: `Stock scan · ${lowItems.length} item${lowItems.length === 1 ? '' : 's'} below reorder threshold`,
        status: lowItems.length > 0 ? 'warning' : 'executed',
        executionMs,
        entityRef: 'inventory_scan',
        details: lowItems.map((i) => `${i.name}: ${i.stock}${i.unit}`).join(' · ') || 'All items nominal.',
      });
      return {
        result: {
          lowStockCount: lowItems.length,
          lowStockItems: lowItems.map((i) => ({
            name: i.name,
            stock: i.stock,
            unit: i.unit,
            reorderLevel: i.reorderLevel,
            supplierName: i.supplierName,
          })),
        },
        executionMs,
        actionLog,
      };
    }

    const item = findInventoryItem(productName);
    if (!item) {
      const actionLog = pushActionLog({
        toolName: name,
        summary: `SKU "${productName}" not found in inventory`,
        status: 'warning',
        executionMs,
        entityRef: 'inventory_lookup',
        details: 'Returned catalog list to voice agent.',
      });
      return {
        result: {
          found: false,
          message: `No stock item matched "${productName}".`,
          catalog: store.inventory.map((i) => i.name),
        },
        executionMs,
        actionLog,
      };
    }

    const needsReorder = item.stock <= item.reorderLevel;
    const actionLog = pushActionLog({
      toolName: name,
      summary: `Checked ${item.name} · ${item.stock}${item.unit} in stock`,
      status: needsReorder ? 'warning' : 'executed',
      executionMs,
      entityRef: item.sku,
      details: needsReorder
        ? `Below reorder level (${item.reorderLevel}${item.unit}). Supplier: ${item.supplierName}.`
        : `Healthy stock (reorder threshold ${item.reorderLevel}${item.unit}). MRP ₹${item.unitPrice}/${item.unit}.`,
    });

    return {
      result: {
        found: true,
        sku: item.sku,
        name: item.name,
        stock: item.stock,
        unit: item.unit,
        reorderLevel: item.reorderLevel,
        needsReorder,
        unitPrice: item.unitPrice,
        wholesalePrice: item.wholesalePrice,
        supplierName: item.supplierName,
      },
      executionMs,
      actionLog,
    };
  }

  if (name === 'place_supplier_reorder') {
    const productName = String(rawArgs.productName ?? '').trim();
    const quantity = Math.max(1, Number(rawArgs.quantity ?? 20));
    const urgency = String(rawArgs.urgency ?? 'standard').toLowerCase() === 'urgent' ? 'urgent' : 'standard';

    const item = findInventoryItem(productName);
    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs);

    if (!item) {
      const actionLog = pushActionLog({
        toolName: name,
        summary: `Reorder failed: SKU "${productName}" not found`,
        status: 'error',
        executionMs,
        entityRef: 'reorder',
        details: 'No matching inventory item.',
      });
      return {
        result: { success: false, message: `Could not find "${productName}" in store catalog.` },
        executionMs,
        actionLog,
      };
    }

    const poNumber = `PO-${poCounter++}`;
    const estimatedCost = Math.round(item.wholesalePrice * quantity);
    const po: PurchaseOrder = {
      id: makeId('po'),
      poNumber,
      timestamp: nowTime(),
      productId: item.id,
      productName: item.name,
      supplierName: item.supplierName,
      quantity,
      unit: item.unit,
      estimatedCost,
      urgency,
      status: 'dispatched',
    };

    store.purchaseOrders = [po, ...store.purchaseOrders].slice(0, 20);

    const actionLog = pushActionLog({
      toolName: name,
      summary: `Dispatched ${poNumber} · ${quantity}${item.unit} ${item.name} (${urgency})`,
      status: 'executed',
      executionMs,
      entityRef: poNumber,
      details: `Sent to ${item.supplierName} (${item.supplierPhone}) · Est. wholesale ₹${estimatedCost}.`,
    });

    return {
      result: {
        success: true,
        poNumber,
        productName: item.name,
        quantity,
        unit: item.unit,
        supplierName: item.supplierName,
        estimatedCost,
        urgency,
        eta: urgency === 'urgent' ? 'Within 3 hours' : 'Tomorrow morning 7:00 AM',
      },
      executionMs,
      actionLog,
    };
  }

  if (name === 'capture_shop_story_or_offer') {
    const title = String(rawArgs.title ?? 'Today at Verma Kirana').trim();
    const spokenSummary = String(rawArgs.spokenSummary ?? '').trim();
    const curatedMessage = String(rawArgs.curatedMessage ?? spokenSummary).trim();
    const language = String(rawArgs.language ?? 'Hinglish').trim();
    const channel =
      String(rawArgs.channel ?? 'whatsapp_status') === 'neighborhood_broadcast'
        ? 'neighborhood_broadcast'
        : 'whatsapp_status';

    const story: ShopStory = {
      id: makeId('story'),
      timestamp: nowTime(),
      title,
      spokenSummary: spokenSummary || curatedMessage,
      curatedMessage: curatedMessage || spokenSummary,
      language,
      channel,
      estimatedReach: channel === 'whatsapp_status' ? 360 : 240,
      published: true,
    };

    store.stories = [story, ...store.stories].slice(0, 20);
    const executionMs = Math.max(1, Math.round(performance.now() - started));
    recordToolMetrics(executionMs, language);

    const actionLog = pushActionLog({
      toolName: name,
      summary: `Curated ${language} broadcast · "${title}"`,
      status: 'executed',
      executionMs,
      entityRef: story.id,
      details: `Ready for ${channel === 'whatsapp_status' ? 'WhatsApp Status' : 'Neighborhood Broadcast'} (~${story.estimatedReach} local shoppers).`,
    });

    return {
      result: {
        success: true,
        storyId: story.id,
        title: story.title,
        language: story.language,
        estimatedReach: story.estimatedReach,
        channel: story.channel,
      },
      executionMs,
      actionLog,
    };
  }

  const executionMs = Math.max(1, Math.round(performance.now() - started));
  const actionLog = pushActionLog({
    toolName: name,
    summary: `Unknown tool requested: ${name}`,
    status: 'error',
    executionMs,
    entityRef: 'unknown',
    details: 'No backend handler registered for this function name.',
  });
  return {
    result: { success: false, error: `Unknown tool: ${name}` },
    executionMs,
    actionLog,
  };
}

export function manualSettleCustomer(customerId: string, amount: number): StoreState | null {
  const customer = store.customers.find((c) => c.id === customerId);
  if (!customer || amount <= 0) return null;

  const settled = Math.min(customer.balance, amount);
  customer.balance = Math.max(0, Math.round((customer.balance - settled) * 100) / 100);
  if (customer.balance === 0) {
    customer.overdueDays = 0;
    customer.reliabilityScore = Math.min(99, customer.reliabilityScore + 3);
  }
  customer.riskStatus = computeRiskStatus(customer.balance, customer.creditLimit, customer.overdueDays);
  customer.lastActivity = 'Just now';
  customer.transactions = [
    {
      id: makeId('tx'),
      timestamp: nowTime(),
      type: 'payment',
      amount: settled,
      itemsSummary: 'Counter settlement',
      note: 'Recorded from Khata dashboard',
      channel: 'manual',
    },
    ...customer.transactions,
  ];
  store.metrics.revenueProcessedToday = Math.round((store.metrics.revenueProcessedToday + settled) * 100) / 100;

  pushActionLog({
    toolName: 'manual_khata_settlement',
    summary: `Settled ₹${settled} for ${customer.name}`,
    status: 'executed',
    executionMs: 2,
    entityRef: customer.id,
    details: `New balance: ₹${customer.balance}.`,
  });
  return store;
}

export function manualQuickReorder(productId: string, quantity: number): StoreState | null {
  const item = store.inventory.find((i) => i.id === productId);
  if (!item || quantity <= 0) return null;

  const poNumber = `PO-${poCounter++}`;
  const po: PurchaseOrder = {
    id: makeId('po'),
    poNumber,
    timestamp: nowTime(),
    productId: item.id,
    productName: item.name,
    supplierName: item.supplierName,
    quantity,
    unit: item.unit,
    estimatedCost: Math.round(item.wholesalePrice * quantity),
    urgency: 'urgent',
    status: 'dispatched',
  };
  store.purchaseOrders = [po, ...store.purchaseOrders].slice(0, 20);
  pushActionLog({
    toolName: 'manual_supplier_reorder',
    summary: `Dispatched ${poNumber} · ${quantity}${item.unit} ${item.name}`,
    status: 'executed',
    executionMs: 2,
    entityRef: poNumber,
    details: `Sent to ${item.supplierName}.`,
  });
  return store;
}

export function toggleStoryPublish(storyId: string): StoreState | null {
  const story = store.stories.find((s) => s.id === storyId);
  if (!story) return null;
  story.published = !story.published;
  return store;
}
