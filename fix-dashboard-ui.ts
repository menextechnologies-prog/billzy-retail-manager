import fs from 'fs';

let content = fs.readFileSync('src/pages/Dashboard.tsx', 'utf-8');

const allTimeRevenueBlock = `
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
              <div className="p-4 bg-purple-50 rounded-xl text-purple-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">All Time Revenue</p>
                <p className="text-2xl font-bold text-gray-900">\${stats.allTimeSales?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
`;

const totalExpensesBlock = `
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
              <div className="p-4 bg-red-50 rounded-xl text-red-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Total Expenses</p>
                <p className="text-2xl font-bold text-gray-900">\${stats.totalExpenses?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
`;

content = content.replace(allTimeRevenueBlock.trim(), totalExpensesBlock.trim());

// If it fails, try with a regex
if (content.indexOf("Total Expenses") === -1) {
  content = content.replace(/<div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">\s*<div className="p-4 bg-purple-50 rounded-xl text-purple-600">\s*<TrendingUp className="w-6 h-6" \/>\s*<\/div>\s*<div>\s*<p className="text-sm font-medium text-gray-500">All Time Revenue<\/p>\s*<p className="text-2xl font-bold text-gray-900">\$\{stats\.allTimeSales\?\.toFixed\(2\) \|\| '0\.00'\}<\/p>\s*<\/div>\s*<\/div>/, totalExpensesBlock.trim());
}

fs.writeFileSync('src/pages/Dashboard.tsx', content);
