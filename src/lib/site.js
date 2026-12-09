import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { isHexColor, readableOn } from './utils'

export function applyTheme(settings) {
  const c = settings?.primary_color
  document.documentElement.style.setProperty('--brand', isHexColor(c) ? c : '#059669')
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta && isHexColor(c)) meta.setAttribute('content', c)
}

export function readPreviewSettings() {
  try {
    if (!new URLSearchParams(location.search).has('preview')) return null
    const raw = localStorage.getItem('preview_settings')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// يحمّل الإعدادات وطرق التبرع الظاهرة للزوار
export function useSiteData() {
  const [state, setState] = useState({ loading: true, error: null, settings: null, methods: [] })
  const load = useCallback(async () => {
    if (!supabase) {
      setState({ loading: false, error: 'not_configured', settings: null, methods: [] })
      return
    }
    setState((s) => ({ ...s, loading: true, error: null }))
    const [s, m] = await Promise.all([
      supabase.from('site_settings').select('data').eq('id', 1).maybeSingle(),
      supabase.from('donation_methods')
        .select('id,kind,icon,accent,logo_url,name,description,fields,action_url,action_label,network,network_verified,is_visible,sort_order')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true })
    ])
    if (s.error || m.error) {
      setState({ loading: false, error: 'load', settings: null, methods: [] })
      return
    }
    const preview = readPreviewSettings()
    const settings = { ...(s.data?.data || {}), ...(preview || {}) }
    // حماية إضافية في الواجهة: لا تعرض USDT دون شبكة مؤكدة (الحماية الأساسية في قاعدة البيانات)
    const methods = (m.data || []).filter((x) => x.kind !== 'crypto' || (x.network && x.network.trim() && x.network_verified))
    setState({ loading: false, error: null, settings, methods, preview: Boolean(preview) })
  }, [])
  useEffect(() => { load() }, [load])
  return { ...state, reload: load }
}

export { readableOn }
