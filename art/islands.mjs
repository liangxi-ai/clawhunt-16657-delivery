const at = (x,y,s,shape) => `<g transform="translate(${x} ${y}) scale(${s})">${shape}</g>`;
const stone = `<path fill="#415781" d="M29 276L378 275L356 341L329 354L305 392L292 389L259 440L235 429L218 475L186 462L168 432L130 418L101 378L84 379L57 340Z"/>
<path fill="#bc836b" d="M32 281L295 317L272 376L243 386L199 433L155 413L89 359L58 329Z"/>
<path fill="#e5aa77" d="M31 281L116 297L133 333L123 369L137 411L91 353L67 347Z"/>
<path fill="#895e61" d="M79 306l13 35 20 22 -5 -22 10 -7 -14 -25zM129 322l31 81 27 19 -18 -64 7 -10zM183 390l15 43 19 22 -5 -28 5 -17z"/>
<path fill="#7c626d" d="M206 333L342 314L310 377L278 377L245 418L217 396L199 431L184 422Z"/>
<path fill="#554960" d="M352 315l-20 31 -24 9 6 -40zM295 322l-10 44 -12 -8 -19 34 1 -67zM235 320l-8 63 -12 21 -5 -77zM118 325l5 16 27 34 -4 -48z"/>
<path fill="#eaae79" d="M132 393l23 -2 17 35 -17 -12zM171 340l14 46 16 7 -4 -51zM89 382l16 10 -2 13 -9 -2zM246 420l13 11 11 -27z"/>
<path fill="#657288" d="M90 389l7 10 6 6 -3 8 -12 -8zM306 404l12 -9 10 2 -2 18 -12 14zM155 455l8 -6 12 11 -5 18zM120 433l6 2 -1 10 -5 3z"/>
<path fill="#276e65" d="M21 271Q31 321 66 321Q78 345 109 336Q130 367 161 350Q180 382 213 354Q245 370 270 341Q302 356 317 328Q342 339 352 315Q383 303 381 268Z"/>
<path fill="#51a449" d="M20 265Q17 307 53 302Q69 331 91 319Q102 346 130 329Q152 351 181 337Q202 358 218 342Q250 355 271 329Q297 344 315 316Q350 325 353 300Q383 300 382 263Z"/>
<ellipse cx="201" cy="266" rx="181" ry="68" fill="#89c942"/>
<ellipse cx="199" cy="260" rx="176" ry="62" fill="#bbde56"/>
<path d="M40 255Q61 211 189 205Q291 210 320 224Q148 200 40 255M75 294Q173 329 264 307Q157 337 75 294" fill="#eafa88"/>
<path d="M223 212Q289 198 351 243Q397 291 259 308L195 287L162 283L141 243Z" fill="#8cc63d"/>
<path d="M105 273L149 244L260 249L303 289L254 310L158 303Z" fill="#aad842"/>
<g fill="none" stroke="#4c9c47" stroke-width="6"><path d="M72 318q-6 17 4 37M139 331q-8 22 9 41M329 317q3 14 -6 32M233 338q11 30 -2 51"/></g>`;
function tree(x,y,s,c='lime') {
  const pine = c==='pine';
  const [d,m,b,l]= c==='gold'?['#976637','#e58b31','#ffbc37','#ffdd64']:pine?['#216467','#238e68','#56b955','#92cf55']:['#20775c','#379d46','#78bf34','#b6df45'];
  return at(x,y,s,`<ellipse rx="42" ry="10" cx="16" cy="0" fill="#577f2c" opacity=".42"/><path d="M-6 1l2 -82h8l2 81z" fill="#75513c"/><path d="M-4 -3v-63h2v63" fill="#ca8e4d"/>
  <g transform="scale(${pine?'.72 1.28':'1'})"><path fill="${d}" d="M1 -169C-21 -164 -48 -63 -39 -45C-32 -13 32 -10 39 -44C49 -74 21 -164 1 -169"/><path fill="${m}" d="M0 -169C-11 -172 -32 -126 -39 -78C-55 -14 28 -31 32 -59Q32 -118 0 -169"/><path fill="${b}" d="M-2 -169Q-31 -152 -42 -78Q-40 -44 -17 -53Q13 -55 8 -107L7 -144Z"/><path fill="${l}" d="M0 -169Q-17 -161 -32 -111Q-38 -83 -24 -103Q-8 -150 0 -169"/><path d="M-23 -87l5 -6M-27 -72l3 -5M6 -72l4 -6M10 -95l2 -4M-12 -112l1 -4" stroke="${l}" stroke-width="4"/></g>`);
}
function bush(x,y,s,h=0) {
  return at(x,y,s,`<path fill="#348249" d="M-35 0q-8 -21 8 -27q10 -40 40 -16q14 0 18 17q20 12 5 25q-19 15 -71 1"/><path fill="${h?'#e49828':'#68b731'}" d="M-35 0q-9 -23 8 -27q10 -39 42 -16q19 12 11 24q16 20 -13 13q-10 13 -25 4q-8 8 -23 2"/><path fill="${h?'#ffdc4d':'#aeda31'}" d="M-34 -10q-10 -14 8 -19q9 -36 39 -14q5 7 -9 8q-2 11 -15 9q0 11 -23 16"/><path d="M-24 -32l4 -5M-7 -41l4 -2M4 -12l3 -4M14 -21l4 -2" stroke="#e2ed65" stroke-width="5"/>`);
}
function flecks() {
  return Array.from({length:64},(_,i)=>{
    const a=i*2.4,r=144+20*Math.cos(197*i),x=200+r*Math.cos(a),y=267+r*.312*Math.sin(a);
    const c=['#fff8dc','#fff9d8','#f67c37','#f5e942','#ffbb16','#6aa136'][i%6];
    return `<path d="M${x} ${y}l-2 -4" stroke="#68942e" stroke-width="2"/><circle fill="${c}" cx="${x-2}" cy="${y-4}" r="${2+i%3}"/>`;
  }).join('');
}
const fence = `<path d="M0 0q45 20 86 18" stroke="#915f43" fill="none" stroke-width="9"/><path d="M0 -4q45 20 86 18" fill="none" stroke="#ffe6ba" stroke-width="6"/>${[0,30,60,90].map((x,i)=>`<path transform="translate(${x} ${[0,11,16,18][i]})" d="M-4 10v-24l5 -5 5 6v26z" fill="#bc875c"/><path transform="translate(${x} ${[0,11,16,18][i]})" d="M-5 9v-24l5 -5 3 5v26z" fill="#fff3cc"/>`).join('')}`;
const windowBox = `<rect x="-11" y="-17" width="22" height="31" rx="3" fill="#845143"/><path d="M-8 10v-23H8v23z" fill="#306a86"/><path d="M-8 8v-14h16z" fill="#499cbe"/><path d="M0 -12v22M-9 -2H9M-13 13h26" stroke="#ffd294" stroke-width="3"/>`;
function house(color) {
  const blue = color==='blue';
  return `<path d="M-128 0l95 -30 146 7 23 30 -86 16 -138 -3Z" fill="#5a952d" opacity=".68"/>
  <path d="M-84 -69L-81 -155L-55 -151L-52 -99" fill="#c87448"/><path d="M-86 -151l4 56 11 -3 -2 -58z" fill="#ef9b57"/><path d="M-88 -149h36v-11h-36z" fill="#9e5141"/>
  <path d="M-96 -74L-100 0L-4 14L96 -5L92 -87L-25 -123Z" fill="#e4a85b"/>
  <path d="M-94 -71L-99 -6L-3 8V-80Z" fill="#fff3c6"/>
  <path d="M-4 -79V6L97 -9V-76L48 -127Z" fill="#ffd889"/>
  <path d="M-105 -69L-64 -132L49 -145L110 -77L97 -71L47 -119L-5 -60Z" fill="#823c30"/>
  <path d="M-118 -76L-65 -143L52 -151L-8 -68Z" fill="${blue?'#236fae':'#e54027'}"/>
  <path d="M-115 -79L-65 -143L52 -151L32 -127L-93 -118Z" fill="${blue?'#50bef0':'#ff7334'}"/>
  <path d="M-112 -82L-62 -145L53 -153M-86 -115l109 -6M-102 -96l107 -1" stroke="${blue?'#93dcf4':'#ff9953'}" stroke-width="5" fill="none"/>
  <path d="M-96 -76l50 -65M-65 -74l46 -64M-38 -72l47 -69" stroke="${blue?'#3179a6':'#be3623'}" fill="none" stroke-width="4"/>
  <path d="M-117 -73L-7 -64L51 -148L110 -77" fill="none" stroke="${blue?'#284b7c':'#aa3525'}" stroke-width="12"/><path d="M-9 -69L51 -151L111 -81" fill="none" stroke="${blue?'#5dc3ea':'#ff7040'}" stroke-width="7"/>
  ${at(-74,-36,1,windowBox)}${at(-35,-32,1,windowBox)}${at(74,-38,.86,windowBox)}<path d="M12 4v-42Q12 -66 43 -58Q53 -56 53 -38V-3Z" fill="#90533a"/><path d="M17 2v-41q1 -19 17 -16q10 0 11 16v38z" fill="${blue?'#c75e33':'#31818c'}"/><circle cx="39" cy="-26" r="4" fill="#ffd253"/><circle cx="47" cy="-89" r="13" fill="#8b503a"/><circle cx="47" cy="-89" r="8" fill="#47798b"/>
  <path d="M-86 -17h64l-4 13 -55 -4Z" fill="#ad643c"/><path d="M-89 -17Q-92 -30 -78 -23Q-73 -40 -62 -26Q-55 -32 -44 -22Q-26 -32 -21 -17Z" fill="#62a831"/>${[0,1,2,3].map(i=>`<circle cx="${-78+i*14}" cy="${-24+i%2*5}" r="5" fill="${i%2?'#fff9bf':'#fa6333'}"/>`).join('')}`;
}
const tower = `<ellipse cx="215" cy="258" rx="100" ry="24" fill="#5f9036"/>
<path d="M128 250L161 90H233L265 250Q217 282 128 250" fill="#fff8da"/>
<path d="M149 146Q193 158 243 146L254 199Q196 215 138 200Z" fill="#e64130"/>
<path d="M203 102Q225 175 206 263Q241 266 266 250L232 99Z" fill="#803e42" opacity=".28"/>
<path d="M147 247l25 -132M176 126l-10 65" stroke="#fffffb" opacity=".4" stroke-width="6"/>
<path d="M177 262v-30a16 16 0 0 1 32 0v30" fill="#594653"/><path d="M181 261v-26q2 -17 16 -13v39" fill="#ac5531"/>
<path d="M132 101Q198 123 262 100L237 127Q193 139 154 122Z" fill="#545470"/><path d="M135 95Q200 111 259 94V105Q196 120 135 105Z" fill="#293f59"/>
<path d="M161 97V44H231V97Q196 109 161 97" fill="#ed9329" stroke="#3d3e52" stroke-width="8"/>
<circle cx="194" cy="71" r="20" fill="#ffde47"/><circle cx="190" cy="68" r="13" fill="#fff9a8"/>
<path d="M179 48v54M215 48v54M134 99V81Q198 98 260 81V96M149 102V86M241 103V85" fill="none" stroke="#4b4052" stroke-width="5"/>
<path d="M143 48Q151 28 189 15V5H201V16Q238 29 248 48Q200 59 143 48" fill="#ad2d2b"/><path d="M143 45Q156 24 193 15Q221 24 218 48Z" fill="#fa4c25"/><path d="M161 37Q169 29 183 26" fill="none" stroke="#ffb552" stroke-width="6"/>
<path d="M184 165q0 -9 8 -9q7 0 7 9v21h-15zM179 121v15h13v-13" fill="#2e4a60"/>`;
export const millBlades = `${[0,90,180,270].map(r=>`<g transform="rotate(${r-24})"><path d="M0 -9V-103" stroke="#7d5033" stroke-width="7"/><path d="M1 -28L3 -100L33 -97L18 -25Z" fill="#fff6d7" stroke="#9c5730" stroke-width="4"/><path d="M1 -81L29 -78M0 -61L24 -59M0 -43L20 -42" stroke="#d3a368" stroke-width="4"/></g>`).join('')}<circle r="15" fill="#733f2c"/><circle r="11" fill="#ffbf4a"/><circle r="6" fill="#a35026"/>`;
const mill = `<path d="M124 262l22 -123h97l29 123q-74 23 -148 0" fill="#fff1c7"/><path d="M195 146l37 1 38 117 -58 9z" fill="#cd864c"/><path d="M119 144Q130 97 190 75Q235 81 264 145Q170 159 119 144" fill="#ab3227"/><path d="M122 139Q130 97 190 75Q218 97 225 145Z" fill="#fb5528"/><path d="M142 119l32 -28" stroke="#ffb238" stroke-width="10"/><path d="M157 269v-30q0 -32 33 -22q12 5 10 23v33" fill="#7a4631"/><path d="M162 268v-31q3 -16 23 -14v49" fill="#3b9588"/>${at(230,228,.72,windowBox)}${at(157,182,.7,windowBox)}`;
const port=`<path d="M22 256L220 216Q269 213 344 244L135 307Z" fill="#dcaf70"/><path d="M38 252L238 217L326 236L116 301Z" fill="#ffdc94"/><path d="M65 259L252 220M85 268L277 225M98 278L297 230M108 290L312 233" stroke="#efb77b" stroke-width="4"/><path d="M113 226L186 302M216 218L270 267" stroke="#b27c57" opacity=".6" stroke-width="4"/>
<path d="M83 241V105" stroke="#965937" stroke-width="9"/><path d="M80 234V106" stroke="#ffe5a6" stroke-width="4"/><circle cx="83" cy="104" r="8" fill="#ffb313"/><path d="M81 106Q66 121 35 110L0 141Q20 133 31 137L80 143Z" fill="#e63925"/><path d="M62 115l-1 26 -15 -3 2 -24zM30 114v23h-11v-11Z" fill="#fff7db"/>`;
const pump=`<path d="M-46 0v-95q0 -22 19 -22h50q19 0 19 20v103z" fill="#cc3d24"/><path d="M-46 0v-95q0 -22 19 -22h35q19 0 19 20V0Z" fill="#fa5a22"/><path d="M-36 -103h52v42h-52z" fill="#ffefc7"/><path d="M-31 -94H9v22h-40z" fill="#508598"/><path d="M42 -93q20 -4 18 15q0 20 9 39q4 16 -7 13q-10 0 -9 -30l-11 -3" fill="none" stroke="#4d4d4f" stroke-width="8"/><path d="M-5 -57L-26 -29H-11L-18 -9L6 -38H-9Z" fill="#ffec74"/><path d="M-53 0H49V10H-53Z" fill="#614756"/>`;
const mailbox=`<path d="M0 0V-47" stroke="#ae6537" stroke-width="9"/><path d="M-20 -31V-47Q-20 -61 -6 -61H10Q24 -61 24 -45V-27Z" fill="#c93523"/><path d="M-20 -30V-50Q-7 -72 4 -47V-28Z" fill="#ff5b35"/><path d="M-17 -44h15" stroke="#683138" stroke-width="4"/><path d="M17 -47V-72H29V-65H17" stroke="#ffe04d" fill="none" stroke-width="5"/>`;
export function island(key) {
  const mountain = key==='grove';
  const grove=tree(132,264,.85,'pine')+tree(206,278,1.18,'pine')+tree(272,277,.61,'gold')+at(150,299,.76,fence);
  const features = {
    port:port+at(287,279,.39,house('red')),
    tower:tower+at(287,260,.41,house('red')),
    home:at(193,270,1.06,house('red')),
    inn:at(231,265,.99,house('blue'))+at(121,275,.57,house('red')),
    mill,
    garden:at(206,274,.95,pump)+tree(139,267,.54,'gold'),
    station:at(191,278,.78,house('blue'))+at(277,279,.62,pump),
    grove
  };
  return stone+tree(312,253,key==='port'?.48:.7,'pine')+tree(336,266,.37,mountain?'gold':'lime')+bush(68,261,.9)+
    (key!=='port'?tree(83,259,key==='home'?.99:.64,mountain?'gold':'lime')+tree(110,249,.76,'pine'):tree(300,243,.73,'pine'))+
    features[key]+bush(310,284,.88,1)+bush(78,291,.62,0)+bush(276,303,.58)+bush(342,278,.56)+bush(115,304,.45,1)+
    (['home','mill','inn','station'].includes(key)? at(283,308,.96,mailbox):'')+
    (key!=='port'?at(79,288,.79,fence):at(248,305,.8,`<g transform="rotate(-28)">${fence}</g>`))+flecks();
}
