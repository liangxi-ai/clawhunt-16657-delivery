const symbols = {
  help:'<path d="M8 8a4 4 0 1 1 6 3.47c-1.7 1-2 1.4-2 3M12 18v.1" stroke-width="2.9"/><circle cx="12" cy="12" r="10"/>',
  sound:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 8q4 4 0 8M19.5 4.5q7 7.5 0 15"/>',
  mute:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  pause:'<rect x="5" y="4" width="4.5" height="16" rx="1.6" fill="currentColor"/><rect x="14.5" y="4" width="4.5" height="16" rx="1.6" fill="currentColor"/>',
  down:'<path d="m6 10 6 6 6-6" stroke-width="2.6"/>',
  undo:'<path d="M3 9h10q8 0 8 6t-9 5M9 3 3 9l6 6" stroke-width="2.6"/>',
  reset:'<path d="M4 11a8.2 8.2 0 1 1 2 7M4 4v7h7" stroke-width="2.6"/>',
  bulb:'<path d="M8.5 16.5C8 13 5 13 5 8.8a7 7 0 0 1 14 0c0 4.2-3 4.7-3.5 7.7Z" fill="#fff8c1"/><path d="M9 20h6M11 22h2M12 16v-5L9.5 9M12 11l2.5-2"/>',
  close:'<path d="m6 6 12 12M6 18 18 6" stroke-width="2.6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="3" fill="currentColor"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/><path d="M12 14v3" stroke="white"/>',
  star:'<path d="M12 2l3.2 6.5 7.2 1-5.2 5.1 1.2 7.1L12 18.4l-6.4 3.3 1.2-7.1-5.2-5.1 7.2-1Z"/>',
  fuel:'<g transform="rotate(-8 12 12)" stroke="#963e29" stroke-width="1.4"><path d="M7 6V3h10v4" fill="#ffc03b"/><path d="M3 4h5v3H3Z" fill="#585d68"/><path d="M3 8L7 6h11q2 0 2 3v10q0 2-2 2H5q-2 0-2-2Z" fill="#f05b38"/><path d="M5 18V9l2-1h10" stroke="#ffad68"/><path d="M14 9 9 14h3l-2 5 6-6h-4Z" stroke="#ffe983" fill="#fff6b0" stroke-width="1"/></g>',
  route:'<path d="M5 18h13a3.5 3.5 0 0 0 0-7H6a3 3 0 0 1 0-6h10" stroke="#186797" stroke-width="2.3" stroke-dasharray="2 3"/><circle cx="5" cy="18.5" r="3.3" fill="#39b8da" stroke="#19618e" stroke-width="1.4"/><path d="m12 4 10-3-3 10-2-5Z" stroke="#166597" stroke-width="1.5" fill="#52d6ee"/>',
  map:'<g transform="rotate(-6 12 12)" stroke="#165879" stroke-width="1.3"><path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3Z" fill="#78ddec"/><path d="M8 2v17l8 3V5Z" fill="#49b1de"/><path d="M3 12l5-6 7 4 6-4v4l-6 4-7-3-5 5Z" stroke="none" fill="#b2e352"/><path d="M5 16q4-8 10 0" stroke-dasharray="1.2 2.5"/><path d="M18 15q-7-8 0-9 7 1 0 9" fill="#ff6533"/><circle cx="18" cy="9" r="1.4" stroke="none" fill="white"/></g>',
  bolt:'<path d="M15 2 4 14h7l-1 8 10-13h-7Z" fill="#ffe446" stroke="#ac6424"/>',
  wind:'<path d="M3 8h13l-4-4m4 4-4 4M7 16h14l-4-4m4 4-4 4" stroke="#07816b"/>'
};
export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${symbols[name]}</svg>`;
export const stars = n => `<span class="stars" aria-label="${n} 星">${[1,2,3].map(i=>`<span class="${i<=n?'lit':''}">${icon('star')}</span>`).join('')}</span>`;
