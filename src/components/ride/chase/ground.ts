import * as THREE from 'three'
import type { Baked, Ground } from './bake'
import { lit } from './shade'
import { BRIDGE, CROSSING, GREEN, RIVER_FROM } from './trip'
import { headingAt, place } from './way'

/** The road and everything flat beside it: tar, kerbs, paving, the Maidan's grass and the river. */

/** A strip laid along the road, from its own cross-section: pairs of side and height, left to right. */
function strip(from: number, to: number, step: number, cut: [number, number][], rough?: (s: number, side: number) => number) {
  const rows = Math.max(1, Math.round((to - from) / step))
  const pos: number[] = [], way: number[] = [], nor: number[] = [], turn: number[] = [], idx: number[] = []
  // Each face has its own corners, so that a kerb stays sharp.
  for (let c = 0; c + 1 < cut.length; c++) {
    const [[x0, y0], [x1, y1]] = [cut[c], cut[c + 1]]
    const l = Math.hypot(x1 - x0, y1 - y0)
    const base = pos.length / 3
    for (let r = 0; r <= rows; r++) {
      const s = from + ((to - from) * r) / rows
      const a = headingAt(s)
      for (const [x, y] of [cut[c], cut[c + 1]]) {
        const up = y + (rough?.(s, x) ?? 0)
        pos.push(...(place(s, x, up, [0, 0, 0]) as number[]))
        way.push(x, up, s)
        nor.push(-(y1 - y0) / l, (x1 - x0) / l, 0)
        turn.push(Math.sin(a), Math.cos(a))
      }
      if (r < rows) idx.push(base + r * 2, base + r * 2 + 1, base + r * 2 + 2, base + r * 2 + 1, base + r * 2 + 3, base + r * 2 + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('turn', new THREE.Float32BufferAttribute(turn, 2))
  g.setIndex(idx)
  return g
}

const LAID = /* glsl */ `
attribute vec3 way; attribute vec2 turn;
varying vec3 vWay,vAt,vUp; varying vec2 vTurn;
void main(){ vWay=way; vAt=position; vUp=normal; vTurn=turn; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
const SEEN = /* glsl */ `
varying vec3 vWay,vAt,vUp; varying vec2 vTurn;
uniform sampler2D uSkin,uShape;
`

const TAR = /* glsl */ `${SEEN}
uniform sampler2D uWear,uMirror; uniform vec2 uSize; uniform float uMirrored;
float bar(float x,float half_,float px){ return smoothstep(half_+px,half_-px,abs(x)); }
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  vec2 q=vWay.xz; vec2 px=fwidth(q)*.7+.002;
  vec2 uv=q/2.6;
  vec4 skin=texture2D(uSkin,uv),shape=texture2D(uShape,uv);
  vec4 broad=texture2D(uSkin,uv.yx*.171+.37);
  float oursX=q.x>6.3?q.x-10.9:q.x;
  vec2 wv=vec2(oursX/12.+.5,q.y/12.);
  vec4 wear=texture2D(uWear,wv);
  vec4 wide=texture2D(uWear,vec2(wv.x*.43+.2,q.y/41.));
  float h=skin.a;
  vec3 c=skin.rgb*skin.rgb; float rough=shape.b;
  c*=.55+1.3*broad.r;
  // dug up and filled again: newer, darker, finer
  c=mix(c,c*.55+.004,wear.g*.8);
  c*=1.-.45*wear.a;
  rough-=.12*wear.a;
  // tar in the cracks
  c=mix(c,vec3(.006),wear.r*.9); rough=mix(rough,.32,wear.r); h=mix(h,.5,wear.r);
  // ── paint ──
  float dash=step(fract(q.y/9.),.36);
  float line=(bar(abs(q.x)-1.85,.065,px.x)+(bar(q.x-10.9,.065,px.x)))*dash;
  line=max(line,bar(q.x+5.3,.06,px.x)+bar(q.x-15.,.06,px.x));
  float gold=bar(q.x-5.32,.06,px.x)+bar(q.x-7.35,.06,px.x);
  for(int i=0;i<2;i++){
    float cross_=i==0?${(CROSSING - 7).toFixed(1)}:${(CROSSING + 7).toFixed(1)};
    float zebra=bar(q.y-cross_,1.5,px.y)*smoothstep(.25-px.x,.25+px.x,abs(fract(q.x/1.05)-.5));
    line=max(line,zebra*step(-5.2,q.x));
  }
  line=max(line,bar(q.y-${(CROSSING - 10.2).toFixed(1)},.16,px.y)*step(-5.2,q.x)*step(q.x,5.2));
  float stays=smoothstep(.2,.55,h+.35*(1.-wide.b)-.5*wear.r)*(.55+.45*smoothstep(.15,.5,broad.a));
  vec3 paint=mix(vec3(.62,.61,.57),vec3(.68,.4,.05),step(.01,gold)*step(line,.01));
  float on=clamp(line+gold,0.,1.)*stays;
  c=mix(c,paint,on*.92); rough=mix(rough,.5,on);
  // tram lines let into the road
  float rail=min(abs(abs(q.y-${CROSSING.toFixed(1)})-.72),9.);
  float steel=bar(rail,.035,px.y),groove=bar(rail-.06,.022,px.y);
  c=mix(c,vec3(.5,.48,.45),steel); rough=mix(rough,.22,steel); c*=1.-.9*groove;
  float metal=steel;
  // ── rain ──
  float patchy=smoothstep(.25,.75,wide.b+.5*noise(vec2(q.x*.35,q.y*.11)));
  float wet=uWet*(.62+.38*patchy);
  float fringe=(noise(q*2.3)-.5)*.2+(noise(q*9.)-.5)*.1;
  float pool=uWet*smoothstep(.44,.74,patchy*.6+wear.b*.5+(1.-h)*.3-.28*on-.1+fringe);
  c*=mix(1.,.38,wet);
  rough=mix(rough,.3+.25*(1.-patchy),wet*.85);
  rough=mix(rough,.035,pool);
  vec2 slope=(shape.rg*2.-1.)*2.*(1.-.45*wet);
  vec2 ring=vec2(0.);
  #ifdef RINGS
  if(pool>.05&&far<26.){ for(int i=0;i<2;i++){ vec2 g=q*(2.1+float(i)*.9)+float(i)*7.3; vec2 cell=floor(g); float n=hash2(cell); float t=fract(uTime*1.3+n); vec2 o=fract(g)-.5-.3*(hash22(cell+floor(uTime*1.3+n))-.5); float r=length(o); float w=sin((r-t*.42)*70.)*smoothstep(.07,.0,abs(r-t*.42))*(1.-t); ring+=o/max(r,.01)*w*.09; } }
  #endif
  slope=mix(slope,ring+.006*vec2(noise(q*3.+uTime),noise(q*3.+9.-uTime))-.003,pool);
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  // what the small bumps do once they are too far to see
  rough=min(1.,rough+min(.14,far*.0016)*(1.-pool*.8));
  float ao=mix(shape.a,1.,pool);
  Surface s=Surface(c,rough,metal,0.,n,ao*under(vWay),vec3(0.));
  // cat's eyes: they only answer his own light
  vec2 stud=vec2(min(abs(abs(q.x)-1.85),abs(q.x-5.32)),(fract(q.y/9.+.32)-.5)*9.);
  float eyeOn=smoothstep(.075+px.x,.04,length(stud*vec2(1.,max(.5,1.-px.y))));
  vec3 hd=vAt-uHeadAt; float hl=length(hd);
  s.glow=eyeOn*uHead*smoothstep(.9,.99,dot(hd/hl,uHeadDir))*mix(vec3(1.,.92,.8),vec3(1.,.12,.05),step(3.,abs(q.x)))/(hl*hl*.06+14.)*2.;
  vec3 col=shade(s,vWay,v,vAt,vTurn);
  // the bike and the traffic, upside down in the wet
  vec2 sc=gl_FragCoord.xy/uSize;
  vec4 m=textureLod(uMirror,sc+slope*vec2(.12,.3)*(.3+.7*pool),rough*7.);
  float f=(.04+.96*pow(1.-max(dot(n,v),0.),5.))*mix(.55,1.,pool)*smoothstep(.75,.2,rough);
  col=mix(col,m.rgb/max(m.a,.01)*f+col*(1.-f)*.9,m.a*uMirrored*min(1.,f*6.));
  gl_FragColor=vec4(air(col,vAt,vWay),1.);
}`

const PAVED = /* glsl */ `${SEEN}
uniform sampler2D uPlaster;
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  vec2 q=vWay.xz; bool face=abs(vUp.x)>.5;
  float edge=min(min(abs(q.x+5.72),abs(q.x-15.4)),min(abs(q.x-5.75),abs(q.x-7.05)));
  bool kerb=face||edge<.17;
  vec3 c,n; float rough,ao;
  if(kerb){
    vec2 uv=face?vec2(vWay.y*.5,q.y*.33):q*.33;
    vec4 a=texture2D(uPlaster,uv);
    // the city paints them blue and white
    float band=step(.5,fract(q.y/2.4)); float chip=smoothstep(.42,.52,a.a+.25*noise(q.yy*3.+vWay.yx*9.));
    c=mix(vec3(.17,.165,.155),mix(vec3(.56,.57,.58),vec3(.028,.13,.42),band),chip)*(a.rgb*a.rgb*.8+.35);
    float gap=smoothstep(.02,.0,abs(fract(q.y/1.2)-.5)*1.2-.58+.0);
    c*=mix(.25,1.,gap); c*=.45+.55*smoothstep(-.02,.13,vWay.y);
    n=face?vUp:vec3(0.,1.,0.); rough=.55; ao=face?.7:.95;
  } else {
    vec2 uv=q/2.4; vec4 skin=texture2D(uSkin,uv),shape=texture2D(uShape,uv);
    c=skin.rgb*skin.rgb; rough=shape.b; ao=shape.a;
    vec2 slope=(shape.rg*2.-1.)*2.; n=normalize(vec3(-slope.x,1.,-slope.y));
    c*=.6+.7*noise(q*.45);
    float pool=uWet*smoothstep(.6,.8,noise(q*.55+3.)+.3*(1.-skin.a));
    c*=mix(1.,.5,uWet); rough=mix(rough,.42,uWet*.7); rough=mix(rough,.06,pool); n=normalize(mix(n,vec3(0.,1.,0.),pool*.9));
  }
  Surface s=Surface(c,min(1.,rough+far*.0015),0.,0.,n,ao,vec3(0.));
  gl_FragColor=vec4(air(shade(s,vWay,v,vAt,vTurn),vAt,vWay),1.);
}`

const GROWN = /* glsl */ `${SEEN}
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  vec2 q=vWay.xz; vec2 uv=q/3.;
  vec4 skin=texture2D(uSkin,uv),shape=texture2D(uShape,uv),skin2=texture2D(uSkin,uv.yx*.31+.2);
  vec3 c=skin.rgb*skin.rgb*(.5+1.4*skin2.g);
  // bare, trodden earth where people cut across
  float worn=smoothstep(.58,.78,fbm(q*.13+4.))*.9; worn=max(worn,smoothstep(1.4,.2,min(abs(q.x+8.2),abs(q.x-17.6))));
  c=mix(c,vec3(.075,.055,.036)*(.5+skin.a),worn*.8);
  vec2 slope=(shape.rg*2.-1.)*2.*mix(1.,.3,worn); vec3 n=normalize(vUp+vec3(-slope.x,0.,-slope.y));
  c*=mix(1.,.62,uWet);
  float rough=mix(shape.b,.38,uWet*.55);
  Surface s=Surface(c,min(1.,rough+far*.003),0.,0.,n,shape.a*.9,vec3(0.));
  // light comes through the blades towards you
  s.glow=c*uLampHue*.12*skin.a*smoothstep(26.,4.,abs(q.x-6.)-4.);
  gl_FragColor=vec4(air(shade(s,vWay,v,vAt,vTurn),vAt,vWay),1.);
}`

const FLOWS = /* glsl */ `
varying vec3 vAt;
uniform vec2 uAlong;
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); eye/=far;
  vec2 q=vAt.xz; vec2 n2=vec2(0.); float keep=1./(1.+far*.02);
  for(int i=0;i<4;i++){ float f=.22*pow(2.1,float(i)); vec2 d=vec2(cos(float(i)*1.9+.4),sin(float(i)*1.9+.4)); vec2 p=q*f+d*uTime*(.5+.25*float(i)); float a=noise(p),b=noise(p+vec2(.35,0.)),c=noise(p+vec2(0.,.35)); n2+=vec2(b-a,c-a)*(i<2?.34:.3)*(i<2?1.:keep); }
  vec3 n=normalize(vec3(-n2.x,1.,-n2.y));
  vec3 v=toWay(eye,uAlong),w=toWay(n,uAlong);
  vec3 r=reflect(-v,w); r.y=abs(r.y);
  float f=.02+.98*pow(1.-max(dot(w,v),0.),5.);
  // the lights of the far bank, drawn long by the water
  vec3 back=reflect(-eye,n); back.y=abs(back.y);
  float az=atan(back.x,-back.z)*26.; float id=floor(az); float on=step(.35,hash1(id));
  float bead=exp(-pow((fract(az)-.5)*3.4,2.))*on*exp(-back.y*9.);
  vec3 bank=mix(vec3(1.,.6,.26),mix(vec3(.45,.8,1.),vec3(1.,.3,.45),step(.5,hash1(id+3.))),step(.66,hash1(id+9.)))*bead*1.5;
  vec3 c=mix(vec3(.004,.011,.014)+uMid*.05,skyward(r)+bank,f);
  gl_FragColor=vec4(air(c,vAt,vec3(0.,30.,0.)),1.);
}`

/** The shade the bike throws: dark right under it, and a soft one away from each lamp. */
export const UNDER = /* glsl */ `
uniform vec4 uUnder; // side, along, and which way it points
float under(vec3 p){ vec2 d=p.xz-uUnder.xy; vec2 q=vec2(d.x*uUnder.w-d.y*uUnder.z,d.x*uUnder.z+d.y*uUnder.w); q.y-=.0; return 1.-.9*exp(-q.x*q.x*16.)*smoothstep(1.35,.45,abs(q.y)); }
float lampShade(vec3 p,vec3 l){ vec2 at=p.xz+l.xz*(.62/max(l.y,.12)); vec2 d=at-uUnder.xy; vec2 q=vec2(d.x*uUnder.w-d.y*uUnder.z,d.x*uUnder.z+d.y*uUnder.w); return 1.-.82*smoothstep(1.35,.5,length(q*vec2(3.1,1.05))); }
`

export function layGround(baked: Baked, options: { rings: boolean; lamps: number }) {
  const group = new THREE.Group()
  const under = { value: new THREE.Vector4(0, 0, 0, 1) }
  const mirror = { uMirror: { value: null as THREE.Texture | null }, uSize: { value: new THREE.Vector2(1, 1) }, uMirrored: { value: 0 } }
  const of = (g: Ground) => ({ uSkin: { value: g.skin }, uShape: { value: g.shape } })
  const defines = { LAMPS: options.lamps }
  const tar = lit(
    { vertex: LAID, before: UNDER, fragment: TAR, uniforms: { ...of(baked.asphalt), uWear: { value: baked.wear }, ...mirror, uUnder: under }, defines: { ...defines, SHADOW: 1, ...(options.rings ? { RINGS: 1 } : {}) } },
  )
  const paved = lit({ vertex: LAID, fragment: PAVED, uniforms: { ...of(baked.paving), uPlaster: { value: baked.plaster.skin } }, defines })
  const grown = lit({ vertex: LAID, fragment: GROWN, uniforms: of(baked.grass), defines })
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m)
    mesh.matrixAutoUpdate = false
    group.add(mesh)
    return mesh
  }

  const [greenFrom, greenTo] = GREEN
  const [bridgeFrom, bridgeTo] = BRIDGE
  const PIECE = 160
  const each = (from: number, to: number, lay: (a: number, b: number) => void) => {
    for (let s = from; s < to; s += PIECE) lay(s, Math.min(to, s + PIECE))
  }
  const END = bridgeTo + 260
  each(-120, END, (a, b) => {
    add(strip(a, b, 4, [[-5.6, 0], [-1.85, 0.02], [1.85, 0.02], [5.65, 0]]), tar)
    add(strip(a, b, 4, [[7.15, 0], [10.9, 0.02], [15.3, 0]]), tar)
    add(strip(a, b, 4, [[5.65, 0], [5.68, 0.2], [5.9, 0.22], [6.9, 0.22], [7.12, 0.2], [7.15, 0]]), paved)
  })
  const side = (from: number, to: number, left: number, right: number) =>
    each(from, to, (a, b) => {
      add(strip(a, b, 4, [[left, 0.17], [-5.9, 0.17], [-5.63, 0.16], [-5.6, 0]]), paved)
      add(strip(a, b, 4, [[15.3, 0], [15.33, 0.16], [15.6, 0.17], [right, 0.17]]), paved)
    })
  side(-120, greenFrom, -12, 21)
  side(greenFrom, greenTo, -8.2, 17.6)
  side(greenTo, RIVER_FROM, -12, 21)
  side(RIVER_FROM, bridgeFrom, -9.4, 21)
  side(bridgeFrom, bridgeTo, -9.6, 19.2)
  side(bridgeTo, END, -12, 21)
  // The Maidan rolls a little, so lamp light catches it.
  const roll = (s: number, x: number) => (Math.abs(x - 6) < 16 ? 0 : 0.35 * Math.sin(s * 0.05 + x * 0.13) + 0.25 * Math.sin(s * 0.021 - x * 0.07))
  each(greenFrom, greenTo, (a, b) => {
    add(strip(a, b, 5, [[-130, 0.9], [-70, 0.5], [-38, 0.35], [-20, 0.2], [-12, 0.16], [-8.2, 0.16]], roll), grown)
    add(strip(a, b, 5, [[17.6, 0.16], [22, 0.16], [32, 0.25], [52, 0.35], [80, 0.5], [140, 0.9]], roll), grown)
  })
  // The bank down to the water, and the land behind the houses
  each(RIVER_FROM, bridgeFrom, (a, b) => add(strip(a, b, 6, [[-16, -7.6], [-11.5, -2.2], [-9.4, -0.6]]), grown))
  for (const [a, b] of [[-120, greenFrom], [greenTo, RIVER_FROM]]) each(a, b, (c, d) => add(strip(c, d, 8, [[-90, 0], [-12, 0]]), grown))
  for (const [a, b] of [[-120, greenFrom], [greenTo, bridgeFrom]]) each(a, b, (c, d) => add(strip(c, d, 8, [[21, 0], [140, 0]]), grown))
  each(bridgeTo, END, (a, b) => add(strip(a, b, 8, [[-300, -0.2], [-12, 0], [21, 0], [300, -0.2]]), grown))

  const middle = place((bridgeFrom + bridgeTo) / 2, 0, 0, [0, 0, 0])
  const a = headingAt(bridgeFrom + 50)
  const water = new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2).translate(middle[0], -7.4, middle[2])
  const river = add(water, lit({ vertex: 'varying vec3 vAt; void main(){ vAt=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragment: FLOWS, uniforms: { uAlong: { value: new THREE.Vector2(Math.sin(a), Math.cos(a)) } } }))
  return { group, under: under.value, mirror, river, tar }
}
