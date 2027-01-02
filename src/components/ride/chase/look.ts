import * as THREE from 'three'

/** What the lens does: light that spills, the edges that rush past, and the grade. */

const SCREEN = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }'

const DOWN = /* glsl */ `uniform sampler2D uFrom; uniform vec2 uPx; uniform float uFirst; varying vec2 vUv;
vec3 at(vec2 o){ vec3 c=texture2D(uFrom,vUv+o*uPx).rgb; if(uFirst>.5){ c=min(c,vec3(24.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.55,2.2,l); } return c; }
void main(){ vec3 c=at(vec2(0.))*.25; c+=(at(vec2(-1.))+at(vec2(1.,-1.))+at(vec2(-1.,1.))+at(vec2(1.)))*.125; c+=(at(vec2(-2.,0.))+at(vec2(2.,0.))+at(vec2(0.,-2.))+at(vec2(0.,2.)))*.0625; gl_FragColor=vec4(c,1.); }`
const UP = /* glsl */ `uniform sampler2D uFrom,uOver; uniform vec2 uPx; uniform float uMix; varying vec2 vUv;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) c+=texture2D(uFrom,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(texture2D(uOver,vUv).rgb+c/16.*uMix,1.); }`
const FINAL = /* glsl */ `uniform sampler2D uScene,uBloom; uniform vec2 uAim; uniform float uRush,uTime,uAspect,uFade,uShot; varying vec2 vUv;
vec3 film(vec3 x){ x*=.92; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; return a/b; }
vec3 inked(vec3 c){ mat3 i=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(o*film(i*c),0.,1.); }
float grain(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 to=uAim-vUv; vec2 w=to*vec2(uAspect,1.); float r=length(w);
  float much=uRush*smoothstep(.12,1.05,r);
  vec3 c; float own=texture2D(uScene,vUv).a;
  #if TAPS>1
  float n=grain(gl_FragCoord.xy+fract(uTime)*61.); vec3 sum=vec3(0.); float all=0.;
  for(int i=0;i<TAPS;i++){ float t=(float(i)+n)/float(TAPS)-.35; vec4 s=texture2D(uScene,vUv+to*t*much*.16); float k=mix(.06,1.,s.a); sum+=s.rgb*k; all+=k; }
  c=mix(texture2D(uScene,vUv).rgb,sum/all,step(.001,much)*own);
  #else
  c=texture2D(uScene,vUv).rgb;
  #endif
  // the glass splits colours a little towards the edge
  float split_=(.0008+.0032*uRush)*r*own; c.r=mix(c.r,texture2D(uScene,vUv+to*split_*2.).r,.5*own); c.b=mix(c.b,texture2D(uScene,vUv-to*split_*2.).b,.5*own);
  c+=texture2D(uBloom,vUv).rgb*.075;
  c*=1.-.42*smoothstep(.45,1.25,length((vUv-.5)*vec2(uAspect*.75,1.05))*1.35);
  c=inked(c*1.95+.0012);
  c=pow(c,vec3(1./2.2));
  c=mix(c,c*c*(3.-2.*c),.1);
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);
  c+=(grain(gl_FragCoord.xy*1.3+fract(uTime*7.)*91.)-.5)*.028;
  c=mix(c,vec3(1.,.98,.95),uShot);
  gl_FragColor=vec4(c*uFade,1.); }`

export function buildLook(renderer: THREE.WebGLRenderer, options: { samples: number; taps: number; bloom: number }) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const stage = new THREE.Scene().add(quad)
  const camera = new THREE.Camera()
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const
  const scene = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: options.samples })
  const downs = Array.from({ length: options.bloom }, () => new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }))
  const ups = Array.from({ length: options.bloom - 1 }, () => new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }))
  const plain = { vertexShader: SCREEN, depthTest: false, depthWrite: false }
  const down = new THREE.ShaderMaterial({ ...plain, fragmentShader: DOWN, uniforms: { uFrom: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } } })
  const up = new THREE.ShaderMaterial({ ...plain, fragmentShader: UP, uniforms: { uFrom: { value: null }, uOver: { value: null }, uPx: { value: new THREE.Vector2() }, uMix: { value: 1.25 } } })
  const final = new THREE.ShaderMaterial({ ...plain, fragmentShader: FINAL, defines: { TAPS: options.taps }, uniforms: { uScene: { value: scene.texture }, uBloom: { value: ups[0].texture }, uAim: { value: new THREE.Vector2(0.5, 0.55) }, uRush: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uFade: { value: 1 }, uShot: { value: 0 } } })
  const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    quad.material = m
    renderer.setRenderTarget(to)
    renderer.render(stage, camera)
  }
  return {
    scene,
    materials: [down, up, final],
    uniforms: final.uniforms,
    setSize(w: number, h: number) {
      scene.setSize(w, h)
      let [x, y] = [w, h]
      downs.forEach((t, i) => {
        x = Math.max(2, x >> 1)
        y = Math.max(2, y >> 1)
        t.setSize(x, y)
        ups[i]?.setSize(x, y)
      })
      final.uniforms.uAspect.value = w / h
    },
    /** From the finished scene to the screen. */
    draw(to: THREE.WebGLRenderTarget | null = null) {
      let from: THREE.WebGLRenderTarget = scene
      downs.forEach((t, i) => {
        down.uniforms.uFrom.value = from.texture
        down.uniforms.uPx.value.set(1 / from.width, 1 / from.height)
        down.uniforms.uFirst.value = i === 0 ? 1 : 0
        pass(down, t)
        from = t
      })
      for (let i = ups.length - 1; i >= 0; i--) {
        up.uniforms.uFrom.value = from.texture
        up.uniforms.uOver.value = downs[i].texture
        up.uniforms.uPx.value.set(1 / from.width, 1 / from.height)
        pass(up, ups[i])
        from = ups[i]
      }
      pass(final, to)
    },
    dispose() {
      ;[scene, ...downs, ...ups].forEach((t) => t.dispose())
      ;[down, up, final].forEach((m) => m.dispose())
      quad.geometry.dispose()
    },
  }
}
