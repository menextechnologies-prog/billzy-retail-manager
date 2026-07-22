import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import { Users, Search, Plus, UserCircle, Receipt, Star, CreditCard, ChevronDown, ChevronUp, X } from 'lucide-react';
import { format } from 'date-fns';

export function Customers() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [saving, setSaving] = useState(false);

  const [expandedCustomerId, setExpandedCustomerId] = useState<number | null>(null);
  const [customerHistory, setCustomerHistory] = useState<Record<number, any[]>>({});
  const [historyLoading, setHistoryLoading] = useState<Record<number, boolean>>({});

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await apiFetch('/api/customers');
      setCustomers(data);
    } catch (e) {
      console.error('Failed to load customers', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const added = await apiFetch('/api/customers', {
        method: 'POST',
        body: JSON.stringify(newCustomer)
      });
      setCustomers([added, ...customers]);
      setShowAddModal(false);
      setNewCustomer({ name: '', phone: '', email: '' });
    } catch (e) {
      console.error('Failed to add customer', e);
      alert('Failed to add customer');
    } finally {
      setSaving(false);
    }
  };

  const toggleCustomerExpansion = async (customerId: number) => {
    if (expandedCustomerId === customerId) {
      setExpandedCustomerId(null);
      return;
    }

    setExpandedCustomerId(customerId);

    if (!customerHistory[customerId]) {
      setHistoryLoading(prev => ({ ...prev, [customerId]: true }));
      try {
        const history = await apiFetch(`/api/customers/${customerId}/history`);
        setCustomerHistory(prev => ({ ...prev, [customerId]: history }));
      } catch (e) {
        console.error('Failed to load history', e);
      } finally {
        setHistoryLoading(prev => ({ ...prev, [customerId]: false }));
      }
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone && c.phone.includes(searchQuery)) ||
    (c.email && c.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-500">Manage your customers and loyalty programs</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 font-medium"
        >
          <Plus className="w-5 h-5" />
          Add Customer
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <div className="relative max-w-md">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search customers by name, phone or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading customers...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-sm font-medium text-gray-500 uppercase tracking-wider">
                  <th className="p-4">Customer</th>
                  <th className="p-4">Contact</th>
                  <th className="p-4">Loyalty Points</th>
                  <th className="p-4">Ledger Balance</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((customer) => (
                    <React.Fragment key={customer.id}>
                      <tr className="hover:bg-gray-50 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-full">
                              <UserCircle className="w-6 h-6" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900">{customer.name}</p>
                              <p className="text-xs text-gray-500">Added {format(new Date(customer.createdAt), 'MMM d, yyyy')}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="text-sm text-gray-900">{customer.phone || 'N/A'}</p>
                          <p className="text-sm text-gray-500">{customer.email || 'N/A'}</p>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 text-amber-600 font-medium">
                            <Star className="w-4 h-4 fill-amber-600" />
                            {customer.loyaltyPoints}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1 text-gray-900">
                            <CreditCard className="w-4 h-4 text-gray-400" />
                            \${Number(customer.ledgerBalance).toFixed(2)}
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => toggleCustomerExpansion(customer.id)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1 justify-end w-full"
                          >
                            History {expandedCustomerId === customer.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                      {expandedCustomerId === customer.id && (
                        <tr className="bg-gray-50/50">
                          <td colSpan={5} className="p-0 border-b border-gray-200">
                            <div className="p-6">
                              <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                                <Receipt className="w-5 h-5 text-gray-500" />
                                Purchase History
                              </h4>
                              {historyLoading[customer.id] ? (
                                <p className="text-sm text-gray-500">Loading history...</p>
                              ) : customerHistory[customer.id] && customerHistory[customer.id].length > 0 ? (
                                <div className="grid gap-3">
                                  {customerHistory[customer.id].map(inv => (
                                    <div key={inv.id} className="bg-white p-4 rounded-lg border border-gray-200 flex justify-between items-center shadow-sm">
                                      <div>
                                        <p className="font-medium text-gray-900">{inv.invoiceNumber}</p>
                                        <p className="text-sm text-gray-500">{format(new Date(inv.createdAt), 'PP p')} • {inv.shopName}</p>
                                      </div>
                                      <div className="text-right">
                                        <p className="font-bold text-gray-900">\${Number(inv.totalAmount).toFixed(2)}</p>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 mt-1">
                                          {inv.status}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-sm text-gray-500 italic bg-white p-4 rounded-lg border border-gray-200">No purchase history found for this customer.</p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-500">
                      No customers found. Try a different search or add a new customer.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900">Add New Customer</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={newCustomer.phone}
                  onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+1 (555) 000-0000"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={newCustomer.email}
                  onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="john@example.com"
                />
              </div>
              
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
