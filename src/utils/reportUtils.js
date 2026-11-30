/**
 * Kumpulan fungsi utilitas untuk format angka, tanggal, filter periode, dan export CSV
 * pada halaman Laporan SIM Bank Sampah.
 */

export function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(nominal) || 0);
}

export function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr));
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Mengelompokkan berat/jumlah item transaksi berdasarkan satuan (Kg, Liter, Unit)
 * tanpa mencampurkan satuan yang berbeda.
 */
export function groupWeightByUnit(items = []) {
  const totals = {};
  for (const item of items) {
    const unit = item.satuan || 'Kg';
    const val = Number(item.berat) || 0;
    totals[unit] = Number(((totals[unit] || 0) + val).toFixed(2));
  }
  return totals;
}

export function formatWeightMap(unitMap) {
  const entries = Object.entries(unitMap || {}).filter(([, val]) => val > 0);
  if (entries.length === 0) return '0 Kg';
  return entries
    .map(
      ([unit, val]) =>
        `${val.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ${unit}`,
    )
    .join(' + ');
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Menghitung rentang tanggal (startDate, endDate) dan label periode berdasarkan preset.
 */
export function getPeriodRange(preset, customStart = '', customEnd = '') {
  const now = new Date();
  const today = toIsoDate(now);

  switch (preset) {
    case 'today':
      return {
        startDate: today,
        endDate: today,
        label: `Hari Ini (${formatTanggal(today)})`,
        fileSuffix: today.slice(0, 7),
      };

    case '7days': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      const startStr = toIsoDate(start);
      return {
        startDate: startStr,
        endDate: today,
        label: `7 Hari Terakhir (${formatTanggal(startStr)} - ${formatTanggal(today)})`,
        fileSuffix: today.slice(0, 7),
      };
    }

    case 'this_month': {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const startStr = toIsoDate(firstDay);
      const endStr = toIsoDate(lastDay);
      return {
        startDate: startStr,
        endDate: endStr,
        label: new Intl.DateTimeFormat('id-ID', {
          month: 'long',
          year: 'numeric',
        }).format(firstDay),
        fileSuffix: startStr.slice(0, 7),
      };
    }

    case 'last_month': {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
      const startStr = toIsoDate(firstDay);
      const endStr = toIsoDate(lastDay);
      return {
        startDate: startStr,
        endDate: endStr,
        label: new Intl.DateTimeFormat('id-ID', {
          month: 'long',
          year: 'numeric',
        }).format(firstDay),
        fileSuffix: startStr.slice(0, 7),
      };
    }

    case 'this_year': {
      const year = now.getFullYear();
      return {
        startDate: `${year}-01-01`,
        endDate: `${year}-12-31`,
        label: `Tahun ${year}`,
        fileSuffix: String(year),
      };
    }

    case 'custom': {
      const labelStart = customStart ? formatTanggal(customStart) : 'Awal';
      const labelEnd = customEnd ? formatTanggal(customEnd) : 'Sekarang';
      return {
        startDate: customStart,
        endDate: customEnd,
        label: `Custom (${labelStart} - ${labelEnd})`,
        fileSuffix: (customStart || today).slice(0, 7),
      };
    }

    default:
      return {
        startDate: '',
        endDate: '',
        label: 'Semua Periode',
        fileSuffix: today.slice(0, 7),
      };
  }
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

/**
 * Mengunduh data array menjadi file CSV yang kompatibel dengan Excel (UTF-8 BOM).
 */
export function exportToCsv(filename, headers, rows) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
