const symbols = {
  help:'<path d="M9 9a3 3 0 1 1 4.6 2.5c-1.2.8-1.6 1.3-1.6 2.5M12 17.4v.1"/><circle cx="12" cy="12" r="9.4"/>',
  sound:'<path fill="currentColor" d="M3 9.4h3.6L12 5v14l-5.4-4.4H3Z"/><path d="M15.6 9q2.6 3 0 6M18.6 6.4q5 5.6 0 11.2"/>',
  mute:'<path fill="currentColor" d="M3 9.4h3.6L12 5v14l-5.4-4.4H3Z"/><path d="m16 9.4 5.2 5.2m0-5.2L16 14.6"/>',
  pause:'<path d="M8.4 5.4v13.2M15.6 5.4v13.2" stroke-width="3.4"/>',
  back:'<path d="M14.6 5 7.6 12l7 7"/>',
  next:'<path d="m9.4 5 7 7-7 7"/>',
  undo:'<path d="M8.6 4.6 4 9.2l4.6 4.6M4.4 9.2h9.2a5.2 5.2 0 0 1 0 10.4H9"/>',
  reset:'<path d="M5 12.4a7.2 7.2 0 1 0 2.2-5.6M5.4 3.8v4.4h4.4"/>',
  bulb:'<path d="M9 16.6c-.4-2.6-3-3.4-3-7a6 6 0 0 1 12 0c0 3.6-2.6 4.4-3 7ZM9.8 20h4.4"/>',
  close:'<path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6"/>',
  check:'<path d="m5.4 12.6 4.4 4.4 8.8-10" stroke-width="2.8"/>',
  lock:'<rect x="5.6" y="10.6" width="12.8" height="9.6" rx="2.4" fill="currentColor"/><path d="M8.4 10.4V7.8a3.6 3.6 0 0 1 7.2 0v2.6"/>',
  star:'<path fill="currentColor" d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8Z"/>',
  fuel:'<path d="M6 7.6V5h4.6v2.2M5.4 7.4h9.2l3.8 3v9.2a1.4 1.4 0 0 1-1.4 1.4H7a2 2 0 0 1-2-2V7.8Z"/><path d="M11.6 11.2c2.2 2.4 2.8 3.4 2.8 4.4a2.8 2.8 0 0 1-5.6 0c0-1 .6-2 2.8-4.4Z" fill="currentColor"/>',
  mail:'<rect x="3" y="5.8" width="18" height="12.8" rx="1.8"/><path d="m3.6 7 8.4 6.4L20.4 7"/>',
  route:'<circle cx="5.4" cy="18" r="2.2" fill="currentColor"/><path d="M8 18h7.6a3.4 3.4 0 0 0 0-6.8H9a3.4 3.4 0 0 1 0-6.8h5" stroke-dasharray="2.4 3"/><path d="m16 2.4 4.6 2-4.6 2Z" fill="currentColor"/>',
  clock:'<circle cx="12" cy="13" r="7.6"/><path d="M12 9v4.2l2.8 1.8M9.6 2.8h4.8"/>',
  bolt:'<path fill="currentColor" d="M13.8 2.6 5.4 13.4h5.4l-1 8 8.8-11.2h-5.6Z"/>',
  wind:'<path d="M3 9h10.6a2.8 2.8 0 1 0-2.6-3.8M3 13.4h15a2.8 2.8 0 1 1-2.6 3.8M3 17.8h7"/>',
  gale:'<path d="m5 6 6 6-6 6M12.6 6l6 6-6 6" stroke-width="2.8"/>',
  portal:'<ellipse cx="12" cy="12" rx="6.6" ry="9.4"/><path d="M12 7.4c3 0 3.8 2.8 3.4 5-.4 2-2 3.4-3.6 3-1.4-.4-1.8-2-1.4-3.2.3-.8 1.2-1.2 1.8-.8"/>',
  hangar:'<path d="M3 20V10.6L12 4.4l9 6.2V20M7 20v-7.4h10V20M7 16.2h10"/>',
  album:'<rect x="3" y="6.4" width="14.6" height="12.6" rx="1.6"/><path d="M6.6 6.2V4h14.2v12h-3M6.4 15.4l3.2-3.6 2.4 2.6 1.6-1.4 1.8 2.4"/>',
  daily:'<rect x="3.8" y="5.4" width="16.4" height="15" rx="2"/><path d="M3.8 10h16.4M8.4 3v4M15.6 3v4M8.4 15l2.4 2.2 4.8-4.4"/>',
  endless:'<path d="M12 12c-2-2.8-3.6-4.4-5.6-4.4a4.4 4.4 0 0 0 0 8.8c2 0 3.6-1.6 5.6-4.4s3.6-4.4 5.6-4.4a4.4 4.4 0 0 1 0 8.8c-2 0-3.6-1.6-5.6-4.4Z"/>',
  mark:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.8"/><path d="M8.8 13.8 12 9l3.2 4.8M2 12h3M19 12h3"/>',
  lens:'<circle cx="10.6" cy="10.6" r="6.6"/><path d="m15.6 15.6 5 5M8 10.6h5.2M10.6 8v5.2"/>',
  ribbon:'<path d="M3 8c4-4 7 3 10.4 1S18 4.6 21 6.6M3 13.4c4-4 7 3 10.4 1S18 10 21 12M3 18.8c4-4 7 3 10.4 1s4.6-4.4 7.6-2.4"/>',
  tank:'<rect x="4" y="7.4" width="16" height="9.6" rx="4.6"/><path d="M8.6 7.6v9.2M15.4 7.6v9.2M10.6 4.4h2.8v2.8h-2.8Z"/>',
  gold:'<path d="M2.4 8.6h19.2M5.4 15.2h13.2M7.6 8.8v6.2M16.4 8.8v6.2"/><path d="M12 5.4c1.8 0 2.8 1.8 2.8 5.2S13.800 18 12 18s-2.800-4-2.800-7.400S10.200 5.400 12 5.400Z" fill="currentColor"/><path d="M8.600 20h6.800M12 2.600v2.400"/>',
  flame:'<path d="M12 3c.6 3.8 5 5.4 5 10.4a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.2 1.4.8 2 1.6 2.2C10.4 8.6 10.6 5.4 12 3Z"/>',
  tower:'<path d="M9.4 9 8 20.4h8L14.6 9M8.4 9h7.2M9.6 9V5.6L12 3l2.4 2.6V9M4.6 5l2.6.8M4.6 9l2.6-.8M19.4 5l-2.6.8M19.4 9l-2.6-.8M8.6 15h6.8"/>'
};
export const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">${symbols[name]}</svg>`;
export const stars = (n,max=3) => `<span class="stars" role="img" aria-label="${n} 星">${Array.from({length:max},(_,i)=>`<span class="${i<n?'lit':''}">${icon('star')}</span>`).join('')}</span>`;

const badgeIcon = {first:'mail',tail:'wind',storm:'bolt',portal:'portal',express:'clock',thrifty:'fuel',chapter:'star',streak:'flame',voyage:'endless',light:'tower'};
// 火漆印：不规则蜡边、压印内圈和徽记。
export const wax = id => `<span class="wax"><svg viewBox="0 0 80 80" aria-hidden="true"><path class="melt" d="M40 3c7 0 9 5 15 6s11 2 14 8 1 10 4 16 6 8 3 15-8 7-10 13-5 11-12 12-9-2-15-1-11 6-18 3-7-9-12-13S1 52 3 44s7-9 7-15 0-13 7-17 10-2 14-5 5-4 9-4Z"/><circle class="press" cx="40" cy="40" r="25"/><circle class="rim" cx="40" cy="40" r="25"/></svg>${icon(badgeIcon[id])}</span>`;
