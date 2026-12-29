let seed = 1431;
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function cloud(x,y,s,flip=1) {
  const bumps = [];
  for (let i=0; i<14; i++) {
    const a = i/13;
    const r = (24+rand()*50) * (1+Math.sin(a*Math.PI)*.72);
    bumps.push([a*560, -8- Math.sin(Math.PI*a)*100*rand(),r]);
  }
  const layer = (color,dx,dy,k) => `<g fill="${color}" transform="translate(${dx} ${dy})"><path d="M-20 6 Q230 -170 560 4 L725 350H-155Z"/>${bumps.map(([cx,cy,r])=>`<circle cx="${cx}" cy="${cy}" r="${r*k}"/>`).join('')}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${s*flip} ${s})">${layer('#fffde9',0,-5,1.02)}${layer('#fff9ec',0,0,1)}${layer('url(#cool)',-5,15,.96)}${layer('url(#shade)',-16,50,.92)}${layer('url(#cloud)',-4,113,1.13)}</g>`;
}
function haze(x,y,s) {
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity=".43"><path fill="#fffce9" d="M-130 4Q-96 3 -65 -6 Q-40 -41 -7 -31Q11 -86 57 -70Q96 -64 96 -39Q118 -45 131 -23Q180 -34 188 -9L310 -3Q221 1 166 6L120 6L139 9H-90L0 4Z"/><path fill="#fffef8" d="M55 19l260 -5 -71 6zM-207 -13l166 -3 -72 5z"/></g>`;
}
function farIsle(x,y,s) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#65a9d1" d="M-80 -6Q-40 -29 94 -12L78 32L66 38L53 73L45 58L29 69L8 113L-11 80L-21 77L-33 51L-58 48Z"/><path fill="#95cfe0" d="M-80 -6l94 12 -30 63 -16 -30 -21 1z"/><path fill="#499dc7" d="M22 19L61 1L42 43L37 29L3 103Z"/><path fill="#98deda" d="M-80 -6Q-54 -31 -26 -18Q0 -20 24 -50Q39 -72 74 -16L94 -12Q56 13 -80 -6Z"/><path fill="#62b3c6" d="M-20 -14l11 -32 10 33 20 -8 8 -55 14 60 10 -31 12 38zM-64 -9L-55 -37L-49 -8Z"/><path fill="#e8ffff" d="M-106 12q110 7 228 -2l-22 7H-34l51 5h-71Z"/><path fill="#73bade" d="M78 56l17 4 -17 22zM-52 63l10 8 -6 13z"/></g>`;
}
function gull(x,y,s,r=0) {
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-24 -7 Q-6 -7 0 2Q9 -10 26 -9Q10 -5 0 8Q-8 -3 -24 -7" fill="#4086b7"/><path d="M-24 -9 Q-6 -10 0 0Q9 -12 26 -11Q10 -7 0 5Q-8 -5 -24 -9" fill="#fffced"/></g>`;
}
export const sky = `<defs>
<linearGradient id="air" x2="0" y2="1"><stop stop-color="#288cd6"/><stop offset=".25" stop-color="#48b5ee"/><stop offset=".61" stop-color="#83d7f7"/><stop offset="1" stop-color="#f5f3dd"/></linearGradient>
<radialGradient id="light"><stop stop-color="#fffbea" stop-opacity=".58"/><stop offset=".65" stop-color="#b4f8ff" stop-opacity=".13"/><stop offset="1" stop-color="#9ce5f8" stop-opacity="0"/></radialGradient>
<linearGradient id="cool" x2=".24" y2="1"><stop stop-color="#fffbeb"/><stop offset=".48" stop-color="#edfaff"/><stop offset="1" stop-color="#b8e5ff"/></linearGradient>
<linearGradient id="shade" x2="0" y2="1"><stop stop-color="#e5f7ff"/><stop offset=".61" stop-color="#a8d8f8"/><stop offset="1" stop-color="#86c8f5"/></linearGradient>
<linearGradient id="cloud" x2=".18" y2="1"><stop stop-color="#b4def7"/><stop offset="1" stop-color="#7dbaee"/></linearGradient>
<linearGradient id="ray" x2="0" y2="1"><stop stop-color="white" stop-opacity=".22"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
</defs><path fill="url(#air)" d="M0 0H1600V900H0Z"/>
<ellipse cx="240" cy="-140" rx="1060" ry="1020" fill="url(#light)"/>
<path d="M0 0H210L745 894H409ZM247 0h51l602 823zM319 0h83l920 824z" fill="url(#ray)" opacity=".55"/>
<g opacity=".37">${haze(330,153,.8)}${haze(1260,268,1.36)}${haze(78,555,1)}${haze(945,405,.62)}${haze(815,758,1.96)}${haze(1535,382,.75)}</g>
<g opacity=".44" fill="#e9ffff"><path d="M-87 355Q294 257 699 216Q218 282 -25 380Z"/><path d="M825 478Q1167 352 1740 320Q1221 364 825 478Z"/><path d="M1548 63Q1319 90 1109 137Q1258 94 1548 63Z"/><path d="M425 610Q623 567 817 548Q612 574 475 605Z"/></g>
<g opacity=".55">${farIsle(75,296,.64)}${farIsle(135,338,.24)}${farIsle(1540,319,.76)}${farIsle(831,688,.72)}${farIsle(888,733,.31)}${farIsle(1130,765,.44)}${farIsle(717,231,.34)}</g>
<g opacity=".64">${cloud(-368,392,.82)}${cloud(1836,364,.71,-1)}${cloud(154,890,1.21)}${cloud(1390,849,1,-1)}</g>
${cloud(-478,704,1.32)}${cloud(2100,713,1.25,-1)}${cloud(-180,898,1.29)}${cloud(1867,890,1.43,-1)}${cloud(1087,992,1.29,-1)}
${cloud(-427,969,1.5)}${cloud(2080,999,1.52,-1)}
${gull(282,233,.69,10)}${gull(243,212,.4,-16)}${gull(301,197,.33,0)}${gull(1017,643,.72,-18)}${gull(1075,653,.39,8)}${gull(974,676,.43,19)}${gull(1409,201,.65,-6)}${gull(1458,178,.46,11)}
${Array.from({length:92},()=>`<circle cx="${1600*rand()}" cy="${900*rand()}" r="${.6+1.8*rand()}" fill="#fff" opacity="${rand()*.65}"/>`).join('')}`;
