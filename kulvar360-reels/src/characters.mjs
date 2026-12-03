export const person=(who,x,y,s,t,talk=false,shock=0,phone=false)=>{
 const female=who===1, skin=['#e9ad80','#e8b193','#bd805e'][who],shirt=['#ffba49','#9270d5','#24c8bd'][who],hair=['#43312d','#553c35','#222b3b'][who];
 const bob=Math.sin(t*2.3+who)*3,blink=Math.sin(t*1.7+who)>0.995,eyeH=blink?1:shock>0?11:7;
 const mouth=talk?3+Math.min(1,Number(talk))*23:shock>0?10:2;
 return `<g transform="translate(${x} ${y+bob}) scale(${s})" stroke="#172d3b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cy="477" rx="115" ry="19" fill="#102938" opacity=".15" stroke="none"/>
 <path d="M-63 295 L-61 459 L-10 459 L4 338 L22 459 L75 459 L65 295" fill="#21364e"/>
 <path d="M-63 448 L-85 470 Q-88 484 -66 484 L-6 484 L-6 450 M23 450 L22 484 L87 484 Q104 479 83 465 L73 450" fill="#f7f3e8"/>
 <path d="M-53 137 Q-91 151 -90 207 L-73 311 Q0 330 78 311 L91 198 Q84 146 49 137Z" fill="${shirt}"/>
 <path d="M-76 160 Q-113 202 -112 270 Q-110 293 -90 284 L-67 220" fill="${skin}"/>
 <path d="M70 161 Q102 180 112 ${phone?190:245} L${phone?167:105} ${phone?134:281} Q${phone?188:98} ${phone?127:297} ${phone?190:82} ${phone?148:277} L${phone?138:66} ${phone?227:219}" fill="${skin}"/>
 <path d="M-20 111 L-20 145 Q0 166 23 143 L23 107" fill="${skin}"/>
 ${female?'<path d="M-64 -2 Q-90 40 -75 146 L-32 154 L45 148 L79 141 L72 18Z" fill="'+hair+'"/>':''}
 <ellipse cy="49" rx="62" ry="79" fill="${skin}"/>
 <ellipse cx="-62" cy="52" rx="10" ry="16" fill="${skin}"/><ellipse cx="62" cy="52" rx="10" ry="16" fill="${skin}"/>
 <path d="M-61 36 Q-77 -39 -9 -37 Q67 -45 65 33 L39 13 L13 -3 Q-15 22 -61 24Z" fill="${hair}"/>
 ${female?'<path d="M-61 5 Q-90 49 -64 122 L-51 78Z" fill="'+hair+'"/>':''}
 <path d="M-42 ${shock?17:29} L-18 ${shock?15:26} M18 ${shock?15:26} L42 ${shock?17:29}" fill="none"/>
 <ellipse cx="-29" cy="44" rx="5" ry="${eyeH}" fill="#152735" stroke="none"/><ellipse cx="29" cy="44" rx="5" ry="${eyeH}" fill="#152735" stroke="none"/>
 <path d="M0 46 L-6 66 L4 66" stroke="#b77d62" fill="none" stroke-width="3"/>
 <ellipse cy="88" rx="${talk?17:shock?9:18}" ry="${mouth}" fill="${talk||shock?'#4f2833':'#fff5e7'}" stroke-width="3"/>
 ${talk?'<path d="M-11 82 L11 82" stroke="white" stroke-width="5"/>':''}
 ${who===2?'<path d="M-46 74 Q-38 119 0 126 Q38 119 46 74 Q36 105 0 107 Q-36 105 -46 74" fill="#27313c" stroke="none"/>':''}
 ${female?'<path d="M-71 195 Q-9 214 63 191 L69 298 L-66 298Z" fill="#6350a4" stroke="none"/><path d="M-75 180 L70 278" stroke="#e6d7c6" stroke-width="11"/><rect x="20" y="261" width="84" height="64" rx="17" fill="#ebd3a6"/>':''}
 ${phone?'<g transform="translate(164 72) rotate(13)"><rect width="55" height="99" rx="9" fill="#172939"/><rect x="5" y="9" width="45" height="79" rx="4" fill="#37d9cd"/><path d="M13 48 L24 58 L42 32" fill="none" stroke="white" stroke-width="5"/></g>':''}
 </g>`;
};
export const background=`<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#e3f4f3"/><stop offset="1" stop-color="#b4d9de"/></linearGradient><linearGradient id="water" x2="0" y2="1"><stop stop-color="#3ed1db"/><stop offset="1" stop-color="#16859e"/></linearGradient></defs><rect width="1080" height="1920" fill="url(#wall)"/><path d="M0 340H1080 M180 0V670 M510 0V670 M840 0V670" stroke="#96bbc3" stroke-width="15"/><path d="M45 80L270 80L45 460 M600 80L820 80L600 460" fill="#fff" opacity=".3"/><rect y="640" width="1080" height="510" fill="url(#water)"/><path d="M0 740 L1080 860 M0 880 L1080 1000" stroke="#effcff" stroke-width="14" stroke-dasharray="30 24" opacity=".7"/><path d="M0 1090L1080 960V1920H0Z" fill="#f2ebdc"/><path d="M0 1210L1080 1080 M0 1470L1080 1340 M180 1070L80 1920 M700 1000L900 1920" stroke="#dacfb9" stroke-width="4"/><rect x="50" y="530" width="360" height="70" rx="16" fill="#17374b"/><text x="230" y="578" text-anchor="middle" fill="#fff" font-size="30" font-family="Plex">YÜZME HAVUZU</text>`;
