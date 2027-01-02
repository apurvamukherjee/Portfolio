import * as THREE from 'three'
import { lit } from './shade'

/** The sky: the city's own glow under the clouds, a moon, and the far roofs all the way round. */
export function buildHeaven() {
  const g = new THREE.SphereGeometry(1, 48, 24)
  const moon = { value: new THREE.Vector3(-0.42, 0.34, -0.84).normalize() }
  const mesh = new THREE.Mesh(
    g,
    lit(
      {
        vertex: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
        uniforms: { uMoon: moon },
        fragment: /* glsl */ `varying vec3 vD; uniform vec3 uMoon;
        void main(){ vec3 d=normalize(vD); vec3 c=mix(uLow*.9,uMid,smoothstep(0.,.26,d.y)); c=mix(c,uTop,smoothstep(.2,.85,d.y)); c=mix(c,uHaze,exp(-max(d.y,0.)*20.)*.8);
          // cloud, lit from under by the streets
          vec2 p=d.xz/(max(d.y,0.)+.12); float a=fbm(p*.9+uTime*.006),b=fbm(p*2.1-uTime*.004+a*1.4); float cloud=smoothstep(.42,.78,a*.6+b*.5)*smoothstep(.02,.22,d.y);
          vec3 under=mix(uMid*1.25+uLow*.35,uTop*1.5,smoothstep(.1,.7,d.y)); c=mix(c,under*(.55+.9*b),cloud*.75);
          float m=dot(d,uMoon); float disc=smoothstep(.99885,.9990,m); vec2 mp=(d-uMoon*m).xy*26.; float face=.8+.35*fbm(mp*2.+3.);
          float veil=1.-.55*cloud; c+=vec3(.95,.88,.74)*(disc*face*2.4*veil+.16*exp((m-1.)*900.)*veil+.07*exp((m-1.)*70.)+.03*exp((m-1.)*9.));
          vec2 g=vec2(atan(d.x,-d.z)*90.,d.y*90.); float st=hash2(floor(g)); c+=step(.992,st)*smoothstep(.35,.05,length(fract(g)-.5))*(1.-cloud)*smoothstep(.18,.6,d.y)*.35*(.6+.4*sin(uTime*3.+st*90.));
          // roofs far away
          float az=atan(d.x,-d.z)*57.3; for(int i=0;i<2;i++){ float k=float(i); float w=i==0?1.35:2.1; float id=floor(az/w+k*7.3); float h=(i==0?.030:.018)+.05*pow(hash1(id+k*19.),3.)*(i==0?1.:.8)+.008*hash1(id*3.1);
            float in_=step(d.y,h); vec3 body=mix(uHaze*.82,uMid*.35,i==0?.25:.6); vec2 wq=vec2(fract(az/w+k*7.3)*9.,d.y*420.); float win=step(.8,hash2(floor(wq)+id))*step(.25,fract(wq.x))*step(.35,fract(wq.y)); body+=win*mix(vec3(1.,.6,.25),vec3(.5,.8,1.),step(.8,hash2(floor(wq)+id+4.)))*.42; c=mix(c,body,in_); }
          gl_FragColor=vec4(c,1.); }`,
      },
      { side: THREE.BackSide, depthWrite: false },
    ),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return { mesh, moon: moon.value }
}
