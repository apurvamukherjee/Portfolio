import * as THREE from 'three'

/**
 * One light for the whole night. Everything is lit in the road's own frame (right, up, along), because there
 * the lamps stand on a straight line: any point can work out the lamps round it by itself, all two
 * kilometres of them, and the house fronts are two long walls that wet things can reflect.
 */

const colour = (hex = '#000') => ({ value: new THREE.Color(hex) })

/** Metres between lamps, and how high they hang. They stand in the middle with an arm over each half. */
export const LAMP_GAP = 30
/** Where the first of them is, a little ahead of the front door, so that he starts in the light. */
export const LAMP_FROM = 3.5
export const LAMP_HIGH = 8.6
/** Where the house fronts are, left and right of the line. */
export const WALL_LEFT = -11.2
export const WALL_RIGHT = 20
/** The stretch of road the long wall pictures cover, and how high. */
export const WALLS = { from: -90, long: 2400, high: 26 }

export const world = {
  uTime: { value: 0 },
  uTop: colour(),
  uMid: colour(),
  uLow: colour(),
  uHaze: colour(),
  uFloor: colour(),
  uLampHue: colour('#ffb066'),
  uLampPower: { value: 125 },
  uFog: { value: 0.0042 },
  uWallL: { value: null as THREE.Texture | null },
  uWallR: { value: null as THREE.Texture | null },
  uHeadAt: { value: new THREE.Vector3() },
  uHeadDir: { value: new THREE.Vector3(0, 0, -1) },
  uHead: { value: 0 },
  uTailAt: { value: new THREE.Vector3() },
  uTail: { value: 0 },
  uWet: { value: 1 },
  uFlash: { value: 0 },
}
export type World = typeof world

export const NOISE = /* glsl */ `
float hash1(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 hash22(vec2 p){ float n=hash2(p); return vec2(n,hash2(p+n+17.3)); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+19.7; a*=.5; } return s; }
`

export const LIGHT = /* glsl */ `
#define LAMP_GAP ${LAMP_GAP.toFixed(1)}
#define LAMP_HIGH ${LAMP_HIGH.toFixed(1)}
#define LAMP_FROM ${LAMP_FROM.toFixed(1)}
uniform float uTime, uLampPower, uFog, uHead, uTail, uWet, uFlash;
uniform vec3 uTop, uMid, uLow, uHaze, uFloor, uLampHue, uHeadAt, uHeadDir, uTailAt;
uniform sampler2D uWallL, uWallR;
struct Surface { vec3 albedo; float rough; float metal; float coat; vec3 n; float ao; vec3 glow; };

vec3 toWay(vec3 d, vec2 t){ return vec3(d.x*t.y+d.z*t.x, d.y, d.x*t.x-d.z*t.y); }

vec3 skyward(vec3 d){
  vec3 c=mix(uLow,uMid,smoothstep(.0,.3,d.y));
  c=mix(c,uTop,smoothstep(.25,.9,d.y));
  return mix(c,uHaze,exp(-max(d.y,0.)*14.)*.7);
}
vec4 wallAt(float side, float along, float up, float lod){
  vec2 uv=vec2((along-(${WALLS.from.toFixed(1)}))/${WALLS.long.toFixed(1)},up/${WALLS.high.toFixed(1)});
  vec4 c=side>0.?textureLod(uWallR,uv,lod):textureLod(uWallL,uv,lod);
  return c*step(0.,uv.x)*step(uv.x,1.)*smoothstep(1.,.9,uv.y);
}
/** What a point sees when it looks along r: the sky, the lit house fronts, the road. */
vec3 around(vec3 p, vec3 r, float rough){
  vec3 c=skyward(r);
  float side=r.x>0.?1.:-1.;
  float wall=r.x>0.?${WALL_RIGHT.toFixed(1)}:${WALL_LEFT.toFixed(1)};
  float t=(wall-p.x)/(side*max(abs(r.x),.004));
  t=max(t,0.);
  float up=p.y+r.y*t, along=p.z+r.z*t;
  float lod=max(rough*6.,log2(1.+t*.03/max(abs(r.x),.03)*.12));
  float smear=rough*t*.5;
  vec4 f=wallAt(side,along,max(up,.3),lod)*.5+wallAt(side,along,max(up+smear,.3),lod)*.25+wallAt(side,along,max(up-smear,.3),lod)*.25;
  float far=exp(-t*uFog*1.2);
  c=mix(c,f.rgb*far+uHaze*(1.-far)*f.a,f.a*smoothstep(-.02,.0,up/(1.+t*.1)+.02));
  return mix(c,uFloor,smoothstep(.02+rough*.2,-.12-rough*.3,r.y));
}
float ggx(float nh,float a){ float a2=a*a; float d=nh*nh*(a2-1.)+1.; return a2/(d*d); }
vec3 lobe(vec3 n,vec3 v,vec3 l,vec3 f0,float a){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.03),nh=max(dot(n,h),0.),vh=max(dot(v,h),0.);
  vec3 f=f0+(1.-f0)*pow(1.-vh,5.);
  return f*(ggx(nh,a)*.25*nl/mix(nl*nv,.5*(nl+nv),a)*.5);
}
vec2 sheen(float rough,float nv){
  vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
  float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;
  return vec2(-1.04,1.04)*a+r.zw;
}
vec3 lampAt(vec3 p,float i){
  float k=floor((p.z-LAMP_FROM)/LAMP_GAP+.5)+i;
  return vec3(p.x<6.3?3.9:8.7,LAMP_HIGH,k*LAMP_GAP+LAMP_FROM)-p;
}
vec3 shade(Surface s,vec3 p,vec3 v,vec3 at,vec2 turn){
  float a=max(s.rough*s.rough,.003);
  // under lacquer there is no second shine
  vec3 f0=mix(vec3(.04*(1.-.85*s.coat)),s.albedo,s.metal);
  vec3 body=s.albedo*(1.-s.metal);
  float nv=max(dot(s.n,v),.02);
  vec3 dif=vec3(0.),spec=vec3(0.),coat=vec3(0.);
  for(int i=-LAMPS;i<=LAMPS;i++){
    vec3 l=lampAt(p,float(i));
    float d2=dot(l,l); float d=sqrt(d2); l/=d;
    // the shade over a lamp keeps its light down
    vec3 e=uLampHue*(uLampPower/(d2+26.)*smoothstep(-.06,.4,l.y));
    #ifdef SHADOW
    e*=lampShade(p,l);
    #endif
    dif+=e*max(dot(s.n,l),0.);
    spec+=e*lobe(s.n,v,l,f0,min(1.,a+.16/d));
    if(s.coat>0.) coat+=e*lobe(s.n,v,l,vec3(.04),min(1.,.004+.16/d));
  }
  // the open sky, and the signs on both sides
  vec3 open=mix(uFloor,uMid*.55+uTop*.45+uLow*.2,s.n.y*.5+.5);
  vec3 left=wallAt(-1.,p.z,4.,6.5).rgb,right=wallAt(1.,p.z,4.,6.5).rgb;
  float near=p.x-(${WALL_LEFT.toFixed(1)}),off=${WALL_RIGHT.toFixed(1)}-p.x;
  open+=left*max(.5-.5*s.n.x,0.)*(5./(5.+max(near,0.)))+right*max(.5+.5*s.n.x,0.)*(5./(5.+max(off,0.)));
  dif+=open*s.ao;
  vec3 r=reflect(-v,s.n);
  vec2 ab=sheen(s.rough,nv);
  float shut=clamp(pow(nv+s.ao,exp2(-16.*s.rough-1.))-1.+s.ao,0.,1.);
  spec+=around(p,r,s.rough)*(f0*ab.x+ab.y)*shut;
  if(s.coat>0.) coat+=around(p,r,.04)*(.04+.96*pow(1.-nv,5.))*shut;
  // his headlight and his tail light
  vec3 h=uHeadAt-at; float hd=length(h); h/=hd;
  float cone=dot(-h,uHeadDir);
  float beam=.55*pow(smoothstep(.72,1.,cone),3.)+1.2*pow(smoothstep(.95,1.,cone),2.5);
  vec3 he=vec3(1.,.95,.84)*(uHead*beam/(hd*hd+30.));
  #ifdef TRAFFIC
  he*=.22; // whoever he is right behind would be nothing but white
  #endif
  vec3 hw=toWay(h,turn);
  dif+=he*max(dot(s.n,hw),0.)*3.;
  spec+=he*lobe(s.n,v,hw,f0,max(a,.02));
  vec3 q=uTailAt-at; float q2=dot(q,q)+.06;
  vec3 qw=toWay(q/sqrt(q2),turn);
  vec3 qe=vec3(1.,.045,.02)*(uTail/q2);
  dif+=qe*max(dot(s.n,qw)*.8+.2,0.);
  spec+=qe*lobe(s.n,v,qw,f0,max(a,.03));
  dif+=uFlash*max(dot(s.n,v),0.);
  return (body*dif+spec)*(1.-s.coat*.06)+coat*s.coat+s.glow;
}
vec3 air(vec3 c,vec3 at,vec3 way){
  vec3 d=at-cameraPosition; float far=length(d);
  float f=1.-exp(-pow(far*uFog,1.25));
  vec3 tint=uHaze+uLampHue*.035*smoothstep(16.,2.,way.y);
  return mix(c,tint,f*mix(1.,.55,smoothstep(8.,70.,way.y)));
}
`

/** A material that knows the night. `uniforms` are its own; the night's are shared by all. */
export function lit(
  parts: { vertex: string; fragment: string; before?: string; uniforms?: Record<string, THREE.IUniform>; defines?: Record<string, string | number> },
  rest: Partial<THREE.ShaderMaterialParameters> = {},
) {
  return new THREE.ShaderMaterial({
    vertexShader: parts.vertex,
    fragmentShader: `${NOISE}${parts.before ?? ''}${LIGHT}${parts.fragment}`,
    uniforms: { ...world, ...parts.uniforms },
    defines: { LAMPS: 2, ...parts.defines },
    ...rest,
  })
}
