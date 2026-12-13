import React, { useMemo, useState } from 'react';
import { Check, Copy, PackagePlus, Search } from 'lucide-react';
import type { BillRecord, InventoryItem, PurchaseOrder } from '../shared/types';

interface InventoryBillsViewProps {
  inventory: InventoryItem[];
  bills: BillRecord[];
  purchaseOrders: PurchaseOrder[];
  onQuickReorder: (productId: string, quantity: number) => Promise<void>;
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function InventoryBillsView({
  inventory,
  bills,
  purchaseOrders,
  onQuickReorder,
}: InventoryBillsViewProps) {
  const [subTab, setSubTab] = useState<'stock' | 'bills' | 'pos'>('stock');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const filteredStock = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter(
      (i) =>
        !q ||
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.localNames.some((n) => n.toLowerCase().includes(q)) ||
        i.supplierName.toLowerCase().includes(q)
    );
  }, [inventory, search]);

  const lowStockCount = inventory.filter((i) => i.stock <= i.reorderLevel).length;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard blocked
    }
  };

  const handleReorder = async (item: InventoryItem) => {
    setReorderingId(item.id);
    try {
      await onQuickReorder(item.id, 25);
    } finally {
      setReorderingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('stock')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'stock'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Live Stock ({inventory.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bills')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'bills'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Voice Bills & Receipts ({bills.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pos')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'pos'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Supplier POs ({purchaseOrders.length})
          </button>
        </div>

        <div className="text-xs text-slate-500">
          {lowStockCount} SKU{lowStockCount === 1 ? '' : 's'} below reorder threshold · Real-time voice deduction active
        </div>
      </div>

      {subTab === 'stock' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU or vernacular name (atta, paruppu, tel, chawal)..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">Product & Vernacular Aliases</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">In Stock</th>
                  <th className="py-3 px-3 text-right">MRP</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Distributor</th>
                  <th className="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStock.map((item) => {
                  const isLow = item.stock <= item.reorderLevel;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.sku} · {item.localNames.slice(0, 4).join(', ')}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600">{item.category}</td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {item.stock} {item.unit}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600">
                        {formatInr(item.unitPrice)}/{item.unit}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-xs font-medium ${
                            isLow ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {isLow ? `Low (Min ${item.reorderLevel})` : 'Healthy'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600">{item.supplierName}</td>
                      <td className="py-3.5 pl-3 pr-5 text-right">
                        <button
                          type="button"
                          disabled={reorderingId === item.id}
                          onClick={() => handleReorder(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-800 hover:border-emerald-600 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          {reorderingId === item.id ? 'Sending...' : `Order +25${item.unit}`}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'bills' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {bills.map((bill) => (
            <div key={bill.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {bill.billNumber} · {bill.timestamp} · {bill.paymentMode.toUpperCase()}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    {bill.customerName}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                    {formatInr(bill.totalAmount)}
                  </div>
                  <div className="text-xs text-slate-500">
                    GST {formatInr(bill.gstAmount)}
                  </div>
                </div>
              </div>

              <div className="border-t border-b border-slate-100 py-3 space-y-1.5">
                {bill.items.map((line, i) => (
                  <div key={i} className="flex items-center justify-between text-xs text-slate-700">
                    <span>
                      {line.productName} ({line.quantity} {line.unit})
                    </span>
                    <span className="font-mono tabular-nums">{formatInr(line.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Generated via {bill.channel === 'voice' ? 'DukaanVaani Voice' : 'Manual POS'}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(bill.id, bill.whatsappReceipt)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
                >
                  {copiedId === bill.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copied Receipt
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy WhatsApp Bill
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {subTab === 'pos' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3">PO Number</th>
                  <th className="py-3 px-3">Product</th>
                  <th className="py-3 px-3">Supplier</th>
                  <th className="py-3 px-3 text-right">Quantity</th>
                  <th className="py-3 px-3 text-right">Est. Wholesale</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 pl-3 pr-5 text-right">Dispatched</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 pl-5 pr-3 font-mono tabular-nums font-medium text-slate-900">
                      {po.poNumber}
                    </td>
                    <td className="py-3.5 px-3 text-slate-900">{po.productName}</td>
                    <td className="py-3.5 px-3 text-xs text-slate-600">{po.supplierName}</td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {po.quantity} {po.unit}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatInr(po.estimatedCost)}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`text-xs font-medium ${
                          po.urgency === 'urgent' ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {po.urgency === 'urgent' ? 'Urgent (3h)' : 'Standard (7 AM)'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right text-xs font-mono tabular-nums text-slate-500">
                      {po.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
