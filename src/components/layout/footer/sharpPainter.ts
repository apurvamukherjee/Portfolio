import type { Dye } from './dye'
import { DRY, JOINS, LOOP, WIDE } from './inks'
import type { InkPainter } from './painter'

/** The share of the screen's pixels each way that a quicker picture has. */
const SMALL = 0.6
/** Graphics chips that are really the processor pretending, which is slower than the soft painter. */
const PRETEND = /swiftshader|llvmpipe|softpipe|software|basic render/i

/** Chrome and Safari answer with a stock name and keep the real one in an extension. */
function rendererOf(gl: WebGL2RenderingContext) {
  const name = String(gl.getParameter(gl.RENDERER))
  const more = name === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info')
  return more ? String(gl.getParameter(more.UNMASKED_RENDERER_WEBGL)) : name
}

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

// The ink at a point between cells, and how it changes across and down: a cubic B-spline over the
// 16 cells around it.
void inkAt(vec2 p, out vec3 ink, out vec3 across, out vec3 down) {
  vec2 i = floor(p);
  vec2 f = p - i;
  vec2 g = 1.0 - f;
  vec2 w[4] = vec2[4](g * g * g / 6.0, (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, (4.0 - 6.0 * g * g + 3.0 * g * g * g) / 6.0, f * f * f / 6.0);
  vec2 d[4] = vec2[4](-0.5 * g * g, 1.5 * f * f - 2.0 * f, 2.0 * g - 1.5 * g * g, 0.5 * f * f);
  ivec2 last = ivec2(cells) - 1;
  ink = across = down = vec3(0.0);
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) {
      vec3 cell = texelFetch(dye, clamp(ivec2(i) + ivec2(x, y) - 1, ivec2(0), last), 0).xyz;
      ink += cell * w[x].x * w[y].y;
      across += cell * d[x].x * w[y].y;
      down += cell * w[x].x * d[y].y;
    }
  }
}

float along(float edge, float d) {
  return 1.0 - smoothstep(edge - 0.75, edge + 0.75, d);
}

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  vec3 ink, dx, dy;
  inkAt(at * (cells - 1.0), ink, dx, dy);
  // From change a cell to change a pixel.
  vec2 pixel = (cells - 1.0) / size;
  dx *= pixel.x;
  dy *= pixel.y;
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

  // A dark vein along every join, fading where inks are packed closer than veins could be, and where
  // they drift apart so slowly that the join is nowhere in particular.
  float vein = 0.84 * along(line, gap / steep) * smoothstep(1.1 * line, 4.5 * line, 0.12 / steep) * smoothstep(4e-4, 1.6e-3, pace * line);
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
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null
  const giveUp = () => gl.getExtension('WEBGL_lose_context')?.loseContext()
  if (PRETEND.test(rendererOf(gl))) {
    giveUp()
    return null
  }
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
  // The dye is only ever read cell by cell, the loop always blended.
  texture(0, gl.CLAMP_TO_EDGE, gl.NEAREST)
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
    paint(dye: Dye, width, height, line, small) {
      const share = small ? SMALL : 1
      const w = Math.round(width * share)
      const h = Math.round(height * share)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
        gl.uniform2f(size, w, h)
      }
      gl.uniform2f(cells, dye.inkCols, dye.inkRows)
      gl.uniform1f(half, line * share)
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, dye.inkCols, dye.inkRows, 0, gl.RGBA, gl.FLOAT, dye.ink)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost)
      giveUp()
    },
  }
}
