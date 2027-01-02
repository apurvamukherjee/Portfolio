import * as THREE from 'three'
import { NOISE } from './shade'

/**
 * The ground, made on the graphics card as he sets off: stones in tar, paving, grass, plaster. Each is a
 * tile that repeats, in two pictures: colour with height, and the slope with how rough and how shaded.
 */

export interface Ground {
  /** Colour, and height. */
  skin: THREE.Texture
  /** Slope across and along, roughness, how much sky it sees. */
  shape: THREE.Texture
}

const TILE = /* glsl */ `
${NOISE}
// the same, but it meets itself at the edges of the tile
float tnoise(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash2(mod(i,n)),hash2(mod(i+vec2(1,0),n)),f.x),mix(hash2(mod(i+vec2(0,1),n)),hash2(mod(i+vec2(1,1),n)),f.x),f.y); }
float tfbm(vec2 p,float n){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*tnoise(p*n,n); n*=2.; a*=.5; } return s; }
// stones: nearest, second nearest, and which one it is
vec3 stones(vec2 p,float n){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,n); vec2 o=hash22(c)*.84+.08; float d=length(g+o-f); if(d<a){b=a;a=d;id=hash2(c+7.7);}else if(d<b)b=d; }
  return vec3(a,b,id); }
`

/** Each gives `float high(vec2 uv)` and `void look(vec2 uv, float h, out vec3 colour, out float rough)`. */
const ASPHALT = /* glsl */ `
#define DEEP .0075
#define WIDE 2.6
float high(vec2 uv){
  vec2 w=uv+.0016*vec2(tnoise(uv*180.,180.),tnoise(uv*180.+31.,180.));
  vec3 big=stones(w*190.,190.),small=stones(w*420.,420.);
  float stone=smoothstep(.0,.3,big.y-big.x)*smoothstep(.12,.55,big.z)*(.5+.5*big.z);
  float grit=smoothstep(.0,.4,small.y-small.x)*(.2+.35*small.z);
  float worn=smoothstep(.3,.6,tfbm(uv,9.));
  return max(stone*mix(.5,.95,worn),grit)+tfbm(uv,24.)*.3-.3*smoothstep(.62,.72,tnoise(uv*64.,64.));
}
void look(vec2 uv,float h,out vec3 c,out float rough){
  vec2 w=uv+.0016*vec2(tnoise(uv*180.,180.),tnoise(uv*180.+31.,180.));
  vec3 big=stones(w*190.,190.);
  float tone=hash1(big.z*37.);
  vec3 stone=mix(vec3(.07,.069,.068),vec3(.19,.182,.17),tone*tone);
  stone=mix(stone,vec3(.17,.135,.105),step(.9,hash1(big.z*91.)));
  c=mix(vec3(.026,.026,.028),stone,smoothstep(.3,.85,h));
  c*=.7+.6*tfbm(uv,5.);
  rough=mix(.95,.74,smoothstep(.3,.9,h))-.12*step(.93,tone);
}`

const PAVING = /* glsl */ `
#define DEEP .016
#define WIDE 2.4
// grey and red blocks laid in rows, half a block over each time
vec4 blockAt(vec2 uv){ vec2 p=uv*vec2(8.,12.); float line=floor(p.y); p.x+=mod(line,2.)*.5; vec2 id=vec2(mod(floor(p.x),8.),line); vec2 f=abs(fract(p)-.5); float d=min((.5-f.x)/8.*12.,.5-f.y); return vec4(d,hash2(id+3.1),id); }
float high(vec2 uv){
  vec4 b=blockAt(uv);
  float edge=smoothstep(.02,.11,b.x);
  return edge*(.72+.28*b.y)+tfbm(uv,40.)*.16*edge+tfbm(uv,90.)*.1-.2*smoothstep(.6,.75,tfbm(uv,11.))*edge;
}
void look(vec2 uv,float h,out vec3 c,out float rough){
  vec4 b=blockAt(uv);
  vec3 grey=mix(vec3(.19,.185,.175),vec3(.3,.29,.265),b.y),red=mix(vec3(.24,.085,.06),vec3(.34,.13,.09),b.y);
  c=mix(grey,red,step(.5,mod(b.z+floor(b.w*.5),4.)*.34));
  c*=.55+.75*tfbm(uv,16.);
  c=mix(vec3(.035,.033,.03),c,smoothstep(.12,.5,h));
  c=mix(c,vec3(.05,.07,.03),smoothstep(.56,.7,tfbm(uv+.3,7.))*.5*smoothstep(.6,.2,h));
  rough=mix(.95,.7,smoothstep(.2,.9,h));
}`

const GRASS = /* glsl */ `
#define DEEP .05
#define WIDE 3.0
float blade(vec2 uv,float n,float seed){ vec2 p=uv*n; vec2 i=floor(p); float top=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,n); vec2 o=hash22(c+seed); float a=(hash2(c+seed+5.)-.5)*2.6+1.5; vec2 d=vec2(cos(a),sin(a)); vec2 q=p-(i+g+o); float l=clamp(dot(q,d),0.,1.15); float w=length(q-d*l); top=max(top,smoothstep(.17*(1.15-l*.8),.0,w)*(.45+l*.5)); }
  return top; }
float high(vec2 uv){ return max(max(blade(uv,70.,0.),blade(uv+.013,52.,9.)*1.05),blade(uv,110.,31.)*.7)*.8+tfbm(uv,8.)*.35; }
void look(vec2 uv,float h,out vec3 c,out float rough){
  float patchy=tfbm(uv,6.);
  vec3 green=mix(vec3(.018,.05,.012),vec3(.09,.17,.035),smoothstep(.2,1.,h));
  vec3 dry=mix(vec3(.05,.045,.02),vec3(.22,.2,.075),smoothstep(.2,1.,h));
  c=mix(green,dry,smoothstep(.5,.72,patchy)*.7);
  c=mix(vec3(.03,.022,.014),c,smoothstep(.12,.42,h));
  rough=mix(.95,.62,smoothstep(.3,.9,h));
}`

const PLASTER = /* glsl */ `
#define DEEP .012
#define WIDE 3.0
float crack(vec2 uv){ vec2 w=uv+.035*vec2(tfbm(uv,8.),tfbm(uv+.5,8.)); vec3 s=stones(w*5.,5.); return smoothstep(.035,.0,s.y-s.x)*smoothstep(.45,.6,tfbm(uv+.2,4.)); }
float high(vec2 uv){ float peel=smoothstep(.55,.6,tfbm(uv,6.)); return .6+tfbm(uv,60.)*.3-.35*peel-crack(uv)*.6+tfbm(uv,14.)*.2; }
void look(vec2 uv,float h,out vec3 c,out float rough){
  float peel=smoothstep(.55,.6,tfbm(uv,6.));
  c=vec3(.5+.5*tfbm(uv,10.))*mix(vec3(1.),vec3(.62,.5,.42),peel);
  c*=1.-.7*crack(uv);
  rough=mix(.82,.95,peel);
}`

/**
 * What the years did to this road, over its whole width: cracks with tar run into them, dug up and filled
 * again, the two shiny lines where wheels go, and where the rain stays.
 */
const WEAR = /* glsl */ `
#define DEEP .02
#define WIDE 12.0
float line(vec2 uv,float n,float bend){ vec2 w=uv+bend*vec2(tfbm(uv+.1,6.)-.5,tfbm(uv+.6,6.)-.5); vec3 s=stones(w*n,n); return s.y-s.x; }
float cracks(vec2 uv){ float l=smoothstep(.022,.0,line(uv,5.,.09))*smoothstep(.42,.56,tfbm(uv+.33,4.)); l=max(l,smoothstep(.05,.0,line(uv,16.,.05))*smoothstep(.6,.68,tfbm(uv+.7,5.))); return l; }
float cover(vec2 uv,vec2 at,vec2 half_){ vec2 d=abs(fract(uv-at+.5)-.5)-half_; return max(d.x,d.y); }
float patches(vec2 uv){ float d=min(min(cover(uv,vec2(.22,.3),vec2(.1,.045)),cover(uv,vec2(.7,.62),vec2(.08,.1))),cover(uv,vec2(.47,.86),vec2(.16,.03))); return d; }
float wheelway(float x){ float side=(x-.5)*12.; float s=0.; for(int i=-1;i<=1;i++){ float c=float(i)*3.7; s+=exp(-pow((abs(side-c)-.82)/.33,2.)); } return clamp(s,0.,1.); }
float high(vec2 uv){ return .5+(tfbm(uv,5.)-.5)*.5-.16*wheelway(uv.x)*(.5+tfbm(uv,7.))+.12*smoothstep(.002,-.002,patches(uv))-.5*cracks(uv); }
`
const WEAR_OUT = /* glsl */ `
void main(){
  vec2 uv=gl_FragCoord.xy/uSize;
  float seam=smoothstep(.003,.0,abs(patches(uv)))*smoothstep(.3,.5,tfbm(uv,40.));
  float tar=max(cracks(uv),seam),cut=smoothstep(.001,-.001,patches(uv));
  float low=smoothstep(.47,.3,high(uv)+.12*tfbm(uv,18.)-.06);
  float oil=smoothstep(.56,.75,tfbm(uv+.44,9.))*exp(-pow((mod((uv.x-.5)*12.+1.85,3.7)-1.85)/.5,2.));
  gl_FragColor=vec4(tar,cut,low,max(oil,wheelway(uv.x)*.55));
}`
const HEIGHT = /* glsl */ `void main(){ gl_FragColor=vec4(high(gl_FragCoord.xy/uSize),0.,0.,1.); }`
// Both pictures in one go, from the heights alone: asking `high` at every point around takes the card seconds to make ready.
const FINISH = /* glsl */ `
layout(location=0) out vec4 skin; layout(location=1) out vec4 shape; uniform sampler2D uHigh;
float at(float x,float y){ return texture(uHigh,(gl_FragCoord.xy+vec2(x,y))/uSize).r; }
void main(){ vec2 uv=gl_FragCoord.xy/uSize; float h=at(0.,0.); vec3 c; float r; look(uv,h,c,r);
  skin=vec4(sqrt(c),clamp(h,0.,1.));
  vec2 slope=vec2(at(1.,0.)-at(-1.,0.),at(0.,1.)-at(0.,-1.))*DEEP*uSize.x/(2.*WIDE);
  float round_=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; round_+=max(0.,at(cos(a)*3.5,sin(a)*3.5)-h); }
  shape=vec4(clamp(slope*.5,-1.,1.)*.5+.5,r,clamp(1.-round_*.3,0.,1.)); }`

const PUFF = /* glsl */ `void main(){ vec2 uv=gl_FragCoord.xy/uSize; vec2 p=uv*2.-1.; float r=length(p);
  vec2 w=uv*3.+vec2(fbm(uv*5.),fbm(uv*5.+9.))*1.1; float n=fbm(w*1.6+3.);
  float d=smoothstep(1.,.12,r+(n-.5)*.9); float hx=fbm((w+vec2(.06,0.))*1.6+3.)-n,hy=fbm((w+vec2(0.,.06))*1.6+3.)-n;
  gl_FragColor=vec4(clamp(vec2(hx,hy)*3.+p*.4,-1.,1.)*.5+.5,n,d*d); }`

export function bake(renderer: THREE.WebGLRenderer, size: number) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const scene = new THREE.Scene().add(quad)
  const camera = new THREE.Camera()
  const far = renderer.capabilities.getMaxAnisotropy()
  const made: { target: THREE.WebGLRenderTarget; material: THREE.ShaderMaterial; passing: boolean }[] = []
  /** The pictures are there at once, and empty until `paint`. */
  const draw = (code: string, out: string, wide: number, high?: THREE.Texture) => {
    const passing = out === HEIGHT
    const target = new THREE.WebGLRenderTarget(wide, wide, {
      count: high ? 2 : 1, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
      ...(passing ? { type: THREE.HalfFloatType } : { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(8, far) }),
    })
    const material = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform vec2 uSize;\n${TILE}\n${code}\n${out}`, uniforms: { uSize: { value: new THREE.Vector2(wide, wide) }, uHigh: { value: high ?? null } }, depthTest: false, depthWrite: false, glslVersion: high ? THREE.GLSL3 : null })
    made.push({ target, material, passing })
    return target.textures
  }
  const ground = (code: string, wide = size): Ground => {
    const [skin, shape] = draw(code, FINISH, wide, draw(code, HEIGHT, wide)[0])
    return { skin, shape }
  }
  return {
    asphalt: ground(ASPHALT),
    paving: ground(PAVING, size / 2),
    grass: ground(GRASS),
    plaster: ground(PLASTER, size / 2),
    wear: draw(WEAR, WEAR_OUT, size)[0],
    puff: draw('', PUFF, 256)[0],
    materials: made.map((m) => m.material),
    /** Once, when the shaders are ready. */
    paint() {
      const before = renderer.getRenderTarget()
      for (const { target, material } of made) {
        quad.material = material
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        material.dispose()
      }
      renderer.setRenderTarget(before)
      quad.geometry.dispose()
      made.filter((m) => m.passing).forEach((m) => m.target.dispose())
    },
    dispose: () => made.forEach((m) => m.target.dispose()),
  }
}
export type Baked = ReturnType<typeof bake>
