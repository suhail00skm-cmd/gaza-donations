export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* fallback below */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export function safeUrl(url) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

export function isHexColor(c) {
  return /^#[0-9a-fA-F]{6}$/.test(c || '')
}

// تحقق رياضي من IBAN (المعيار الدولي ISO 13616 — باقي القسمة على 97)
export function checkIban(raw) {
  const iban = (raw || '').replace(/\s+/g, '').toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(iban)) return { ok: false, reason: 'format' }
  const lengths = { PS: 29, EG: 29, JO: 30, SA: 24, AE: 23, TR: 26, DE: 22, GB: 22, FR: 27 }
  const expected = lengths[iban.slice(0, 2)]
  if (expected && iban.length !== expected) return { ok: false, reason: 'length', expected, actual: iban.length }
  const rearranged = iban.slice(4) + iban.slice(0, 4)
  let rem = 0
  for (const ch of rearranged) {
    const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55)
    for (const d of v) rem = (rem * 10 + Number(d)) % 97
  }
  return rem === 1 ? { ok: true } : { ok: false, reason: 'checksum' }
}

export function checkSwift(raw) {
  const s = raw || ''
  if (/\s/.test(s)) return { ok: false, reason: 'space' }
  return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(s) ? { ok: true } : { ok: false, reason: 'format' }
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// تصغير الصور وتحويلها إلى WebP قبل الرفع لسرعة التحميل
export async function optimizeImage(file, maxSize = 1600) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxSize / Math.max(bmp.width, bmp.height))
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' })
  } catch {
    return file
  }
}

// يختار لون نص مقروء (أبيض أو داكن) فوق لون الخلفية
export function readableOn(hex) {
  if (!isHexColor(hex)) return '#fff'
  const [r, g, b] = hexToRgb(hex).map((v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return (1.05) / (L + 0.05) >= 4.5 ? '#ffffff' : '#0f172a'
}
