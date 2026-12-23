import type { Dye } from './dye'
import { DRY, JOINS, LOOP, WIDE } from './inks'
import type { InkPainter } from './painter'

const EASE = [1, 0.75, 0.5]

const CORNERS = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}`

/**
 * Every pixel reads the ink between its cells along a smooth curve, so edges and veins are drawn at
 * the screen's resolution however coarse the dye is. Distances to an edge or a vein come out in
 * pixels, which is what keeps lines the same width everywhere and their sides clean.
 */
const INK = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D dye;
uniform sampler2D loop;
uniform vec2 cells;
uniform vec2 size;
uniform float line;
uniform float joins[${JOINS.length}];
out vec4 colour;

const float TURN = 6.28318530718;
const float DRY = ${DRY.toFixed(3)};

// A cubic B-spline over 16 cells, from 4 reads that each blend 4.
vec3 inkAt(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 g = 1.0 - f;
  vec2 a = g * g * g / 6.0;
  vec2 b = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 d = f * f * f / 6.0;
  vec2 near = a + b;
  vec2 far = 1.0 - near;
  vec2 lo = (i - 0.5 + b / near) / cells;
  vec2 hi = (i + 1.5 + d / far) / cells;
  return near.y * (near.x * texture(dye, lo).xyz + far.x * texture(dye, vec2(hi.x, lo.y)).xyz)
       + far.y * (near.x * texture(dye, vec2(lo.x, hi.y)).xyz + far.x * texture(dye, hi).xyz);
}

float along(float edge, float d) {
  return 1.0 - smoothstep(edge - 0.75, edge + 0.75, d);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  vec3 ink = inkAt(at * (cells - 1.0));
  vec3 dx = dFdx(ink);
  vec3 dy = dFdy(ink);
  float wet = ink.x;

  // Pixels in from the edge of the wet patch.
  float shore = (wet - DRY) / max(length(vec2(dx.x, dy.x)), 1e-5);
  float cover = clamp(shore + 0.5, 0.0, 1.0);
  if (cover == 0.0) {
    colour = vec4(0.0);
    return;
  }

  float strength = dot(ink.yz, ink.yz) + 1e-9;
  float place = fract(atan(ink.z, ink.y) / TURN);
  // How far round the loop one pixel is.
  float pace = length(vec2(ink.y * dx.z - ink.z * dx.y, ink.y * dy.z - ink.z * dy.y)) / strength / TURN;
  float gap = 1.0;
  for (int k = 0; k < ${JOINS.length}; k++) gap = min(gap, abs(fract(place - joins[k] + 0.5) - 0.5));
  float steep = max(pace, 1e-4);

  // A dark vein along every join, thinning out where inks are packed closer than veins could be.
  float vein = 0.84 * along(line, gap / steep) * smoothstep(1.1 * line, 4.5 * line, 0.12 / steep);
  // Where opposite inks meet in a point, no ink wins.
  vein = max(vein, 0.8 * (1.0 - smoothstep(0.02, 0.1, sqrt(strength) / wet)));
  float rim = 0.72 * along(line * 0.8, shore);

  // Thinner ink is deeper: its colour strengthens before it darkens.
  float depth = 0.55 * smoothstep(DRY, 0.3, wet) + 0.45 * smoothstep(0.15, 0.95, wet);
  vec3 tone = textureGrad(loop, vec2(place, 0.5), vec2(pace, 0.0), vec2(0.0)).rgb;
  tone = pow(tone, vec3(1.0 + 0.45 * (1.0 - depth))) * (0.8 + 0.2 * depth) * (1.05 - 0.13 * at.y);
  tone *= (1.0 - vein) * (1.0 - rim);

  // Half a step of noise, so long gradients don't show bands.
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  colour = vec4(clamp(tone + noise / 255.0, 0.0, 1.0) * cover, cover);
}`

export function sharpPainter(onLost: () => void): InkPainter | null {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    // A browser that would work the picture out on the processor is quicker with the soft painter.
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null
  if (WIDE && 'drawingBufferColorSpace' in gl) gl.drawingBufferColorSpace = 'display-p3'

  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, INK],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const place = (name: string) => gl.getUniformLocation(program, name)
  gl.uniform1i(place('loop'), 1)
  gl.uniform1fv(place('joins'), JOINS)
  const [cells, size, half] = [place('cells'), place('size'), place('line')]

  const texture = (unit: number, wrap: number, shrink: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrink)
  }
  texture(0, gl.CLAMP_TO_EDGE, gl.LINEAR)
  texture(1, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR)

  const lost = (e: Event) => {
    e.preventDefault()
    onLost()
  }
  canvas.addEventListener('webglcontextlost', lost)

  return {
    name: 'sharp',
    canvas,
    setLoop(loop) {
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, LOOP, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, loop)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    paint(dye: Dye, width, height, line, ease) {
      const w = Math.round(width * EASE[ease])
      const h = Math.round(height * EASE[ease])
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
        gl.uniform2f(size, w, h)
      }
      gl.uniform2f(cells, dye.inkCols, dye.inkRows)
      gl.uniform1f(half, line * EASE[ease])
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, dye.inkCols, dye.inkRows, 0, gl.RGBA, gl.FLOAT, dye.ink)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
