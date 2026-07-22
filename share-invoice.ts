import fs from 'fs';

let content = fs.readFileSync('src/pages/Invoices.tsx', 'utf-8');

// import Share2
content = content.replace("import { FileText, Eye, Printer, X } from 'lucide-react';", "import { FileText, Eye, Printer, X, Share2 } from 'lucide-react';");

const handleShare = `
  const handleShare = async () => {
    if (navigator.share && selectedInvoice) {
      try {
        await navigator.share({
          title: \`Invoice \${selectedInvoice.invoiceNumber}\`,
          text: \`Thank you for your purchase! Total: $\${selectedInvoice.totalAmount}. Invoice Ref: \${selectedInvoice.invoiceNumber}\`,
        });
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      alert("Sharing is not supported on this device/browser.");
    }
  };

  const handlePrint = () => {
    window.print();
  };
`;
content = content.replace(/const handlePrint = \(\) => \{\s*window\.print\(\);\s*\};/m, handleShare.trim());

const buttons = `
              <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
                <button 
                  onClick={handleShare}
                  className="flex-1 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
                <button 
                  onClick={handlePrint}
                  className="flex-1 bg-gray-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Print Invoice
                </button>
              </div>
`;

content = content.replace(/<div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-end gap-3">\s*<button\s*onClick=\{handlePrint\}\s*className="bg-gray-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"\s*>\s*<Printer className="w-4 h-4" \/>\s*Print Invoice\s*<\/button>\s*<\/div>/m, buttons.trim());

// Print invoice CSS classes
const invoiceModal = `<div id="printable-invoice" className="p-8">`;
content = content.replace(/<div className="p-8">/m, invoiceModal);

fs.writeFileSync('src/pages/Invoices.tsx', content);
