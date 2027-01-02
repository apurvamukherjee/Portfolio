import * as THREE from 'three'
import type { Baked } from './bake'
import { lit, WALLS } from './shade'
import { headingAt, place } from './way'

/**
 * The houses. Each is one box; everything on it is worked out where it is looked at: windows set back in
 * the wall, rooms behind them, shutters, rolled-down shops. So a street of sixty costs one draw.
 */

/** 0 old plaster with shutters, 1 brick, 2 glass office, 3 flats with long balconies, 4 warehouse. */
export type Style = 0 | 1 | 2 | 3 | 4
export interface House {
  s: number
  /** The side of its front, and which way it goes back from there. */
  side: number
  back: 1 | -1
  wide: number
  high: number
  deep: number
  style: Style
  hue: string
  seed: number
  /** How many of its windows are lit, 0 to 1. */
  awake?: number
}

/** For the long wall pictures: the same thing, flattened against the wall. */
export const flat = { uFlat: { value: 0 } }
export const FLAT = /* glsl */ `
uniform float uFlat;
vec4 stand(vec3 at,vec3 way){
  if(uFlat==0.) return projectionMatrix*viewMatrix*vec4(at,1.);
  float near=(way.x-6.)*sign(uFlat);
  return vec4((way.z-(${WALLS.from.toFixed(1)}))/${WALLS.long.toFixed(1)}*2.-1.,way.y/${WALLS.high.toFixed(1)}*2.-1.,near>9.?clamp(near/160.,0.,.99):2.,1.);
}`

const FACE = /* glsl */ `${FLAT}
attribute vec4 spot; attribute vec2 way; attribute vec4 size; attribute vec4 look; attribute vec3 hue;
varying vec3 vAt,vWay,vUp,vQ; varying vec2 vTurn; flat varying vec3 vHue; flat varying vec4 vLook; flat varying vec2 vSize; flat varying float vFace;
void main(){
  vec3 p=position*vec3(size.w,size.y,size.x); // across, up, along
  p.x*=spot.w;
  vec2 t=vec2(sin(spot.z),cos(spot.z)); vTurn=t;
  vec3 at=vec3(spot.x,0.,spot.y)+vec3(t.y,0.,t.x)*p.x+vec3(t.x,0.,-t.y)*p.z; at.y=p.y+size.z;
  vAt=at; vWay=vec3(way.y+p.x,p.y+size.z,way.x+p.z);
  vUp=vec3(normal.x*spot.w,normal.y,normal.z);
  vFace=abs(normal.x)>.5?0.:(normal.y>.5?2.:1.);
  vQ=vec3(vFace<.5?p.z+size.x*.5:p.x*spot.w,p.y,0.);
  vSize=vec2(vFace<.5?size.x:size.w,size.y); vLook=look; vHue=hue;
  gl_Position=stand(at,vWay);
}`

const WALL = /* glsl */ `
uniform sampler2D uSkin,uShape; uniform float uFlat;
varying vec3 vAt,vWay,vUp,vQ; varying vec2 vTurn; flat varying vec3 vHue; flat varying vec4 vLook; flat varying vec2 vSize; flat varying float vFace;
float rect(vec2 p,vec2 b){ vec2 d=abs(p)-b; return max(d.x,d.y); }
/** A room behind a pane: where the eye's ray lands in it. */
vec3 room(vec2 p,vec3 v,vec2 cell,float deep,float id,vec3 hue){
  vec3 d=vec3(-v.xy,v.z); // in is +z
  vec3 o=vec3(p,0.); vec3 inv=1./max(abs(d),vec3(1e-3));
  vec3 wall=vec3(cell*.5,deep); float tx=(wall.x-o.x*sign(d.x))*inv.x,ty=(wall.y-o.y*sign(d.y))*inv.y,tz=deep*inv.z;
  float t=min(tx,min(ty,tz)); vec3 h=o+d*t;
  float lamp=1./(1.+dot(h-vec3(0.,cell.y*.42,deep*.5),h-vec3(0.,cell.y*.42,deep*.5))*.35);
  vec3 c=hue*(.35+.9*lamp);
  if(t==ty) c*=d.y>0.?1.25:.45; else if(t==tx) c*=.72;
  else { vec2 f=fract(h.xy*vec2(1.1,.9)+id*7.); c*=mix(1.,.45+.5*hash1(id+floor(h.x*1.1)),step(.28,f.x)*step(.3,f.y)*step(h.y,cell.y*.22)); }
  // someone up late, a chair, a fan: dark shapes half way in
  float tf=deep*.45*inv.z; vec2 g=(o+d*tf).xy; float who=hash1(id*3.3);
  if(tf<t&&who>.55){ vec2 a=g-vec2((who-.77)*2.4,-cell.y*.5); float man=min(length((a-vec2(0.,1.55))/vec2(.13,.16))-1.,max(abs(a.x)-.24+a.y*.03,a.y-1.38)); c*=mix(.12,1.,smoothstep(-.02,.06,man)); }
  return c;
}
vec3 wake(float n){ return n<.6?vec3(1.,.62,.27):n<.8?vec3(1.,.8,.52):n<.93?vec3(.55,.86,1.):vec3(1.,.28,.55); }
void main(){
  vec3 eye=cameraPosition-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  if(uFlat!=0.) v=normalize(vUp+vec3(0.,-.15,.05));
  // the eye in the wall's own frame: along, up, out
  vec3 e=vFace<.5?vec3(v.z,v.y,v.x*vUp.x):vec3(v.x*sign(vQ.x+1e-4),v.y,v.z*vUp.z); e.z=max(e.z,.02);
  vec2 q=vQ.xy; float px=clamp(max(fwidth(q.x),fwidth(q.y)),.002,2.);
  float style=vLook.x,seed=vLook.y,awake=vLook.z;
  vec2 tile=q/3.+seed; vec4 skin=texture2D(uSkin,tile),shape=texture2D(uShape,tile);
  vec3 base=vHue*(skin.rgb*skin.rgb*.9+.28);
  float h=skin.a,rough=shape.b,metal=0.,coat=0.,ao=1.; vec3 glow=vec3(0.);
  vec2 slope=(shape.rg*2.-1.)*1.6;
  bool brick=style==1.||style==4.;
  if(brick){ vec2 b=q*vec2(4.3,13.); b.x+=mod(floor(b.y),2.)*.5; vec2 f=abs(fract(b)-.5); float m=smoothstep(.5,.42,f.x)*smoothstep(.5,.34,f.y); float fade=smoothstep(.09,.02,px); base*=mix(1.,mix(.42,.75+.5*hash2(floor(b)+seed),m),fade); slope+=vec2(f.x>.43?sign(fract(b.x)-.5):0.,f.y>.36?sign(fract(b.y)-.5):0.)*.5*fade; }
  float ground=style==4.?6.:4.5;
  if(vFace>1.5){ // roof
    Surface s=Surface(base*.35,.9,0.,0.,vec3(0.,1.,0.),.9,vec3(0.));
    gl_FragColor=vec4(air(shade(s,vWay,v,vAt,vTurn),vAt,vWay),1.); return;
  }
  float front=vFace<.5?1.:0.;
  float fh=style==4.?4.6:3.5; float floors=max(1.,floor((vSize.y-ground-.7)/fh)); fh=(vSize.y-ground-.7)/floors;
  float bw=style==2.?1.9:style==3.?3.6:style==4.?4.4:3.1; float bays=max(1.,floor(vSize.x/bw)); bw=vSize.x/bays;
  float col=floor(q.x/bw); float x=q.x-(col+.5)*bw;
  float id; vec2 c,b,cell; float open_=1.;
  float y=q.y-ground; float row=floor(y/fh);
  bool shop=y<0.;
  float top=step(floors*fh,y);
  if(shop){ id=col*3.7+seed*17.+.3; c=vec2(x,q.y-1.55); b=vec2(bw*.5-.28,1.5); cell=vec2(bw,3.1); if(style==4.){ c.y=q.y-2.1; b=vec2(bw*.5-.7,2.05); } }
  else { id=col+row*31.7+seed*13.1; c=vec2(x,y-(row+.5)*fh+.05); cell=vec2(bw,fh); b=style==2.?vec2(bw*.5-.09,fh*.5-.42):style==3.?vec2(bw*.5-.5,.78):style==4.?vec2(.95,1.15):vec2(.58,1.08); }
  // on the blind side of a house only a few windows were ever put in
  if(front<.5) open_=step(.62,hash1(id*1.9+5.))*(shop?0.:1.);
  float n=hash1(id);
  // ── old plaster: pilasters, sills, a line at every floor ──
  float relief=0.;
  if(style==0.||style==4.){
    float pil=abs(abs(x)-bw*.5); relief=smoothstep(.24+px,.24-px,pil)*(shop?.6:1.);
    base*=1.+.22*relief; float edge=smoothstep(.05+px,.0,abs(pil-.24)); base*=1.-.5*edge;
  }
  if(!shop&&style!=2.){ float l=abs(y-row*fh-.1); base*=1.+.3*smoothstep(.12+px,.12-px,l); base*=1.-.55*smoothstep(.14+px,.02,abs(y-row*fh+.1)); }
  // years of rain under every sill
  float run=noise(vec2(q.x*2.6+seed*9.,q.y*.22+seed))*noise(vec2(q.x*7.,q.y*.5)); base*=1.-.62*smoothstep(.22,.6,run);
  base*=mix(.45,1.,smoothstep(0.,2.4,q.y)*.5+.5);
  vec3 nrm=vec3(-slope*.7,1.);
  // ── the opening ──
  float arch=b.y; if((style==0.&&mod(seed*7.,2.)<1.||style==4.)&&!shop){ arch=b.y-.25+sqrt(max(0.,1.-pow(min(1.,abs(c.x)/b.x),2.)))*.25; }
  float d=max(abs(c.x)-b.x,max(c.y-arch,-c.y-b.y)); if(open_<.5||top>.5) d=9.;
  float frame=smoothstep(.13+px,.13-px,d)*step(0.,d); base*=1.+.35*frame*(style==2.?0.:1.);
  // shutters, folded back or shut
  bool shuttered=style==0.||style==1.&&seed>.5; float shut=shuttered&&!shop?step(.74,hash1(id+2.2)):0.;
  if(shuttered&&!shop&&open_>.5&&top<.5){
    float sx=abs(c.x)-b.x-.06-b.x*.42; float leaf=max(abs(sx)-b.x*.42,abs(c.y)-b.y); if(shut>.5) leaf=max(abs(c.x)-b.x,abs(c.y)-b.y);
    if(leaf<0.&&(shut>.5||d>0.)){ float lv=fract(q.y*11.); float fade=smoothstep(.06,.015,px); base=mix(vec3(.02,.1,.075),vec3(.05,.06,.11),step(.5,seed))*(.6+.5*hash1(id+4.))*mix(.75,.45+.7*lv,fade); nrm=vec3(0.,(lv-.35)*1.1*fade,1.); rough=.55; if(shut>.5) d=9.; if(abs(leaf)<.04) base*=.5; }
  }
  if(shop&&d<0.){
    bool door=style!=2.&&n>.86; float lit_=style==2.?1.:step(1.-vLook.w,hash1(id+.7));
    if(style==4.||(!door&&lit_<.5)){ // rolled down for the night
      float rib=sin(c.y*46.); float fade=smoothstep(.05,.012,px); base=mix(vec3(.09,.1,.115),vec3(.12,.085,.06),step(.6,hash1(id+6.)))*(.7+.5*skin.g)*(1.+.25*rib*fade); nrm=vec3(0.,cos(c.y*46.)*.55*fade,1.); rough=.42; metal=.6; coat=0.;
      if(style==4.){ base=vec3(.05,.032,.022)*(1.+.3*hash1(floor(c.x*5.))); metal=0.; rough=.7; nrm=vec3(0.,0.,1.); }
      ao=.35+.65*smoothstep(0.,.3,-d); d=9.;
    } else if(door){ base=mix(vec3(.12,.025,.02),vec3(.02,.06,.05),step(.93,n))*(.7+.6*step(.12,abs(fract(c.y*.9)-.5))); rough=.4; coat=.3; d=9.; }
  }
  if(d<0.){
    float deep=style==2.?.06:shop?.35:.24; vec2 p=c-e.xy/e.z*deep;
    float in_=max(abs(p.x)-b.x,max(p.y-arch,-p.y-b.y));
    if(in_>0.){ base=base*.55; ao=.5; nrm=vec3(-sign(p.x)*step(abs(p.y),b.y)*.8,p.y>0.?-.6:.6,.5); }
    else {
      float bars=min(abs(p.x),shop?9.:abs(p.y-b.y*.35)); if(style==2.) bars=9.; if(shop&&style!=2.) bars=abs(abs(p.x)-b.x*.33);
      float bar=smoothstep(.035+px,.035-px,min(bars,-in_-.02));
      float on=shop?1.:step(1.-awake,hash1(id+.7)); vec3 hue=wake(hash1(id+1.3)); if(style==2.) hue=mix(vec3(.5,.9,1.),vec3(.8,.95,1.),n);
      if(shop) hue=mix(vec3(1.,.66,.32),vec3(.62,1.,.86),step(.7,n));
      vec3 inside=vec3(0.);
      if(on>.5){
        inside=room(p,e,cell,shop?4.5:3.4,id,hue)*(shop?1.35:style==2.?.6:1.05);
        if(shop){ // shelves of things
          float t=2.6/e.z; vec2 g=p-e.xy*t; vec2 k=vec2(g.x*5.,g.y*2.2); float it=hash2(floor(k)+id); float goods=step(.12,fract(k.x))*step(fract(k.y),.35+.5*it)*step(abs(g.y),1.2);
          float near=smoothstep(.034,.007,px); goods*=near; inside*=mix(.72,1.,near); inside*=mix(1.,.3+.85*it,goods*.7); inside=mix(inside,inside*mix(vec3(1.,.4,.25),vec3(.5,.9,.6),it),goods*.5);
        } else if(hash1(id+8.)>.45&&style!=2.){ // a curtain, half drawn
          float cx=p.x*sign(hash1(id+6.)-.5)+b.x*(hash1(id+5.)*1.2-.2); float fold=.75+.25*sin(p.x*38.); inside=mix(inside,hue*.55*fold,smoothstep(-.02,.02,cx)); }
        if(hue.b>.9&&style!=2.) inside*=.72+.28*noise(vec2(uTime*3.,id)); // a television
      }
      base=vec3(.006,.008,.011); rough=.05; metal=0.; coat=0.; nrm=vec3((hash1(id+2.)-.5)*.02,(hash1(id+3.)-.5)*.02,1.);
      glow=inside*(1.-.9*bar); base=mix(base,vHue*.25,bar); rough=mix(rough,.6,bar);
    }
  }
  // the box of an air conditioner under some
  if(!shop&&front>.5&&top<.5&&hash1(id+7.)>.72&&style!=2.&&style!=4.){ vec2 a=c-vec2(.1,-b.y-.36); float k=rect(a,vec2(.42,.27)); if(k<0.){ base=vec3(.3,.3,.29)*(.55+.45*skin.g); rough=.5; nrm=vec3(0.,0.,1.); glow=vec3(0.); float fan=length(a+vec2(.12,0.)); base*=fan<.2?.35+.25*step(.5,fract(fan*30.)):1.; } base*=1.-.6*smoothstep(.2,0.,k)*step(0.,k)*step(a.y,0.); }
  // a wire or three, and a pipe down the corner
  float pipe=abs(q.x-.35)-.06; if(front>.5&&style!=2.&&pipe<0.){ base=vec3(.1,.08,.07); nrm=vec3(-(q.x-.35)/.06,0.,.4); glow=vec3(0.); }
  if(top>.5){ base*=1.15; }
  vec3 w=normalize(nrm); vec3 nn=vFace<.5?vec3(w.z*vUp.x,w.y,w.x):vec3(w.x*sign(vQ.x+1e-4),w.y,w.z*vUp.z);
  Surface s=Surface(base,clamp(rough,.04,1.),metal,coat,normalize(nn),ao,glow);
  vec3 seen=shade(s,vWay,v,vAt,vTurn);
  if(uFlat!=0.){ gl_FragColor=vec4(seen,1.); return; }
  gl_FragColor=vec4(air(seen,vAt,vWay),1.);
}`

/** The box: front, two sides and roof. Its front is at 0, and it goes back from there. */
function shell() {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0)
  // Drop the floor, which nobody sees.
  const idx = Array.from(g.index!.array)
  const nor = g.attributes.normal
  const kept: number[] = []
  for (let i = 0; i < idx.length; i += 3) if (nor.getY(idx[i]) > -0.5) kept.push(idx[i], idx[i + 1], idx[i + 2])
  g.setIndex(kept)
  return g
}

export function buildHouses(houses: House[], baked: Baked, shopsOpen: (h: House) => number, lamps: number) {
  const base = shell()
  const material = lit({ vertex: FACE, fragment: WALL, uniforms: { ...flat, uSkin: { value: baked.plaster.skin }, uShape: { value: baked.plaster.shape } }, defines: { LAMPS: Math.min(1, lamps) } }, { side: THREE.DoubleSide })
  const group = new THREE.Group()
  // In runs of road, so that what is behind him is not drawn.
  const runs = new Map<number, House[]>()
  for (const h of houses) {
    const key = Math.floor(h.s / 220)
    runs.set(key, [...(runs.get(key) ?? []), h])
  }
  for (const run of runs.values()) {
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.attributes.position)
    g.setAttribute('normal', base.attributes.normal)
    const spot: number[] = [], way: number[] = [], size: number[] = [], look: number[] = [], hue: number[] = []
    const box = new THREE.Box3()
    for (const h of run) {
      const [x, , z] = place(h.s, h.side, 0, [0, 0, 0]) as number[]
      spot.push(x, z, headingAt(h.s), h.back)
      way.push(h.s, h.side)
      size.push(h.wide, h.high, 0, h.deep)
      look.push(h.style, h.seed, h.awake ?? 0.3, shopsOpen(h))
      hue.push(...new THREE.Color(h.hue).toArray())
      const r = h.wide + h.deep
      box.expandByPoint(new THREE.Vector3(x - r, 0, z - r)).expandByPoint(new THREE.Vector3(x + r, h.high, z + r))
    }
    g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spot), 4))
    g.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(way), 2))
    g.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(size), 4))
    g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(look), 4))
    g.setAttribute('hue', new THREE.InstancedBufferAttribute(new Float32Array(hue), 3))
    g.instanceCount = run.length
    g.boundingSphere = box.getBoundingSphere(new THREE.Sphere())
    const mesh = new THREE.Mesh(g, material)
    mesh.matrixAutoUpdate = false
    group.add(mesh)
  }
  return group
}
