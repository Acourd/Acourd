import {motion,satellite} from './motion.mjs'
import {writeFileSync} from 'node:fs'
const seq=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const {sin,exp,round}=Math
let seed=71
const rand=()=> (seed=seed*16807%2147483647)/2147483647

function save(name,w,h,title,body){
  writeFileSync(new URL('../assets/'+name+'.svg',import.meta.url),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<title>${title}</title>
<defs>
<clipPath id="frame"><rect width="100%" height="100%" rx="16"/></clipPath>
<linearGradient id="sky" x2="1" y2=".5"><stop stop-color="#0e1019"/><stop offset="1" stop-color="#20223b"/></linearGradient>
</defs>
<g clip-path="url(#frame)" font-family="Arial, sans-serif" fill="#fff6e9">
<rect width="100%" height="100%" fill="url(#sky)"/>
${body}
</g></svg>\n`)
}

const atmosphere=motion(`
@keyframes swell {50%{transform:translateY(-5px)}}
@keyframes glow {50%{opacity:.62}}
@keyframes blink {50%{opacity:.25}}
@keyframes drift {to{stroke-dashoffset:-90}}
@keyframes meteor {
  0%,74%{opacity:0;transform:translate(0,0)}
  77%{opacity:.85}
  82%,100%{opacity:0;transform:translate(-156px,65px)}
}
.ridge{animation:swell 9s ease-in-out infinite}
.halo{animation:glow 8s ease-in-out infinite}
.dust{animation:blink 5s ease-in-out infinite}
.rim{animation:drift 30s linear infinite}
.meteor{opacity:0;animation:meteor 16s linear infinite}
`)
const stars=seq(155,i=>`<circle ${i%3===0?`class="dust" style="animation-delay:-${i%7}s"`:""} cx="${round(rand()*1040)}" cy="${round(rand()*220)}" r="${rand()>.93?1.3:.6}" opacity="${rand().toFixed(1)}"/>`)
// Draw the farthest ridges first.
const terrain=seq(44,i=>{
  const t=i/43
  const points=seq(133,j=>{
    const x=j*8
    const peak=(center,sigma)=>exp(-(((x-center)/sigma)**2))
    const y=213+134*t - (82-42*t)*peak(626+102*t,82)
      - (110-28*t)*peak(990-145*t,99) - 29*peak(455+70*t,68)
      + 8*sin(x/29+t*9)+5*sin(x/16-t*6)+3*sin(x/10+t*8)
    return `${x},${y.toFixed(1)} `
  })
  return `<path class="ridge" style="animation-delay:-${(t*6).toFixed(2)}s" d="M${points}V380H0Z" fill="#10121f" stroke="url(#lines)" stroke-width="${(1.35-t*.7).toFixed(1)}"/>\n`
})
for(const es of [false,true]){
  const name=es?'acourd-es':'acourd'
  const scene=`
<defs>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffdc94"/><stop offset="1" stop-color="#ff594a"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#fc6745" stop-opacity=".52"/><stop offset="1" stop-color="#fe6e49" stop-opacity="0"/></radialGradient>
<linearGradient id="lines">
  <stop offset=".32" stop-color="#12141f"/><stop offset=".48" stop-color="#6666a2"/>
  <stop offset=".73" stop-color="#ffc29d"/><stop offset="1" stop-color="#bf739c"/>
</linearGradient></defs>
${atmosphere}
${stars}
<linearGradient id="tail"><stop stop-color="#ffe0ba"/><stop offset="1" stop-color="#ffe0ba" stop-opacity="0"/></linearGradient>
<path class="meteor" d="M577 47l73 -30" stroke="url(#tail)" stroke-width="1.6"/>
<circle cx="800" cy="134" class="halo" r="251" fill="url(#halo)"/>
<g fill="none" stroke="#ffc297" stroke-width=".7" opacity=".55">
  <circle cx="800" cy="134" r="115"/><circle cx="800" cy="134" class="rim" r="148" stroke-dasharray="2 7"/>
  <ellipse cx="800" cy="134" rx="230" ry="49" transform="rotate(-21 800 134)"/>
</g>
${satellite(800,134,230,49,-21,5,'#ffcf94',29)}
<circle cx="800" cy="134" r="91" fill="url(#sun)"/>
${terrain}
`
  const signature=`<g class="signal" fill="#ff976c" transform="translate(56 68)">
${seq(9,i=>`<rect style="animation-delay:-${i*.27}s" x="${i*6}" y="${-6-11*sin(i*Math.PI/4)**2}" width="3" height="${12+22*sin(i*Math.PI/4)**2}" rx="1.5"/>`)}
</g>
<text x="47" y="188" font-size="113" font-weight="bold" letter-spacing="-7">Acourd<tspan fill="#ff9365">.</tspan></text>
`
  const subtitle=`<text x="56" y="238" font-size="22" fill="#dedce7">${es?'Arquitectura de software determinista':'Deterministic software architecture'}</text>
<text x="56" y="268" font-size="22" fill="#dedce7">${es?'Sistemas dirigidos por voz':'Voice-directed systems'}</text>`
  save(name,1040,320,'Acourd',scene+signature+subtitle)
  const mobile=`<g transform="translate(-101 0) scale(.69)">${scene}</g>
<rect y="218" width="100%" height="120" fill="#10121f"/>
<g transform="translate(-6 8) scale(.76)">${signature}</g>
<g transform="translate(-26 -1)">${subtitle}</g>`
  save(name+'-mobile',520,304,'Acourd',mobile)
}

// Separate the moving wrapper from each shape's original geometry.
const gestures=[
  ['stack',6.4,.14,'translateY(-5px) skewX(-4deg)'],
  ['pulse',8,.19,'scale(.85,1.06) rotate(13deg)'],
  ['fold',12,.22,'rotate(24deg) scale(.94)'],
  ['float',9,.21,'translate(6px,-3px) rotate(-8deg)']
]
function sculpture(k){
  const [id,period,lag,pose]=gestures[k]
  const css=motion(`@keyframes ${id}{50%{transform:${pose}}}
  .strand{animation:${id} ${period}s ease-in-out infinite}`)
  const count=k===1?20:21
  return css+seq(count,i=>`<g class="strand" style="animation-delay:-${(i*lag+k).toFixed(2)}s">${shapes[k](i)}</g>`)
}
const shapes = [
  i=>`<rect x="-43" y="-29" width="86" height="58" rx="12" transform="translate(0 ${i*2-20}) skewY(-18)"/>`,
  i=>`<ellipse rx="18" ry="57" transform="rotate(${i*9})"/>`,
  i=>`<rect x="-43" y="-43" width="86" height="86" rx="14" transform="rotate(${i*3}) scale(${1-i*.032})"/>`,
  i=>`<ellipse rx="55" ry="19" transform="translate(0 ${32-i*3.2}) rotate(${i*2-20})"/>`
]
const projects = [
  ['Lossy','#ff996d','Local AI chat archive','Archivo local de chats con IA'],
  ['vela-rpc','#bfaaff','AI coding status for Discord','Actividad de IA en Discord'],
  ['Veyra-Dots','#80dfdc','Windows 11 widgets &amp; icons','Widgets e iconos de Windows 11'],
  ['Cayzen','#bad99f','GTK &amp; GNOME Shell theme','Tema para GTK y GNOME Shell']
]
for (const [k,[name,color,en,es]] of projects.entries()){
  for(const lang of ['en','es']){
    save(name.toLowerCase()+(lang==='es'?'-es':''),510,176,name,`
<g transform="translate(421 88)" stroke="${color}" stroke-width="1.25" fill="none">
${sculpture(k)}
</g>
<path d="M31 38h20m-7 -7 7 7-7 7" transform="rotate(-45 41 38)" stroke="${color}" stroke-width="2.6" fill="none"/>
<text x="29" y="99" font-size="39" font-weight="bold" letter-spacing="-1.6">${name}</text>
<text x="30" y="136" font-size="20" fill="#d4d4e3">${lang==='es'?es:en}</text>`)
  }
}
