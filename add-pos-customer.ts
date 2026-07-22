import fs from 'fs';

let content = fs.readFileSync('src/pages/POS.tsx', 'utf-8');

const customerState = `
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
`;
content = content.replace("  const [showScanner, setShowScanner] = useState(false);", "  const [showScanner, setShowScanner] = useState(false);" + customerState);

const loadCustomers = `
  const loadInitialData = async () => {
    try {
      const [shopsData, productsData, customersData] = await Promise.all([
        apiFetch('/api/shops'),
        apiFetch('/api/products'),
        apiFetch('/api/customers')
      ]);
      setShops(shopsData);
      if (shopsData.length === 1) {
        setShopId(shopsData[0].id);
      }
      setProducts(productsData);
      setCustomers(customersData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };
`;
content = content.replace(/const loadInitialData = async \(\) => \{[\s\S]*?setLoading\(false\);\n    \}\n  \};/, loadCustomers.trim());

const customerDropdown = `
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6 flex-1 flex flex-col min-h-0">
          <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Current Order</h2>
            <div className="flex items-center gap-2">
               <select 
                 className="text-sm border-gray-300 rounded-lg py-1 pl-2 pr-8 focus:ring-blue-500 focus:border-blue-500"
                 value={selectedCustomerId || ''}
                 onChange={(e) => setSelectedCustomerId(e.target.value ? Number(e.target.value) : null)}
               >
                 <option value="">Select Customer (Optional)</option>
                 {customers.map(c => (
                   <option key={c.id} value={c.id}>{c.name} ({c.phone || c.email || 'No contact'})</option>
                 ))}
               </select>
            </div>
          </div>
`;

content = content.replace(/<div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6 flex-1 flex flex-col min-h-0">\s*<div className="p-4 border-b border-gray-200 bg-gray-50">\s*<h2 className="font-semibold text-gray-900">Current Order<\/h2>\s*<\/div>/, customerDropdown.trim());

const checkoutUpdate = `
          shopId,
          customerId: selectedCustomerId,
`;
content = content.replace("shopId,", checkoutUpdate.trim());

fs.writeFileSync('src/pages/POS.tsx', content);
