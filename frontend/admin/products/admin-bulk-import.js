(function () {
  'use strict';

  const MAX_ROWS = 5000;
  const BATCH_SIZE = 25;

  const TEMPLATE_COLUMNS = [
    { key: 'SKU', required: false, note: 'Optional unique SKU. If SKU matches an existing product, that product is updated instead of duplicated.' },
    { key: 'Product Name (EN)', required: true, note: 'MANDATORY for new products. English product title.' },
    { key: 'Product Name (AR)', required: false, note: 'Optional Arabic product title.' },
    { key: 'Category', required: true, note: 'MANDATORY for new products. Must match store category (e.g. Mobile Accessories, Laptops & PCs).' },
    { key: 'Subcategory', required: false, note: 'Optional subcategory name (e.g. Power Banks).' },
    { key: 'Brand', required: false, note: 'Optional brand name (e.g. Anker, Lenovo, ASUS).' },
    { key: 'Price (QAR)', required: true, note: 'MANDATORY. Selling price in QAR (number > 0).' },
    { key: 'Old Price (QAR)', required: false, note: 'Optional regular/original price before discount. If higher than Price, product is marked as On Sale.' },
    { key: 'Stock Quantity', required: true, note: 'MANDATORY. Available stock count (integer >= 0).' },
    { key: 'Colour', required: false, note: 'Optional colour name (e.g. Midnight Black).' },
    { key: 'Status (Active/Hidden)', required: false, note: 'Optional: Active or Hidden (defaults to Active).' },
    { key: 'Short Description (EN)', required: false, note: 'Optional short summary shown near price.' },
    { key: 'Short Description (AR)', required: false, note: 'Optional Arabic short summary.' },
    { key: 'Full Description (EN)', required: false, note: 'Optional full product description.' },
    { key: 'Full Description (AR)', required: false, note: 'Optional Arabic full description.' },
    { key: 'Specifications', required: false, note: 'Optional specs separated by | (e.g. Capacity: 20000mAh | Output: 65W USB-C).' },
    { key: "What's in the Box (EN)", required: false, note: 'Optional box contents in English.' },
    { key: "What's in the Box (AR)", required: false, note: 'Optional box contents in Arabic.' },
    { key: 'Warranty', required: false, note: 'Optional warranty text (e.g. 1 Year Official Warranty).' },
    { key: 'Compatibility', required: false, note: 'Optional comma-separated tags (e.g. iPhone, Samsung, USB-C).' },
    { key: 'Featured (Yes/No)', required: false, note: 'Optional: Yes or No (defaults to No).' },
    { key: 'Liked (Yes/No)', required: false, note: 'Optional: Yes or No (defaults to No).' },
    { key: 'Offer Title', required: false, note: 'Optional special deal title (e.g. Ramadan Deal).' },
    { key: 'Offer Badge', required: false, note: 'Optional badge tag (e.g. EXTRA 15% OFF).' },
    { key: 'SEO Title', required: false, note: 'Optional meta title (defaults to Product Name).' },
    { key: 'Meta Description', required: false, note: 'Optional SEO meta description.' },
    { key: 'URL Slug', required: false, note: 'Optional URL slug (auto-generated from Product Name if empty).' },
    { key: 'Image URLs', required: false, note: 'Leave EMPTY — add product images later by editing each product in Admin (or paste comma-separated HTTPS URLs).' },
  ];

  const EXAMPLE_ROWS = [
    {
      'SKU': 'ANK-PB-20000-BLK',
      'Product Name (EN)': 'Anker 325 Power Bank 20000mAh',
      'Product Name (AR)': 'أنكر باور بانك 20000 مللي أمبير',
      'Category': 'Mobile Accessories',
      'Subcategory': 'Power Banks',
      'Brand': 'Anker',
      'Price (QAR)': 149,
      'Old Price (QAR)': 189,
      'Stock Quantity': 25,
      'Colour': 'Midnight Black',
      'Status (Active/Hidden)': 'Active',
      'Short Description (EN)': 'High-capacity 20000mAh portable charger with dual USB output.',
      'Short Description (AR)': 'شاحن محمول بسعة 20000 مللي أمبير مع منفذين USB.',
      'Full Description (EN)': 'Charge smartphones and tablets multiple times with PowerIQ fast charging technology and MultiProtect safety.',
      'Full Description (AR)': 'اشحن الهواتف والأجهزة اللوحية عدة مرات بتقنية الشحن السريع.',
      'Specifications': 'Capacity: 20000mAh | Ports: USB-C + USB-A | Output: 15W',
      "What's in the Box (EN)": '1x Anker 325 Power Bank, 1x USB-C Cable, 1x Guide',
      "What's in the Box (AR)": 'شاحن أنكر، كابل USB-C، دليل المستخدم',
      'Warranty': '18 Months Warranty',
      'Compatibility': 'iPhone, Samsung, iPad, USB-C',
      'Featured (Yes/No)': 'No',
      'Liked (Yes/No)': 'No',
      'Offer Title': 'Flash Deal',
      'Offer Badge': '21% OFF',
      'SEO Title': 'Buy Anker 325 Power Bank 20000mAh in Qatar | M.SHOP',
      'Meta Description': 'Genuine Anker 20000mAh power bank with fast delivery across Qatar.',
      'URL Slug': 'anker-325-power-bank-20000mah',
      'Image URLs': '',
    },
    {
      'SKU': 'LOG-MX-M3S-GRY',
      'Product Name (EN)': 'Logitech MX Master 3S Wireless Mouse',
      'Product Name (AR)': 'ماوس لاسلكي لوجيتك MX Master 3S',
      'Category': 'Computer Accessories',
      'Subcategory': 'Mice & Keyboards',
      'Brand': 'Logitech',
      'Price (QAR)': 389,
      'Old Price (QAR)': '',
      'Stock Quantity': 12,
      'Colour': 'Graphite',
      'Status (Active/Hidden)': 'Active',
      'Short Description (EN)': '8000 DPI quiet-click wireless productivity mouse with MagSpeed scroll.',
      'Short Description (AR)': 'ماوس لاسلكي احترافي بدقة 8000 DPI ونقرات هادئة.',
      'Full Description (EN)': 'Ergonomic wireless mouse with ultra-fast MagSpeed electromagnetic scrolling and multi-device Flow support.',
      'Full Description (AR)': 'تصميم مريح مع عجلة تمرير سريعة ودعم التوصيل بعدة أجهزة.',
      'Specifications': 'Sensor: 8000 DPI | Connectivity: Bluetooth & Logi Bolt | Battery: 70 Days',
      "What's in the Box (EN)": '1x MX Master 3S Mouse, 1x Logi Bolt Receiver, 1x USB-C Cable',
      "What's in the Box (AR)": 'ماوس، مستقبل لاسلكي، كابل شحن USB-C',
      'Warranty': '1 Year Brand Warranty',
      'Compatibility': 'Windows, macOS, Linux, iPadOS',
      'Featured (Yes/No)': 'Yes',
      'Liked (Yes/No)': 'No',
      'Offer Title': '',
      'Offer Badge': '',
      'SEO Title': 'Logitech MX Master 3S Wireless Mouse Qatar | M.SHOP',
      'Meta Description': 'Shop Logitech MX Master 3S wireless mouse at M.SHOP Qatar.',
      'URL Slug': 'logitech-mx-master-3s-wireless-mouse',
      'Image URLs': '',
    },
  ];

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseCsvFallback(text) {
    const rows = [];
    let currentRow = [];
    let currentVal = '';
    let inQuotes = false;
    const clean = String(text || '').replace(/^\uFEFF/, '');

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentVal += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentVal += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          currentRow.push(currentVal);
          currentVal = '';
        } else if (ch === '\r' && next === '\n') {
          currentRow.push(currentVal);
          rows.push(currentRow);
          currentRow = [];
          currentVal = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          currentRow.push(currentVal);
          rows.push(currentRow);
          currentRow = [];
          currentVal = '';
        } else {
          currentVal += ch;
        }
      }
    }
    if (currentVal.length > 0 || currentRow.length > 0) {
      currentRow.push(currentVal);
      rows.push(currentRow);
    }
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => String(h || '').trim());
    return rows.slice(1).map((r) => {
      const obj = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = r[idx] !== undefined ? String(r[idx]).trim() : '';
      });
      return obj;
    });
  }

  function getField(row, keys) {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
        return String(row[k]).trim();
      }
    }
    return '';
  }

  function isRowCompletelyEmpty(row) {
    return Object.values(row || {}).every((v) => String(v ?? '').trim() === '');
  }

  function validateRow(rawRow, rowNumber) {
    const sku = getField(rawRow, ['SKU', 'sku']);
    const name = getField(rawRow, ['Product Name (EN)', 'Product Name', 'name', 'name_en']);
    const category = getField(rawRow, ['Category', 'category']);
    const slug = getField(rawRow, ['URL Slug', 'URL slug', 'slug']);
    const rawPrice = getField(rawRow, ['Price (QAR)', 'Price', 'price']);
    const rawOldPrice = getField(rawRow, ['Old Price (QAR)', 'Old Price (optional)', 'old_price', 'original_price']);
    const rawStock = getField(rawRow, ['Stock Quantity', 'stock', 'stock_count']);

    const errors = [];
    const isUpdateCandidate = Boolean(sku || slug);

    if (!name && !isUpdateCandidate) {
      errors.push('Missing mandatory "Product Name (EN)"');
    }
    if (!category && !isUpdateCandidate) {
      errors.push('Missing mandatory "Category"');
    } else if (name && !category) {
      errors.push('Missing mandatory "Category"');
    }

    const priceNum = rawPrice !== '' ? Number(rawPrice) : NaN;
    if (rawPrice === '') {
      errors.push('Missing mandatory "Price (QAR)"');
    } else if (Number.isNaN(priceNum) || priceNum <= 0) {
      errors.push(`Invalid "Price (QAR)" (${rawPrice})`);
    }

    const stockNum = rawStock !== '' ? Number(rawStock) : NaN;
    if (rawStock === '') {
      errors.push('Missing mandatory "Stock Quantity"');
    } else if (Number.isNaN(stockNum) || !Number.isInteger(stockNum) || stockNum < 0) {
      errors.push(`Invalid "Stock Quantity" (${rawStock})`);
    }

    if (rawOldPrice !== '') {
      const oldNum = Number(rawOldPrice);
      if (Number.isNaN(oldNum) || oldNum < 0) {
        errors.push(`Invalid "Old Price (QAR)" (${rawOldPrice})`);
      }
    }

    const payload = { ...rawRow, __row: rowNumber };
    return {
      rowNumber,
      sku,
      name,
      category,
      price: rawPrice,
      stock: rawStock,
      errors,
      isValid: errors.length === 0,
      payload,
    };
  }

  window.AdminBulkImport = {
    MAX_ROWS,
    BATCH_SIZE,
    rows: [],
    filterMode: 'all', // 'all' | 'errors' | 'valid'
    resultFilter: 'all', // 'all' | 'failed' | 'success'
    isImporting: false,
    importResults: [],
    importSummary: { total: 0, created: 0, updated: 0, failed: 0 },
    fileName: '',

    openModal() {
      this.resetState();
      const modal = document.getElementById('bulk-import-modal');
      if (modal) modal.classList.remove('hidden');
    },

    closeModal() {
      if (this.isImporting) {
        AdminApp.toast('Bulk import is in progress. Please wait until the current queue finishes.', 'warning');
        return;
      }
      const modal = document.getElementById('bulk-import-modal');
      if (modal) modal.classList.add('hidden');
    },

    resetState() {
      this.rows = [];
      this.filterMode = 'all';
      this.resultFilter = 'all';
      this.isImporting = false;
      this.importResults = [];
      this.importSummary = { total: 0, created: 0, updated: 0, failed: 0 };
      this.fileName = '';

      const input = document.getElementById('bulk-import-file-input');
      if (input) input.value = '';
      this.showStep('upload');
      this.setBanner('');
    },

    showStep(step) {
      ['upload', 'preview', 'progress', 'results'].forEach((s) => {
        const el = document.getElementById(`bulk-step-${s}`);
        if (el) el.classList.toggle('hidden', s !== step);
      });
      const startBtn = document.getElementById('bulk-start-import-btn');
      if (startBtn) startBtn.classList.toggle('hidden', step !== 'preview');
    },

    setBanner(message, type = 'error') {
      const el = document.getElementById('bulk-import-banner');
      if (!el) return;
      if (!message) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
      }
      const cls = type === 'error'
        ? 'bg-rose-50 border-rose-200 text-rose-800'
        : type === 'warning'
          ? 'bg-amber-50 border-amber-200 text-amber-800'
          : 'bg-emerald-50 border-emerald-200 text-emerald-800';
      el.className = `p-3 rounded-xl border text-xs font-semibold ${cls}`;
      el.innerHTML = esc(message);
      el.classList.remove('hidden');
    },

    downloadTemplate(format) {
      const headers = TEMPLATE_COLUMNS.map((c) => c.key);

      if (format === 'xlsx') {
        if (typeof window.XLSX === 'undefined') {
          AdminApp.toast('Excel library is still loading. Downloading CSV template instead.', 'info');
          this.downloadTemplate('csv');
          return;
        }
        const wb = window.XLSX.utils.book_new();
        const wsProducts = window.XLSX.utils.json_to_sheet(EXAMPLE_ROWS, { header: headers });
        wsProducts['!cols'] = headers.map((h) => ({ wch: Math.max(h.length + 4, 22) }));
        window.XLSX.utils.book_append_sheet(wb, wsProducts, 'Products');

        const guideRows = TEMPLATE_COLUMNS.map((c) => ({
          'Column Header': c.key,
          'Requirement': c.required ? 'MANDATORY' : 'Optional',
          'Instructions & Format': c.note,
        }));
        const wsGuide = window.XLSX.utils.json_to_sheet(guideRows);
        wsGuide['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 75 }];
        window.XLSX.utils.book_append_sheet(wb, wsGuide, 'Field Guide');

        window.XLSX.writeFile(wb, 'marjaah-products-import-template.xlsx');
        AdminApp.toast('Downloaded Excel (.xlsx) example template.', 'success');
        return;
      }

      // CSV download with UTF-8 BOM for Arabic Excel compatibility
      const escapeCsv = (val) => {
        const str = String(val ?? '');
        if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
        return str;
      };
      const lines = [
        headers.map(escapeCsv).join(','),
        ...EXAMPLE_ROWS.map((row) => headers.map((h) => escapeCsv(row[h] ?? '')).join(',')),
      ];
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marjaah-products-import-template.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      AdminApp.toast('Downloaded CSV example template.', 'success');
    },

    onDropZoneClick() {
      const input = document.getElementById('bulk-import-file-input');
      if (input) input.click();
    },

    onDragOver(e) {
      e.preventDefault();
      const zone = document.getElementById('bulk-drop-zone');
      if (zone) zone.classList.add('border-primary', 'bg-primary/5');
    },

    onDragLeave() {
      const zone = document.getElementById('bulk-drop-zone');
      if (zone) zone.classList.remove('border-primary', 'bg-primary/5');
    },

    onDrop(e) {
      e.preventDefault();
      this.onDragLeave();
      const file = e.dataTransfer?.files?.[0];
      if (file) this.processFile(file);
    },

    onFileSelected(e) {
      const file = e.target?.files?.[0];
      if (file) this.processFile(file);
    },

    async processFile(file) {
      this.setBanner('');
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!['csv', 'xlsx', 'xls'].includes(ext)) {
        this.setBanner('Unsupported file format. Please upload a .xlsx, .xls, or .csv file.');
        return;
      }

      this.fileName = file.name;
      let parsedObjects = [];

      try {
        if (ext === 'csv') {
          const text = await file.text();
          if (typeof window.XLSX !== 'undefined') {
            const wb = window.XLSX.read(text, { type: 'string' });
            const firstSheet = wb.SheetNames[0];
            parsedObjects = window.XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
          } else {
            parsedObjects = parseCsvFallback(text);
          }
        } else {
          if (typeof window.XLSX === 'undefined') {
            this.setBanner('Excel parser library is not available. Please check your internet connection or upload a .csv file.');
            return;
          }
          const buffer = await file.arrayBuffer();
          const wb = window.XLSX.read(buffer, { type: 'array' });
          const firstSheet = wb.SheetNames[0];
          parsedObjects = window.XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
        }
      } catch (err) {
        this.setBanner(`Could not read "${file.name}": ${err?.message || 'Invalid spreadsheet file'}`);
        return;
      }

      // Filter completely blank rows while preserving exact spreadsheet row number (row 1 = headers)
      const nonEmpty = [];
      parsedObjects.forEach((raw, idx) => {
        if (!isRowCompletelyEmpty(raw)) {
          nonEmpty.push({ raw, rowNumber: idx + 2 });
        }
      });

      if (nonEmpty.length === 0) {
        this.setBanner('The uploaded file contains 0 product rows. Please fill in at least 1 product row and upload again.');
        return;
      }

      if (nonEmpty.length > MAX_ROWS) {
        this.setBanner(
          `File has ${nonEmpty.length.toLocaleString()} rows, which exceeds the ${MAX_ROWS}-product limit per upload to prevent browser freeze and server timeouts. Please split your file into batches of up to ${MAX_ROWS} products.`
        );
        return;
      }

      this.rows = nonEmpty.map((entry) => validateRow(entry.raw, entry.rowNumber));
      this.filterMode = this.rows.some((r) => !r.isValid) ? 'errors' : 'all';
      this.showStep('preview');
      this.renderPreview();
    },

    setFilter(mode) {
      this.filterMode = mode;
      this.renderPreview();
    },

    deletePreviewRow(rowNumber) {
      this.rows = this.rows.filter((r) => r.rowNumber !== rowNumber);
      if (this.rows.length === 0) {
        this.resetState();
        this.setBanner('All rows were removed. Upload a file to continue.', 'warning');
        return;
      }
      this.renderPreview();
    },

    removeAllInvalidRows() {
      const before = this.rows.length;
      this.rows = this.rows.filter((r) => r.isValid);
      const removed = before - this.rows.length;
      if (this.rows.length === 0) {
        this.resetState();
        this.setBanner(`Removed ${removed} invalid row(s). No valid rows remain — fix your file and upload again.`, 'warning');
        return;
      }
      this.filterMode = 'all';
      AdminApp.toast(`Removed ${removed} invalid row(s).`, 'info');
      this.renderPreview();
    },

    renderPreview() {
      const total = this.rows.length;
      const invalidCount = this.rows.filter((r) => !r.isValid).length;
      const validCount = total - invalidCount;

      const fileEl = document.getElementById('bulk-preview-filename');
      const totalEl = document.getElementById('bulk-count-total');
      const validEl = document.getElementById('bulk-count-valid');
      const invalidEl = document.getElementById('bulk-count-errors');
      const removeInvalidBtn = document.getElementById('bulk-remove-invalid-btn');
      const startBtn = document.getElementById('bulk-start-import-btn');
      const startLabel = document.getElementById('bulk-start-import-label');

      if (fileEl) fileEl.textContent = `${this.fileName} (${total} rows)`;
      if (totalEl) totalEl.textContent = String(total);
      if (validEl) validEl.textContent = String(validCount);
      if (invalidEl) invalidEl.textContent = String(invalidCount);
      if (removeInvalidBtn) removeInvalidBtn.classList.toggle('hidden', invalidCount === 0);

      ['all', 'errors', 'valid'].forEach((m) => {
        const tab = document.getElementById(`bulk-tab-${m}`);
        if (tab) {
          tab.className = m === this.filterMode
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white shadow-xs cursor-pointer'
            : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer';
        }
      });

      if (invalidCount > 0) {
        this.setBanner(
          `${invalidCount} row(s) are missing mandatory fields or contain invalid values. Fix those rows in your CSV/Excel and re-upload, or delete the invalid row(s) below before importing.`,
          'error'
        );
        if (startBtn) {
          startBtn.disabled = true;
          startBtn.classList.add('opacity-50', 'cursor-not-allowed');
        }
      } else {
        this.setBanner('');
        if (startBtn) {
          startBtn.disabled = validCount === 0;
          startBtn.classList.toggle('opacity-50', validCount === 0);
          startBtn.classList.toggle('cursor-not-allowed', validCount === 0);
        }
      }

      if (startLabel) {
        startLabel.textContent = `Import ${validCount} Valid Product${validCount === 1 ? '' : 's'}`;
      }

      const filtered = this.rows.filter((r) => {
        if (this.filterMode === 'errors') return !r.isValid;
        if (this.filterMode === 'valid') return r.isValid;
        return true;
      });

      const tbody = document.getElementById('bulk-preview-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-xs text-slate-500">No rows in this filter view.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map((r) => `
        <tr class="border-b border-slate-200 ${r.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/70'} text-xs">
          <td class="py-2.5 px-3 font-mono font-bold text-slate-500 whitespace-nowrap">#${r.rowNumber}</td>
          <td class="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">${r.sku ? esc(r.sku) : '<span class="text-slate-400">—</span>'}</td>
          <td class="py-2.5 px-3 font-semibold text-slate-900 min-w-[180px] max-w-[260px] truncate" title="${esc(r.name)}">${r.name ? esc(r.name) : '<span class="text-rose-600 italic">Missing Name</span>'}</td>
          <td class="py-2.5 px-3 text-slate-700 whitespace-nowrap">${r.category ? esc(r.category) : '<span class="text-rose-600 italic">Missing</span>'}</td>
          <td class="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">${r.price !== '' ? esc(r.price) + ' QAR' : '<span class="text-rose-600 italic">Missing</span>'}</td>
          <td class="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">${r.stock !== '' ? esc(r.stock) : '<span class="text-rose-600 italic">Missing</span>'}</td>
          <td class="py-2.5 px-3 min-w-[220px]">
            ${r.isValid
              ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Valid Ready</span>'
              : `<div class="space-y-0.5">${r.errors.map((err) => `<p class="text-[11px] font-semibold text-rose-700 leading-snug">&bull; ${esc(err)}</p>`).join('')}</div>`
            }
          </td>
          <td class="py-2.5 px-3 text-right whitespace-nowrap">
            <button type="button" onclick="AdminBulkImport.deletePreviewRow(${r.rowNumber})" title="Remove row #${r.rowNumber}" class="px-2 py-1 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-[11px] font-bold transition cursor-pointer">
              Delete
            </button>
          </td>
        </tr>
      `).join('');
    },

    async startImport() {
      if (this.isImporting) return;
      const invalidCount = this.rows.filter((r) => !r.isValid).length;
      if (invalidCount > 0) {
        AdminApp.toast('Please fix or delete all invalid rows before importing.', 'error');
        return;
      }

      const validRows = this.rows.filter((r) => r.isValid);
      if (validRows.length === 0) return;

      this.isImporting = true;
      this.setBanner('');
      this.importResults = [];
      this.importSummary = { total: validRows.length, created: 0, updated: 0, failed: 0 };
      this.showStep('progress');

      const totalBatches = Math.ceil(validRows.length / BATCH_SIZE);
      let processed = 0;

      const updateProgressUI = (batchIdx, label) => {
        const pct = Math.min(100, Math.round((processed / validRows.length) * 100));
        const bar = document.getElementById('bulk-progress-bar');
        const pctEl = document.getElementById('bulk-progress-pct');
        const statusEl = document.getElementById('bulk-progress-status');
        const countsEl = document.getElementById('bulk-progress-counts');

        if (bar) bar.style.width = `${pct}%`;
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (statusEl) statusEl.textContent = label || `Processing batch ${batchIdx + 1} of ${totalBatches}...`;
        if (countsEl) {
          countsEl.textContent = `Processed ${processed} / ${validRows.length} • Created: ${this.importSummary.created} • Updated: ${this.importSummary.updated} • Failed: ${this.importSummary.failed}`;
        }
      };

      updateProgressUI(0, `Queued ${validRows.length} products across ${totalBatches} batch(es)...`);

      for (let b = 0; b < totalBatches; b++) {
        const start = b * BATCH_SIZE;
        const chunk = validRows.slice(start, start + BATCH_SIZE);
        updateProgressUI(b, `Uploading batch ${b + 1} of ${totalBatches} (Rows ${chunk[0].rowNumber}–${chunk[chunk.length - 1].rowNumber})...`);

        try {
          const res = await AdminApp.api('/api/products/bulk', {
            method: 'POST',
            body: JSON.stringify({ products: chunk.map((r) => r.payload) }),
          });

          this.importSummary.created += Number(res?.created || 0);
          this.importSummary.updated += Number(res?.updated || 0);
          this.importSummary.failed += Number(res?.failed || 0);

          if (Array.isArray(res?.results) && res.results.length > 0) {
            this.importResults.push(...res.results);
          } else {
            chunk.forEach((r) => {
              const errObj = Array.isArray(res?.errors) ? res.errors.find((e) => e.row === r.rowNumber) : null;
              this.importResults.push({
                row: r.rowNumber,
                sku: r.sku,
                name: r.name,
                action: errObj ? 'failed' : 'created',
                error: errObj?.error,
              });
            });
          }
        } catch (err) {
          this.importSummary.failed += chunk.length;
          chunk.forEach((r) => {
            this.importResults.push({
              row: r.rowNumber,
              sku: r.sku,
              name: r.name,
              action: 'failed',
              error: err?.message || 'Network or server error during batch upload',
            });
          });
        }

        processed += chunk.length;
        updateProgressUI(b, `Completed batch ${b + 1} of ${totalBatches}.`);
        if (b < totalBatches - 1) {
          await new Promise((resolve) => setTimeout(resolve, 80));
        }
      }

      this.isImporting = false;
      this.resultFilter = this.importSummary.failed > 0 ? 'failed' : 'all';
      this.showStep('results');
      this.renderResults();

      if (window.SmartCache && typeof window.SmartCache.invalidate === 'function') {
        window.SmartCache.invalidate('products');
      }
      if (window.AdminProducts && typeof window.AdminProducts.load === 'function') {
        window.AdminProducts.load();
      }
    },

    setResultFilter(mode) {
      this.resultFilter = mode;
      this.renderResults();
    },

    renderResults() {
      const { total, created, updated, failed } = this.importSummary;
      const totalEl = document.getElementById('bulk-res-total');
      const createdEl = document.getElementById('bulk-res-created');
      const updatedEl = document.getElementById('bulk-res-updated');
      const failedEl = document.getElementById('bulk-res-failed');
      const dlFailedBtn = document.getElementById('bulk-download-failed-btn');

      if (totalEl) totalEl.textContent = String(total);
      if (createdEl) createdEl.textContent = String(created);
      if (updatedEl) updatedEl.textContent = String(updated);
      if (failedEl) failedEl.textContent = String(failed);
      if (dlFailedBtn) dlFailedBtn.classList.toggle('hidden', failed === 0);

      ['all', 'failed', 'success'].forEach((m) => {
        const tab = document.getElementById(`bulk-res-tab-${m}`);
        if (tab) {
          tab.className = m === this.resultFilter
            ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white shadow-xs cursor-pointer'
            : 'px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer';
        }
      });

      const filtered = this.importResults.filter((r) => {
        if (this.resultFilter === 'failed') return r.action === 'failed';
        if (this.resultFilter === 'success') return r.action !== 'failed';
        return true;
      });

      const tbody = document.getElementById('bulk-results-tbody');
      if (!tbody) return;

      if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-xs text-slate-500">No rows match this filter.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map((r) => {
        const badge = r.action === 'created'
          ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Created</span>'
          : r.action === 'updated'
            ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">Updated</span>'
            : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">Failed</span>';

        return `
          <tr class="border-b border-slate-200 text-xs ${r.action === 'failed' ? 'bg-rose-50/60' : ''}">
            <td class="py-2.5 px-3 font-mono font-bold text-slate-500 whitespace-nowrap">#${r.row}</td>
            <td class="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">${r.sku ? esc(r.sku) : '<span class="text-slate-400">—</span>'}</td>
            <td class="py-2.5 px-3 font-semibold text-slate-900 max-w-[260px] truncate">${esc(r.name || '—')}</td>
            <td class="py-2.5 px-3 whitespace-nowrap">${badge}</td>
            <td class="py-2.5 px-3 text-xs ${r.action === 'failed' ? 'text-rose-700 font-semibold' : 'text-slate-500'}">${r.error ? esc(r.error) : 'Saved to catalog'}</td>
          </tr>
        `;
      }).join('');
    },

    downloadFailedRows() {
      const failedSet = new Set(this.importResults.filter((r) => r.action === 'failed').map((r) => r.row));
      const failedRawRows = this.rows.filter((r) => failedSet.has(r.rowNumber));
      if (failedRawRows.length === 0) return;

      const headers = [...TEMPLATE_COLUMNS.map((c) => c.key), 'Import Error'];
      const escapeCsv = (val) => {
        const str = String(val ?? '');
        if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
        return str;
      };
      const lines = [
        headers.map(escapeCsv).join(','),
        ...failedRawRows.map((r) => {
          const resItem = this.importResults.find((x) => x.row === r.rowNumber);
          return headers.map((h) => {
            if (h === 'Import Error') return escapeCsv(resItem?.error || 'Failed');
            return escapeCsv(r.payload?.[h] ?? '');
          }).join(',');
        }),
      ];
      const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marjaah-failed-products.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },

    openExportModal(defaultScope = 'all') {
      const modal = document.getElementById('bulk-export-modal');
      if (!modal) return;

      const total = window.AdminProducts?.totalProducts || window.AdminProducts?.products?.length || 0;
      const isAllSelected = Boolean(window.AdminProducts?.selectAllCatalog);
      const selCount = isAllSelected ? total : (window.AdminProducts?.selectedIds?.size || 0);

      const allCountEl = document.getElementById('export-scope-all-count');
      const selCountEl = document.getElementById('export-scope-selected-count');
      const selRadio = document.getElementById('export-scope-selected-radio');
      const selWrap = document.getElementById('export-scope-selected-wrap');

      if (allCountEl) allCountEl.textContent = `${total.toLocaleString()} items`;
      if (selCountEl) selCountEl.textContent = `${selCount.toLocaleString()} selected`;
      if (selRadio) selRadio.disabled = selCount === 0;
      if (selWrap) selWrap.classList.toggle('opacity-50', selCount === 0);

      const targetScope = (defaultScope === 'selected' && selCount > 0) ? 'selected' : 'all';
      const radioToCheck = document.querySelector(`input[name="bulk-export-scope"][value="${targetScope}"]`);
      if (radioToCheck) radioToCheck.checked = true;

      this.setExportBanner('');
      modal.classList.remove('hidden');
    },

    closeExportModal() {
      const modal = document.getElementById('bulk-export-modal');
      if (modal) modal.classList.add('hidden');
    },

    setExportBanner(msg, type = 'error') {
      const el = document.getElementById('bulk-export-status-banner');
      if (!el) return;
      if (!msg) {
        el.classList.add('hidden');
        el.innerHTML = '';
        return;
      }
      const cls = type === 'error'
        ? 'bg-rose-50 border-rose-200 text-rose-800'
        : 'bg-indigo-50 border-indigo-200 text-indigo-800';
      el.className = `p-3 rounded-xl border text-xs font-semibold ${cls}`;
      el.textContent = msg;
      el.classList.remove('hidden');
    },

    mapProductToTemplateRow(p) {
      const clip = (v) => {
        const s = String(v ?? '');
        return s.length > 32000 ? s.slice(0, 32000) : s;
      };
      const isPlaceholder = (url) => !url || String(url).includes('/placeholder.svg');
      const rawImgs = Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []);
      const cleanImgs = [...new Set(rawImgs.map((u) => String(u || '').trim()).filter((u) => u && !isPlaceholder(u)))];

      let specsStr = '';
      if (Array.isArray(p.specifications)) {
        specsStr = p.specifications
          .map((s) => {
            const k = s?.key || s?.label || '';
            const v = s?.value || '';
            return k ? `${k}: ${v}` : '';
          })
          .filter(Boolean)
          .join(' | ');
      } else if (typeof p.specifications === 'string') {
        specsStr = p.specifications;
      }

      const stockVal = p.stock_count !== undefined && p.stock_count !== null ? p.stock_count : (p.stock ?? 0);
      return {
        'SKU': clip(p.sku || ''),
        'Product Name (EN)': clip(p.name || ''),
        'Product Name (AR)': clip(p.name_ar || ''),
        'Category': clip(p.category || ''),
        'Subcategory': clip(p.subcategory || ''),
        'Brand': clip(p.brand || ''),
        'Price (QAR)': p.price !== undefined && p.price !== null ? Number(p.price) : '',
        'Old Price (QAR)': p.original_price !== undefined && p.original_price !== null ? Number(p.original_price) : '',
        'Stock Quantity': stockVal !== '' ? Number(stockVal) : 0,
        'Colour': clip(p.colour || p.color || ''),
        'Status (Active/Hidden)': p.status === 'hidden' ? 'Hidden' : 'Active',
        'Short Description (EN)': clip(p.short_description || ''),
        'Short Description (AR)': clip(p.short_description_ar || ''),
        'Full Description (EN)': clip(p.description || ''),
        'Full Description (AR)': clip(p.description_ar || ''),
        'Specifications': clip(specsStr),
        "What's in the Box (EN)": clip(p.whats_in_box || ''),
        "What's in the Box (AR)": clip(p.whats_in_box_ar || ''),
        'Warranty': clip(p.warranty || ''),
        'Compatibility': clip(p.compatibility || ''),
        'Featured (Yes/No)': (p.is_featured || p.featured) ? 'Yes' : 'No',
        'Liked (Yes/No)': (p.is_favorite || p.is_liked) ? 'Yes' : 'No',
        'Offer Title': clip(p.offer_title || ''),
        'Offer Badge': clip(p.offer_badge || ''),
        'SEO Title': clip(p.seo_title || ''),
        'Meta Description': clip(p.meta_description || ''),
        'URL Slug': clip(p.slug || ''),
        'Image URLs': clip(cleanImgs.join(', ')),
      };
    },

    async fetchExportProducts(scope) {
      const baseParams = new URLSearchParams();
      baseParams.set('includeHidden', 'true');

      const useFilter = scope === 'filtered' || (scope === 'selected' && window.AdminProducts?.selectAllCatalog);
      if (useFilter) {
        const q = (document.getElementById('products-search-input')?.value || '').trim();
        const cat = document.getElementById('products-category-filter')?.value || 'all';
        const sub = document.getElementById('products-subcategory-filter')?.value || 'all';
        const badge = document.getElementById('products-badge-filter')?.value || 'all';
        const status = document.getElementById('products-status-filter')?.value || 'all';
        if (q) baseParams.set('search', q);
        if (cat !== 'all') baseParams.set('category', cat);
        if (sub !== 'all') baseParams.set('subcategory', sub);
        baseParams.set('status', status);
        if (badge === 'featured') baseParams.set('isFeatured', 'true');
        if (badge === 'favorite') baseParams.set('isFavorite', 'true');
        if (badge === 'offer') baseParams.set('isOffer', 'true');
      } else {
        baseParams.set('status', 'all');
      }

      // Paginate in 250-item chunks so Cloud Functions / Hosting never hits HTTP response size limits (500)
      const PAGE_LIMIT = 250;
      const allItems = [];
      let page = 1;
      let totalPages = 1;

      do {
        const params = new URLSearchParams(baseParams.toString());
        params.set('page', String(page));
        params.set('limit', String(PAGE_LIMIT));

        const res = await AdminApp.api(`/api/products?${params.toString()}`);
        const batch = Array.isArray(res) ? res : (res.items || []);
        totalPages = Number(res?.totalPages || 1);
        allItems.push(...batch);

        const totalHint = Number(res?.total || allItems.length);
        this.setExportBanner(`Fetching products from database... (${allItems.length.toLocaleString()} / ${totalHint.toLocaleString()})`, 'info');

        if (batch.length < PAGE_LIMIT) break;
        page++;
      } while (page <= totalPages && page <= 100);

      if (scope === 'selected' && !window.AdminProducts?.selectAllCatalog) {
        const selIds = window.AdminProducts?.selectedIds || new Set();
        return allItems.filter((p) => selIds.has(p.id));
      }
      return allItems;
    },

    async runExport() {
      const btn = document.getElementById('bulk-export-submit-btn');
      const scope = document.querySelector('input[name="bulk-export-scope"]:checked')?.value || 'all';
      const format = document.querySelector('input[name="bulk-export-format"]:checked')?.value || 'xlsx';

      this.setExportBanner('Fetching products from database...', 'info');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Exporting...';
      }

      try {
        const products = await this.fetchExportProducts(scope);
        if (!products || products.length === 0) {
          this.setExportBanner('No products matched the selected export scope.', 'error');
          return;
        }

        const headers = TEMPLATE_COLUMNS.map((c) => c.key);
        const exportRows = products.map((p) => this.mapProductToTemplateRow(p));
        const dateTag = new Date().toISOString().slice(0, 10);

        if (format === 'xlsx') {
          if (typeof window.XLSX === 'undefined') {
            this.setExportBanner('Excel library is still loading. Try CSV or wait a moment.', 'error');
            return;
          }
          const wb = window.XLSX.utils.book_new();
          const ws = window.XLSX.utils.json_to_sheet(exportRows, { header: headers });
          ws['!cols'] = headers.map((h) => ({ wch: Math.max(h.length + 4, 22) }));
          window.XLSX.utils.book_append_sheet(wb, ws, 'Products');

          const guideRows = TEMPLATE_COLUMNS.map((c) => ({
            'Column Header': c.key,
            'Requirement': c.required ? 'MANDATORY' : 'Optional',
            'Instructions & Format': c.note,
          }));
          const wsGuide = window.XLSX.utils.json_to_sheet(guideRows);
          wsGuide['!cols'] = [{ wch: 26 }, { wch: 14 }, { wch: 75 }];
          window.XLSX.utils.book_append_sheet(wb, wsGuide, 'Field Guide');

          window.XLSX.writeFile(wb, `marjaah-products-export-${dateTag}.xlsx`);
        } else {
          const escapeCsv = (val) => {
            const str = String(val ?? '');
            if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
            return str;
          };
          const lines = [
            headers.map(escapeCsv).join(','),
            ...exportRows.map((row) => headers.map((h) => escapeCsv(row[h] ?? '')).join(',')),
          ];
          const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `marjaah-products-export-${dateTag}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }

        AdminApp.toast(`Exported ${exportRows.length.toLocaleString()} product(s) to ${format.toUpperCase()}.`, 'success');
        this.closeExportModal();
      } catch (err) {
        this.setExportBanner(err?.message || 'Failed to export products.', 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Export File';
        }
      }
    },
  };
})();
