import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import { FileText, Eye, Printer, X, Share2 } from 'lucide-react';

interface Invoice {
  id: number;
  invoiceNumber: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  shopName: string;
  cashierEmail: string;
  customerName?: string;
}

interface InvoiceDetail extends Invoice {
  subtotal: string;
  taxTotal: string;
  items: {
    quantity: number;
    unitPrice: string;
    taxAmount: string;
    totalPrice: string;
    productName: string;
    sku: string;
  }[];
}

export function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null);
  const [loadingInvoice, setLoadingInvoice] = useState(false);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      const data = await apiFetch('/api/invoices');
      setInvoices(data);
    } catch (e) {
      console.error('Failed to load invoices', e);
    } finally {
      setLoading(false);
    }
  };

  const handleViewInvoice = async (id: number) => {
    setLoadingInvoice(true);
    try {
      const data = await apiFetch(`/api/invoices/${id}`);
      setSelectedInvoice(data);
    } catch (e) {
      console.error('Failed to load invoice details', e);
      alert('Failed to load invoice details');
    } finally {
      setLoadingInvoice(false);
    }
  };

  if (loading) return <div className="p-8 flex justify-center text-gray-500">Loading invoices...</div>;

  return (
    <>
      <div className={`p-8 ${selectedInvoice ? 'print:hidden' : ''}`}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Billing History</h1>
            <p className="text-gray-500">View and manage past invoices</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice No</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Shop</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(inv.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {inv.shopName || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      ${Number(inv.totalAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleViewInvoice(inv.id)}
                        className="text-blue-600 hover:text-blue-900 flex items-center justify-end gap-1 w-full"
                      >
                        <Eye className="w-4 h-4" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 print:bg-white print:p-0 print:block">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col print:shadow-none print:max-w-none print:h-auto print:max-h-none print:w-full">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 print:hidden shrink-0">
              <h3 className="font-semibold text-gray-900">Invoice Details</h3>
              <button 
                onClick={() => setSelectedInvoice(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 flex-1 overflow-auto bg-white print:overflow-visible">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-1">INVOICE</h2>
                  <p className="text-gray-500">{selectedInvoice.invoiceNumber}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-gray-900">{selectedInvoice.shopName || 'Main Store'}</p>
                  <p className="text-sm text-gray-500 mt-1">Date: {new Date(selectedInvoice.createdAt).toLocaleString()}</p>
                  <p className="text-sm text-gray-500">Cashier: {selectedInvoice.cashierEmail}</p>
                </div>
              </div>

              <div className="mb-8 border border-gray-200 rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Item</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Unit Price</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {selectedInvoice.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          <div>{item.productName}</div>
                          <div className="text-xs text-gray-500">SKU: {item.sku}</div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">{item.quantity}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">${Number(item.unitPrice).toFixed(2)}</td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-right">${(Number(item.unitPrice) * item.quantity).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <div className="w-64 space-y-3">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal:</span>
                    <span>${Number(selectedInvoice.subtotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Tax:</span>
                    <span>${Number(selectedInvoice.taxTotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-gray-900 pt-3 border-t border-gray-200">
                    <span>Total:</span>
                    <span>${Number(selectedInvoice.totalAmount).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 print:hidden shrink-0">
              <button 
                onClick={() => setSelectedInvoice(null)} 
                className="px-4 py-2 text-gray-600 hover:text-gray-900 bg-white border border-gray-300 rounded-md"
              >
                Close
              </button>
              <button 
                onClick={() => window.print()} 
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                <Printer className="w-4 h-4" />
                Print Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
