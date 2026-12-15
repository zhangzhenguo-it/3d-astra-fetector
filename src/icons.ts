const marks:Record<string,string>={
  sound:'<path d="M11 4.8 5.9 9H3v6h2.9l5.1 4.2zM15 8.5a5 5 0 0 1 0 7M18 5.4a9 9 0 0 1 0 13.2"/>',
  mute:'<path d="M11 4.8 5.9 9H3v6h2.9l5.1 4.2zM16 9l5 6M21 9l-5 6"/>',
  full:'<path d="M8.7 4H4v4.7M15.3 4H20v4.7M4 15.3V20h4.7M20 15.3V20h-4.7"/>',
  shrink:'<path d="M4 8.7h4.7V4M20 8.7h-4.7V4M8.7 20v-4.7H4M20 15.3h-4.7V20"/>',
  landscape:'<rect x="2.5" y="6" width="19" height="12" rx="2.3"/><path d="M18.2 10.5v3M3 3h9l-2-2M21 21h-9l2 2"/>',
  lock:'<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14.5v2"/>',
  unlock:'<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M7.5 10V7a4.5 4.5 0 0 1 8.9-1M12 14.5v2"/>',
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>',
  settings:'<circle cx="12" cy="12" r="3.15"/><path d="m9.8 2.7 4.2-.1.64 2.08 1.85 1.07 2.23-.44 2.03 3.6-1.54 1.59v2.84l1.54 1.65-2.03 3.71-2.23-.54-1.85 1.12L14 21.45H9.8l-.64-2.17-1.85-1.12-2.18.54-2.09-3.71 1.6-1.65V10.5L3.04 8.91l2.09-3.6 2.18.44 1.85-1.07z"/>',
  play:'<path fill="currentColor" stroke-width="1.9" d="M6.5 4.9a.6.6 0 0 1 .92-.51l12 7.08a.6.6 0 0 1 0 1.06l-12 7.08a.6.6 0 0 1-.92-.51z"/>',
  pause:'<rect fill="currentColor" x="6" y="4" width="4" height="16" rx=".9" stroke="none"/><rect fill="currentColor" x="14" y="4" width="4" height="16" rx=".9" stroke="none"/>',
  chapter:'<path d="M8.4 5.7H21M8.4 12H21M8.4 18.3H21"/><circle cx="3.7" cy="5.7" r=".6"/><circle cx="3.7" cy="12" r=".6"/><circle cx="3.7" cy="18.3" r=".6"/>',
  close:'<path d="m5.8 5.8 12.4 12.4M18.2 5.8 5.8 18.2"/>',
  prev:'<path d="M5 4.3v15.4"/><path d="M19.2 5 8 12l11.2 7z" fill="currentColor"/>',
  next:'<path d="M19 4.3v15.4"/><path d="M4.8 5 16 12 4.8 19z" fill="currentColor"/>',
  captions:'<rect x="2.2" y="4.7" width="19.6" height="14.6" rx="2.7"/><path d="M6 11.4h2.7M12 11.4h6M6 15h6M15 15h3"/>',
  captionsOff:'<path d="M3 3l18 18M9 4.7h10.1a2.7 2.7 0 0 1 2.7 2.7v9.2M15 19.3H4.9a2.7 2.7 0 0 1-2.7-2.7V7.4M6 11.4h1.5M15.5 11.4H18M6 15h5"/>',
  replay:'<path d="M4.1 9.3a8.4 8.4 0 1 1-.1 5.2M3.8 3.8v5.8h5.8"/>',
  info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 11v5.3M12 7.5v.2"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',
  back:'<path d="M20 12H4M11 5l-7 7 7 7"/>',
  check:'<path d="m4 12 5 5 11-11"/>'
}
export function icon(id:string){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+marks[id]+'</svg>'
}

export const logo=`<svg class="emblem" viewBox="0 0 58 46" fill="currentColor" aria-hidden="true">
 <path d="M8.2 39.8 28.2 3.2 48 39.8h-8.45L28.2 17.6l-9.65 18.35z"/>
 <path d="M4.9 38.5c10.1 2.2 36.8-10.3 45.2-19.2 1.6-2 1.1-3.6-3.65-3.5 9.3-1.3 10.1 1.9 5.9 6.56C43.8 31.8 15.8 44.1 5.5 41c-4.1-1.2-2.5-4.9 3.14-8.62-3.73 3.4-5.19 5.16-3.74 6.12Z"/>
 <circle cx="45.8" cy="10.6" r="2.25" fill="#f5bd78"/>
</svg><span>ASTRA</span>`
