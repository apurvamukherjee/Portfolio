// Runs one of the repo's own checks against the live site.
const A = JSON.parse(process.env.ARGS || '{}')
process.env.BASE = A.base
await import(new URL(A.run, new URL('../../', import.meta.url)).href)
