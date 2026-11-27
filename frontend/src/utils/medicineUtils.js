// Utility bersama untuk membersihkan/memetakan satuan obat dengan aman tanpa merusak kata dasar
export function formatMedicineUnit(form) {
  if (!form) return 'strip'
  const raw = form.toLowerCase().trim()
  const map = {
    'tablets': 'tablet',
    'tablet': 'tablet',
    'kapsuls': 'kapsul',
    'kapsul': 'kapsul',
    'serbuks': 'serbuk',
    'serbuk': 'serbuk',
    'tablet kunyahs': 'tablet kunyah',
    'tablet kunyah': 'tablet kunyah',
    'sachets': 'sachet',
    'sachet': 'sachet',
    'strips': 'strip',
    'strip': 'strip',
    'botols': 'botol',
    'botol': 'botol',
    'pills': 'pil',
    'pil': 'pil'
  }
  return map[raw] || raw
}
