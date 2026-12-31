import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import init from '../generated/xvp.js'
import { placeSecondBlock } from '../src/caption-layout.ts'

await init({ module_or_path: await readFile('packages/xvp-web/generated/xvp_bg.wasm') })

const box = (left, top, right, bottom) => ({ left, top, right, bottom })

test('places the second block at the requested top when clear', () => {
  const primary = [box(100, 290, 540, 330)]
  assert.equal(placeSecondBlock(0, 40, 120, 520, 0, 298, primary), 0)
  assert.equal(placeSecondBlock(120, 40, 120, 520, 0, 298, primary), 120)
  assert.equal(placeSecondBlock(360, 40, 120, 520, 0, 298, primary), 249)
})

test('chooses the nearest free side above or below a primary obstacle', () => {
  const obstacle = [box(100, 120, 540, 160)]
  // Requested 110: above is 79 (distance 31), below is 161 (distance 51).
  assert.equal(placeSecondBlock(110, 40, 120, 520, 0, 320, obstacle), 79)
  // Requested 130: above is 79 (distance 51), below is 161 (distance 31).
  assert.equal(placeSecondBlock(130, 40, 120, 520, 0, 320, obstacle), 161)
  // Horizontal non-overlap leaves the requested vertical offset alone.
  assert.equal(placeSecondBlock(130, 40, 120, 200, 0, 320, [box(260, 120, 540, 160)]), 130)
})

test('clamps to top and control insets and avoids tight stacked obstacles', () => {
  const tight = [box(100, 100, 540, 140), box(100, 150, 540, 190)]
  assert.equal(placeSecondBlock(120, 40, 120, 520, 0, 320, tight), 59)
  assert.equal(placeSecondBlock(145, 40, 120, 520, 0, 320, tight), 191)
  // When controls rise above the requested fraction, clamp and clear primary.
  assert.equal(placeSecondBlock(320, 40, 120, 520, 0, 236, [box(100, 236, 540, 276)]), 195)
  // When room is smaller than the block itself, pin to minTop.
  assert.equal(placeSecondBlock(40, 60, 120, 520, 10, -20, []), 10)
  // Tie between flush (0px gap) and 1px gap prefers the 1px gap.
  assert.equal(placeSecondBlock(250, 30, 120, 520, 0, 300, [box(100, 280, 540, 320)]), 249)
  // Extreme crowding picks the lowest-overlap candidate inside bounds.
  assert.equal(placeSecondBlock(10, 40, 120, 520, 0, 20, [box(100, 20, 540, 60)]), 0)
})
