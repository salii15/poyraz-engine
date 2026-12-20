import { test } from 'node:test'
import assert from 'node:assert/strict'
import { safeJsonParse, timingSafeEqualBytes } from '../packages/runtime/src/format.ts'

test('safeJsonParse rejects prototype pollution keys (__proto__, constructor, prototype)', () => {
  assert.throws(() => safeJsonParse('{"__proto__":{"polluted":true}}'))
  assert.throws(() => safeJsonParse('{"nested":{"constructor":{"prototype":{"x":1}}}}'))
  assert.throws(() => safeJsonParse('{"a":{"prototype":{}}}'))
  assert.deepEqual(safeJsonParse('{"name":"Safe","score":10}'), { name: 'Safe', score: 10 })
})

test('safeJsonParse rejects excessively nested JSON payloads (DoS guard)', () => {
  const deep = '['.repeat(40) + '0' + ']'.repeat(40)
  assert.throws(() => safeJsonParse(deep), /nesting depth/i)
  const valid = '['.repeat(10) + '1' + ']'.repeat(10)
  assert.ok(Array.isArray(safeJsonParse(valid)))
})

test('timingSafeEqualBytes verifies identical and mismatched digests accurately', () => {
  const a = new Uint8Array([1, 2, 3, 4])
  const b = new Uint8Array([1, 2, 3, 4])
  const c = new Uint8Array([1, 2, 3, 5])
  const d = new Uint8Array([1, 2, 3])
  assert.equal(timingSafeEqualBytes(a, b), true)
  assert.equal(timingSafeEqualBytes(a, c), false)
  assert.equal(timingSafeEqualBytes(a, d), false)
})
