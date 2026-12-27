import { GradingBand } from '../types/learnovaq';

export const DEFAULT_WAEC_GRADING: GradingBand[] = [
  { grade: 'A1', min: 75, max: 100, remark: 'Excellent' },
  { grade: 'B2', min: 70, max: 74, remark: 'Very Good' },
  { grade: 'B3', min: 65, max: 69, remark: 'Good' },
  { grade: 'C4', min: 60, max: 64, remark: 'Credit' },
  { grade: 'C5', min: 55, max: 59, remark: 'Credit' },
  { grade: 'C6', min: 50, max: 54, remark: 'Credit' },
  { grade: 'D7', min: 45, max: 49, remark: 'Pass' },
  { grade: 'E8', min: 40, max: 44, remark: 'Pass' },
  { grade: 'F9', min: 0, max: 39, remark: 'Fail' },
];

export function computeGrade(total: number, scale: GradingBand[] = DEFAULT_WAEC_GRADING): { grade: string; remark: string } {
  const clamped = Math.max(0, Math.min(100, Math.round(total)));
  const found = scale.find((b) => clamped >= b.min && clamped <= b.max);
  return found ? { grade: found.grade, remark: found.remark } : { grade: 'F9', remark: 'Fail' };
}

// Fast deterministic password hash for local persistence (no plaintext stored)
export function hashPasswordSync(password: string): string {
  const salted = `learnovaq_ndpa_salt_2026::${password}`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'lq$' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatNgn(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function downloadCsvFile(filename: string, rows: string[][]): void {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}
