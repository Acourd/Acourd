import {motion,satellite} from './motion.mjs'
// Run after both card generators. Keep the original metrics, labels and keyframes.
import {readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const dir=process.argv[2]
if (!dir) throw Error('Expected the directory containing the generated SVGs')
const accents=['#ff996d','#bfaaff','#80dfdc','#bad99f','#ed8fb7','#8491bb']
const levels=['#292b42','#564875','#9666a0','#e17d85','#ffb274']
const outputs=new Map()
const sky=`<defs><linearGradient id="ac-sky" x2="1" y2=".5">
<stop stop-color="#0e1019"/><stop offset="1" stop-color="#20223b"/>
</linearGradient></defs>`
const wave=(x,y,color)=>`<g class="signal" transform="translate(${x} ${y})" fill="${color}">${[8,16,24,14,7,18,23,14,8].map((h,i)=>
  `<rect style="animation-delay:-${i*.29}s" x="${i*4}" y="${-h/2}" width="2" height="${h}" rx="1"/>`).join('')}</g>`
const orbit=`<g fill="none" stroke="#ffad82" stroke-width=".8">
<circle cx="306" cy="112" class="beacon" r="53" opacity=".4" stroke-dasharray="2 5"/>
<ellipse cx="306" cy="112" rx="72" ry="23" transform="rotate(-32 306 112)" opacity=".55"/>
${satellite(306,112,72,23,-32,3.2,'#ff996d',16)}</g>`
const gleam=`<defs>
<linearGradient id="glint">
<stop stop-color="white" stop-opacity="0"/><stop offset=".55" stop-color="white" stop-opacity=".5"/>
<stop offset="1" stop-color="white" stop-opacity="0"/>
</linearGradient>
<clipPath id="meter"><rect x="20" y="48" width="360" height="10" rx="5"/></clipPath>
</defs>
<g clip-path="url(#meter)"><rect class="glint" x="-70" y="48" width="88" height="10" fill="url(#glint)"/></g>`
const rhythm=motion(`
@keyframes breathe{50%{opacity:.95;stroke-width:1.7}}
@media (prefers-reduced-motion:reduce){
  .beacon{animation:breathe 4s ease-in-out infinite}
}
@keyframes sweep{0%,15%{transform:translateX(0)}75%,100%{transform:translateX(460px)}}
.glint{animation:sweep 8s ease-in-out infinite}
`)
function read(name,layout){
  const svg=readFileSync(join(dir,name+'-dark.svg'),'utf8')
  if(!svg.includes('viewBox="'+layout+'"') || !svg.includes('</style>') || svg.includes('ac-sky')){
    throw Error('Expected fresh SVG with supported layout for '+name)
  }
  return svg
}
function record(name,svg){
  outputs.set(name+'-dark.svg',svg)
  outputs.set(name+(name==='github-snake'?'':'-light')+'.svg',svg)
}

for(const name of ['summary','languages','weekly','contributions']){
  let svg=read(name,'0 0 400 195')
  // Limit the upstream motion reset to the data transitions, leaving our accents independent.
  svg=svg.replace(/(@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*)\*/,
    '$1.fade,.grow,.ring,.pop,.year,.all,.rise')
  const colors={'#f0f6fc':'#fff6e9','#9198a1':'#d4d4e3','#7d8590':'#c6bedc',
    '#3d444d':'#37384f','#4493f8':accents[0],
    '#0e4429':levels[1],'#006d32':levels[2],'#26a641':levels[3],'#39d353':levels[4]}
  svg=svg.replace(/#[a-f0-9]{6}\b/gi,c=>colors[c.toLowerCase()]??c)
  if(name==='languages'){
    // The stacked bar and its legend follow the same ranking.
    for(const tag of ['rect','circle']){
      let rank=0
      svg=svg.replace(new RegExp('<'+tag+' [^>]*?fill="#[a-f0-9]{6}"','gi'),item=>
        item.replace(/#[a-f0-9]{6}/i,accents[rank++%accents.length]))
      if(!rank && svg.includes('%')) throw Error('Language chart layout changed')
    }
  }
  const summary=name==='summary'
  const accent=summary?accents[0]:name==='languages'?accents[1]:name==='weekly'?accents[2]:accents[3]
  const layer=`<style>
  text {font-family:Arial,sans-serif}
  .col {font-size:11px;font-weight:700;fill:${accent};letter-spacing:.45px}
  .icon {fill:${accent}}
  .value {font-weight:700}
  </style>${sky}
  <rect width="400" height="195" rx="13" fill="url(#ac-sky)"/>
  ${summary?'<text x="20" y="28" class="col">OVERVIEW</text>'+orbit:wave(344,24,accent)}`
  if(name==='languages') svg=svg.replace('</svg>',gleam+'</svg>')
  record(name,svg.replace('</style>','</style>'+layer+rhythm))
}

let snake=read('github-snake','-16 -32 880 192')
const vars={cb:'transparent',cs:accents[2],ce:levels[0],...Object.fromEntries(levels.map((v,i)=>['c'+i,v]))}
for(const [key,value] of Object.entries(vars)){
  const token=new RegExp('--'+key+':[^;}]+','g')
  if(!token.test(snake)) throw Error('Missing snake palette variable '+key)
  snake=snake.replace(token,'--'+key+':'+value)
}
const panel=`${sky}
<rect x="-26" y="-70" width="900" height="222" rx="15" fill="url(#ac-sky)"/>
<g font-family="Arial,sans-serif" font-size="14" font-weight="bold" fill="#ffae84" letter-spacing="1">
<text x="0" y="-34">CONTRIBUTION CALENDAR</text>
<g fill="#d4d4e3" font-size="12" letter-spacing="0">
<text x="679" y="-34">Less</text><text x="817" y="-34">More</text>
</g></g>
${levels.map((c,i)=>`<rect class="legend" x="${717+i*19}" y="-46" width="14" height="14" rx="3" fill="${c}"/>`).join('')}
<style>
@media (max-width:500px){
  text{font-size:25px}
  g g text{display:none}
  .legend{transform:translate(-800px,32px) scale(2)}
}
@keyframes activityPulse{50%{opacity:.48}}
@media (prefers-reduced-motion:reduce){
  .s,.u,.c{animation:none!important}
  .c[class*=" c"]{animation:activityPulse 5s ease-in-out infinite!important}
  .c:nth-child(3n){animation-delay:-1.7s!important}
  .c:nth-child(3n+1){animation-delay:-3.4s!important}
}
</style>`
// Keep the collection bar inside the rounded panel throughout the cycle.
snake=snake.replace(/(<rect class="u [^>]*?)y="144"/g,'$1y="126"')
record('github-snake',snake.replace('viewBox="-16 -32 880 192" width="880" height="192"',
  'viewBox="-26 -70 900 222" width="900" height="222"').replace('</style>','</style>'+panel))
for(const [file,svg] of outputs) writeFileSync(join(dir,file),svg)
