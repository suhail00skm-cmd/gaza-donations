import { supabase } from './supabase'

const isPreview = () => new URLSearchParams(location.search).has('preview')

export function trackVisit() {
  if (!supabase || isPreview()) return
  try {
    if (sessionStorage.getItem('visit_tracked')) return
    sessionStorage.setItem('visit_tracked', '1')
  } catch { /* ignore */ }
  supabase.rpc('track_event', { p_kind: 'visit' }).then(() => {}, () => {})
}

// يسجل الضغطة فقط — لا يعني أن التبرع تم
export function trackMethod(kind, methodId) {
  if (!supabase || isPreview() || !methodId) return
  supabase.rpc('track_event', { p_kind: kind, p_method: methodId }).then(() => {}, () => {})
}
