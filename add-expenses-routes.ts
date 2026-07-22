import fs from 'fs';

// Layout.tsx
let layoutContent = fs.readFileSync('src/components/Layout.tsx', 'utf-8');
layoutContent = layoutContent.replace("import { Store, LayoutDashboard, Settings, Users, LogOut, Package, ShoppingCart, Menu, X, FileText } from 'lucide-react';", "import { Store, LayoutDashboard, Settings, Users, LogOut, Package, ShoppingCart, Menu, X, FileText, Receipt } from 'lucide-react';");
layoutContent = layoutContent.replace("{ path: '/customers', label: 'Customers', icon: Users },", "{ path: '/customers', label: 'Customers', icon: Users },\n    { path: '/expenses', label: 'Expenses', icon: Receipt },");
fs.writeFileSync('src/components/Layout.tsx', layoutContent);

// App.tsx
let appContent = fs.readFileSync('src/App.tsx', 'utf-8');
appContent = appContent.replace("import { Customers } from './pages/Customers.tsx';", "import { Customers } from './pages/Customers.tsx';\nimport { Expenses } from './pages/Expenses.tsx';");
appContent = appContent.replace("<Route path=\"customers\" element={<Customers />} />", "<Route path=\"customers\" element={<Customers />} />\n            <Route path=\"expenses\" element={<Expenses />} />");
fs.writeFileSync('src/App.tsx', appContent);
