import assert from 'node:assert/strict'
import {inferIntent, keywordIntent, frames} from './model/index.ts'

// Handwritten interface examples only. These are not an evaluation corpus.
const examples = [
  ['绘本馆几点关门？', 'time'],
  ['Where can I find the art room?', 'place'],
  ['你係咪話要向右行呀？', 'check'],
  ['請你再講多次好唔好？', 'repeat'],
  ['下星期要不要一起去游泳？', 'invite']
]
for (const [text, expected] of examples) {
  const result = inferIntent(text)
  assert.equal(result.intent, expected)
  assert.ok(result.score > 0 && result.score <= 1)
  for (const lang of ['zh', 'en', 'yue']) {
    assert.ok(frames[lang][expected].ask.length)
  }
}

const rejected = [
  '',
  '1234',
  '明天什么时候开门？还有，去美术馆怎么走？',
  '请问\u200b几点开门？',
  '明天'.repeat(60) + '？'
]
for (const text of rejected) {
  for (const classify of [inferIntent, keywordIntent]) {
    assert.deepEqual(classify(text), {intent:null, score:0})
  }
}
console.log('Offline smoke check passed: 5 actions, 3 frame languages, 5 abstentions per classifier.')
