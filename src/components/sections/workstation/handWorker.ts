import { buildHandData, type HandPose } from './hand'

// Builds the hand off the main thread and hands its arrays back without copying them.
self.onmessage = (e: MessageEvent<{ pose: HandPose; lite: boolean }>) => {
  const data = buildHandData(e.data.pose, e.data.lite)
  ;(self as unknown as Worker).postMessage(data, [data.position.buffer, data.normal.buffer, data.uv.buffer, data.index.buffer, data.strapLoop.buffer])
}
