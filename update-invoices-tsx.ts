import fs from 'fs';

let content = fs.readFileSync('src/pages/Invoices.tsx', 'utf-8');

content = content.replace("cashierEmail: string;", "cashierEmail: string;\n  customerName?: string;");

content = content.replace(/<th className="p-4">Invoice<\/th>/, '<th className="p-4">Invoice</th>\n                  <th className="p-4">Customer</th>');

content = content.replace(
  /<td className="p-4">\s*<p className="text-sm text-gray-500">Shop: \{invoice\.shopName\}<\/p>\s*<\/td>/, 
  `<td className="p-4">\n                          <p className="text-sm text-gray-500">Shop: {invoice.shopName}</p>\n                        </td>\n                        <td className="p-4 text-sm text-gray-900">{invoice.customerName || 'Walk-in'}</td>`
);

content = content.replace(
  /<div className="flex justify-between items-center mb-6">/,
  `<div className="flex justify-between items-center mb-6">\n                <div>\n                  <p className="text-sm text-gray-500 mb-1">Customer</p>\n                  <p className="font-medium text-gray-900">{selectedInvoice.customerName || 'Walk-in Customer'}</p>\n                </div>`
);

fs.writeFileSync('src/pages/Invoices.tsx', content);
