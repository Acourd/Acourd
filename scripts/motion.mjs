// Build CSS inside each SVG. GitHub displays these files as standalone images.
export const motion = css => `<style>
@keyframes signal {0%,100%{transform:scaleY(.58)} 44%{transform:scaleY(1.13)} 70%{transform:scaleY(.82)}}
.signal rect {transform-box:fill-box;transform-origin:center;animation:signal 2.8s ease-in-out infinite}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`

// Sample the ellipse at a constant angular velocity in local coordinates.
export function satellite(x,y,rx,ry,angle,r,color,seconds){
  const frames=Array.from({length:49},(_,i)=>{
    const a=(i/48-.13)*Math.PI*2
    const dx=(rx*Math.cos(a)).toFixed(2)
    const dy=(ry*Math.sin(a)).toFixed(2)
    return `${(i*100/48).toFixed(3)}%{transform:translate(${dx}px,${dy}px)}`
  }).join('\n')
  return `<style>@keyframes orbitDot{${frames}}
  .satellite{transform:translate(${rx}px,0);animation:orbitDot ${seconds}s linear infinite}
  </style>
  <g transform="translate(${x} ${y}) rotate(${angle})" fill="${color}" stroke="none">
    <g class="satellite"><circle r="${r*2.4}" opacity=".14"/><circle r="${r}"/></g>
  </g>`
}
