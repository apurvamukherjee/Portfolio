import * as THREE from 'three'
import type { Baked } from './bake'
import { lit } from './shade'
import { STUFF, stuffAt } from './stuff'

/** The material of everything sculpted: the bike, me, the traffic. One shader, and a list of what things are made of. */

export const BONES = 13

const VERTEX = /* glsl */ `
#define KINDS ${STUFF.length}
attribute vec2 look;
uniform vec4 uHue[KINDS]; uniform vec4 uFeel[KINDS];
uniform float uFlip;
varying vec3 vAt,vWay,vUp,vOwn,vOwnUp; varying vec2 vTurn; varying float vSky;
flat varying vec4 vHue; flat varying vec4 vFeel; flat varying float vKind;
#ifdef TRAFFIC
attribute vec4 spot; attribute vec3 way; attribute vec4 mood;
flat varying vec4 vMood;
#else
uniform vec3 uOrigin; uniform vec2 uWayAt,uTurn;
#endif
#ifdef BONED
attribute vec3 bone; uniform mat4 uBones[${BONES}];
#endif
void main(){
  int k=int(look.y+.5); vHue=uHue[k]; vFeel=uFeel[k]; vKind=look.y; vSky=look.x/255.;
  vOwn=position; vOwnUp=normal; vec3 p=position,n=normal;
  #ifdef BONED
  mat4 b=uBones[int(bone.x+.5)]*(1.-bone.z/255.)+uBones[int(bone.y+.5)]*(bone.z/255.);
  p=(b*vec4(p,1.)).xyz; n=mat3(b)*n;
  #endif
  #ifdef TRAFFIC
  vMood=mood; vec2 t=vec2(sin(spot.w),cos(spot.w)); vec2 f=vec2(sin(way.z),cos(way.z));
  vec3 at=vec3(f.y*p.x-f.x*p.z,p.y,f.x*p.x+f.y*p.z); n=vec3(f.y*n.x-f.x*n.z,n.y,f.x*n.x+f.y*n.z);
  // from its own frame (-z is forward) to the world
  at+=spot.xyz; vec3 d=at-spot.xyz; vTurn=t;
  vWay=vec3(way.y+d.x*t.y+d.z*t.x,at.y,way.x+d.x*t.x-d.z*t.y);
  #else
  vec3 at=(modelMatrix*vec4(p,1.)).xyz; n=mat3(modelMatrix)*n; vec3 d=at-uOrigin; vTurn=uTurn;
  vWay=vec3(uWayAt.y+d.x*vTurn.y+d.z*vTurn.x,at.y,uWayAt.x+d.x*vTurn.x-d.z*vTurn.y);
  #endif
  vAt=at; vUp=n;
  gl_Position=projectionMatrix*viewMatrix*vec4(at.x,at.y*uFlip,at.z,1.);
}`

const FRAGMENT = /* glsl */ `
uniform sampler2D uSkin,uShape,uDecal; uniform float uFlip,uBrake,uDecalPx,uMask; uniform vec2 uSpin; uniform float uAmber;
varying vec3 vAt,vWay,vUp,vOwn,vOwnUp; varying vec2 vTurn; varying float vSky;
flat varying vec4 vHue; flat varying vec4 vFeel; flat varying float vKind;
#ifdef TRAFFIC
flat varying vec4 vMood;
#endif
bool is(float k){ return abs(vKind-k)<.5; }
// Where on the sheet a word is found on the left side: turned over in its own place, so that it still reads
vec2 turnedOver(float z,float y){
  if(z>.44&&z<.66&&y>.42&&y<.56){ vec2 m=vec2(.5455,.4875),d=vec2(.843,.537),n=vec2(-.537,.843),q=vec2(z,y)-m; q=m-d*dot(q,d)+n*dot(q,n); return q; }
  float mid=y>.84&&z>.5?.8085:y>.76&&z<.3?.063:y>.69&&z>.9?1.053:y>.38&&z>.85&&z<1.2?.9966+(y-.5)*.27:y<.25?.708:z>1.2?1.31:z>.6?.676:-9.;
  return vec2(mid<-1.?-9.:2.*mid-z,y); }
void main(){
  vec3 seat=cameraPosition*vec3(1.,uFlip,1.);
  vec3 eye=seat-vAt; float far=length(eye); vec3 v=toWay(eye/far,vTurn);
  vec3 up=normalize(vUp); vec3 n=toWay(up,vTurn);
  vec3 c=vHue.rgb; float rough=vFeel.x,metal=vFeel.y,coat=vFeel.z; vec3 glow=c*vHue.a;
  float fine=smoothstep(9.,2.5,far);
  #ifndef TRAFFIC
  // cloth, leather and rubber have a grain
  if(rough>.48&&metal<.5&&fine>0.){
    vec3 a=abs(vUp); vec2 uv=(a.y>a.x&&a.y>a.z?vOwn.xz:a.x>a.z?vOwn.zy:vOwn.xy)*(rough>.7?3.4:2.2);
    vec4 g=texture2D(uShape,uv); vec3 t=vec3((g.rg*2.-1.)*1.1*fine,0.); n=normalize(n+vec3(t.x,t.y,t.x*.5));
    c*=.7+.6*texture2D(uSkin,uv).r; rough=clamp(rough+(g.b-.85)*.5,.2,1.);
  }
  if(is(CARBON)){ vec2 w=(abs(vUp.x)>.5?vOwn.zy:vOwn.xz)*190.; float tw=step(.5,fract((floor(w.x)+floor(w.y))*.25)); c*=.55+1.1*tw*fine; n=normalize(n+vec3((tw-.5)*.1,(tw-.5)*.08,0.)*fine); }
  if(is(QUILT)){ // sewn in diamonds, each a small cushion
    vec2 q=vec2(-vOwn.z*.95+vOwn.y*.3,vOwn.y*.96+vOwn.z*.28)*vec2(37.,44.); vec2 f=fract(q)-.5; vec2 e=abs(f); float seam=smoothstep(.5,.4,max(e.x,e.y)); float flat_=smoothstep(.2,.16,max(e.x,e.y));
    vec2 tilt=e.x>e.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)); vec3 lean=vec3(0.,tilt.y*.96+tilt.x*.3,-tilt.x*.95+tilt.y*.28); n=normalize(n+toWay(lean*.55*(1.-flat_)*seam,vTurn)*fine); c*=.35+.75*seam+.25*flat_; }
  if(is(RUBBER)&&uSpin.y>0.){ // the cut of the tyre
    vec2 w=vOwn.yz; float ang=atan(w.x,w.y); float side=vOwn.x/uSpin.y; float r=length(w);
    float g=abs(fract(ang*5.41+abs(side)*1.25*sign(side)*sign(side))-.5); float cut_=smoothstep(.05,.03,g)*smoothstep(.06,.14,abs(side))*smoothstep(.92,.84,abs(side));
    float mid=smoothstep(.035,.02,abs(abs(fract(ang*2.7)-.5)*.5-.1))*smoothstep(.12,.1,abs(side)); cut_=max(cut_,mid*.8)*step(.24,r);
    c*=1.-.8*cut_; rough=mix(rough,.95,cut_); rough-=.3*uWet*(1.-cut_); }
  #ifdef BONED
  if(is(BAG)&&vUp.z>.3){ vec2 uv=vec2(vOwn.x/.36+.5,(vOwn.y-.9)/.5); if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ vec4 t=texture2D(uDecal,uv*vec2(.2,.3333)); c=mix(c,t.rgb/max(t.a,.01),t.a); glow+=t.rgb*t.a*.04; } }
  #else
  // ── stickers ──
  if(uSpin.y==0.){
    float face=abs(vOwn.x); vec2 uv=vec2(0.); float k=0.; vec3 own=normalize(vOwnUp);
    if(own.x*sign(vOwn.x)>.45&&face>.05){ vec2 q=vOwn.x<0.?turnedOver(-vOwn.z,vOwn.y):vec2(-vOwn.z,vOwn.y); uv=vec2((q.x+.35)/1.95,q.y/1.3*.66667+.33333); k=1.; }
    else if(own.z<-.35&&-vOwn.z>1.2&&vOwn.y>.84){ uv=vec2(.2+(.5-vOwn.x/.3)*.16,(vOwn.y-.8)/.2*.3333); k=step(uv.y,.33); }
    else if(own.y>.3&&abs(vOwn.x)<.085){ float z=-vOwn.z; bool tail=z<.3; k=tail?step(-.2,z)*step(z,-.04):step(.55,z)*step(z,.8); uv=vec2(.36+(vOwn.x/.3+.5)*.3,(tail?(z+.2)/.16*.3:.33+(z-.55)/.25*.67)*.3333); }
    if(is(PLATE)){ float back_=vOwn.z>0.?1.:-1.; uv=vec2(.36+.065*((vOwn.y-(back_>0.?.643:.682))/(back_>0.?.1:.066)+.5),.17+.15*(.5-back_*vOwn.x/(back_>0.?.2:.17))); k=step(.5,own.z*back_); }
    bool painted=is(PLATE)||is(PAINT)||is(SATIN)||is(ALLOY)||is(GUNMETAL);
    if(is(ALLOY)&&(vOwn.y<.42||vOwn.y>.62)) k=0.;
    if(k>0.&&painted&&uv.x>0.){ vec4 t=textureLod(uDecal,uv,max(0.,log2(max(length(dFdx(vOwn)),length(dFdy(vOwn)))*uDecalPx))); c=mix(c,t.rgb/max(t.a,.01),t.a); rough=mix(rough,.34,t.a); metal*=1.-t.a; glow+=t.rgb*t.a*.035; }
  } else if(is(STEEL)||is(ALLOY)){
    // discs are drilled, and turned bright where the pads run
    float r=length(vOwn.yz),a=atan(vOwn.z,vOwn.y); float big=uSpin.y>.07?1.:0.; if(abs(vOwnUp.x)>.5){
      float row=big>.5?(r-.094)/.0105:(r-.131)/.0115; float k=a*(big>.5?2.5465:2.5465)+floor(row+.5)*.3333; float hole=length(vec2((fract(k)-.5)*(big>.5?.0369:.0514),(fract(row+.5)-.5)*.0115)); hole=is(STEEL)?smoothstep(.0042,.0034,hole)*step(abs(row),1.45):step(.5,fract(a*9.55))*smoothstep(.0035,.003,abs(r-.0535)); if(is(STEEL)){ c=vec3(.66,.65,.63); metal=.72; } c*=1.-.94*hole; metal*=1.-hole; c*=.9+.12*sin(r*1500.)*clamp(.0016/max(fwidth(r),1e-5)-.4,0.,1.); rough=.3; }
  } else if(is(SATIN)){
    // round the rim, low down, where it can be read while he stands
    float r=length(vOwn.yz),a=atan(-vOwn.z*sign(vOwn.x),-vOwn.y); if(r>.2025&&r<.2275&&abs(a)<.6){ vec2 uv=vec2(.66+.3333*(a/1.2+.5),0.); uv.y=(uSpin.y>.07?.25:.0833)-((r-.215)/.025)*.083; vec4 t=texture2D(uDecal,uv); c=mix(c,t.rgb/max(t.a,.01),t.a); }
  }
  #endif
  #endif
  float brake=uBrake;
  #ifdef TRAFFIC
  brake=vMood.x; if(is(STOP)) { gl_FragColor=vec4(air(vec3(1.,.02,.01)*(.9+7.*brake),vAt,vWay),1.); return; } if(is(YELLOW)) c*=.8+.4*vMood.y; if(is(LAMP)) glow*=vMood.z; if(is(LIT)) { glow*=.7+.6*step(.5,fract(vOwn.z*.87)); }
  if(is(YELLOW)||is(BLUE)||is(GREEN)||is(CREAM)){ float dirt=texture2D(uSkin,(abs(vUp.x)>.5?vOwn.zy:vOwn.xy)*.4).r; c*=.45+.9*dirt*dirt; rough=mix(.75,rough,dirt); coat*=dirt; }
  #endif
  if(is(STOP)){ float rib=.72+.28*smoothstep(.2,.5,abs(fract(vOwn.y*130.)-.5)); float mid=exp(-pow(vOwn.x/.034,2.)-pow((vOwn.y-.862)/.018,2.)); glow=vec3(1.,.012,.008)*rib*((.12+.18*step(1.,uHead))*(1.+3.*mid)+brake*(3.+9.*mid)); c=vec3(.25,.004,.003); }
  if(is(AMBER)){ glow=c*uAmber*7.; c*=.1; }
  #ifdef TRAFFIC
  if(is(LAMP)) glow*=6.;
  #else
  if(is(LAMP)){ // one lamp behind clear glass: silver facets when it is off
    float lit_=min(1.,uHead*.01); vec2 q=vec2(vOwn.x,vOwn.y-.79); float core=exp(-dot(q*vec2(1.,1.35),q*vec2(1.,1.35))*900.);
    float ribs=sin(vOwn.x*420.)*.5+.5; c=mix(vec3(.5,.5,.48),vec3(.8),ribs*.5); metal=1.; rough=.16; coat=1.; n=normalize(n+vec3((ribs-.5)*.5,-.25+.2*sin(vOwn.y*150.),0.)); glow=vec3(1.,.95,.84)*lit_*(1.1+14.*core); }
  #endif
  if(is(EYES)) glow=vec3(.8,.9,1.)*2.6;
  if(is(SCREEN)){ float f=pow(1.-max(dot(n,v),0.),3.); if(dot(n,v)<0.) { n=-n; f=pow(1.-max(dot(n,v),0.),3.); } gl_FragColor=vec4(around(vWay,reflect(-v,n),.05)*(.05+.9*f)+vec3(.0015,.002,.003),.74+.24*f); return; }
  Surface s=Surface(c,rough,metal,coat,n,vSky,glow);
  vec3 col=shade(s,vWay,v,vAt,vTurn);
  #ifndef TRAFFIC
  // a thin edge of sky round him, so black on black still reads
  float rim=pow(1.-max(dot(n,v),0.),3.5)*vSky*(.35+.65*max(n.y,0.)); col+=rim*min(uMid*1.1+uLow*.2+vec3(.012),vec3(.085))*(1.-.6*coat);
  #endif
  if(uFlip<0.){ gl_FragColor=vec4(air(col,vec3(vAt.x,-vAt.y,vAt.z),vWay),1.); return; }
  gl_FragColor=vec4(air(col,vAt,vWay),uMask);
}`

const KINDS = ['PAINT', 'CARBON', 'RUBBER', 'HELMET', 'BAG', 'STOP', 'AMBER', 'LAMP', 'EYES', 'SCREEN', 'YELLOW', 'BLUE', 'GREEN', 'CREAM', 'LIT', 'SATIN', 'ALLOY', 'GUNMETAL', 'IRON', 'STEEL', 'PLATE', 'QUILT'] as const

const tint = new THREE.Color()
const uHue = { value: STUFF.map(([, hue, , , , glow]) => { tint.set(hue); return new THREE.Vector4(tint.r, tint.g, tint.b, glow) }) }
const uFeel = { value: STUFF.map(([, , rough, metal, coat]) => new THREE.Vector4(rough, metal, coat, 0)) }

/** Twice: as it is, and upside down for the wet road. */
export function hard(baked: Baked, options: { lamps: number; traffic?: boolean; boned?: boolean; uniforms?: Record<string, THREE.IUniform>; decal?: THREE.Texture | null; seeThrough?: boolean }) {
  const defines: Record<string, string | number> = { LAMPS: options.lamps }
  for (const k of KINDS) defines[k] = `${stuffAt(k.toLowerCase())}.`
  if (options.traffic) defines.TRAFFIC = 1
  if (options.boned) defines.BONED = 1
  const uniforms = {
    uHue, uFeel,
    uSkin: { value: baked.plaster.skin }, uShape: { value: baked.plaster.shape }, uDecal: { value: options.decal ?? null },
    uBrake: { value: 0 }, uDecalPx: { value: options.decal ? (options.decal.image as HTMLCanvasElement).width / 1.95 : 1 }, uAmber: { value: 0 }, uSpin: { value: new THREE.Vector2() },
    uOrigin: { value: new THREE.Vector3() }, uWayAt: { value: new THREE.Vector2() }, uTurn: { value: new THREE.Vector2(0, 1) },
    uMask: { value: options.traffic ? 1 : 0 },
    ...options.uniforms,
  }
  const make = (flip: number) =>
    lit({ vertex: VERTEX, fragment: FRAGMENT, uniforms: { ...uniforms, uFlip: { value: flip } }, defines: { ...defines, LAMPS: flip < 0 ? Math.min(1, options.lamps) : options.lamps } }, { side: options.seeThrough ? THREE.DoubleSide : flip < 0 ? THREE.BackSide : THREE.FrontSide, transparent: !!options.seeThrough, depthWrite: !options.seeThrough })
  return { main: make(1), mirror: make(-1), uniforms }
}
