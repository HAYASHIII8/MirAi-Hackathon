import {encode} from '../model/encode.ts'

// New public examples for a tiny training run. Never load a player or test archive.
const samples = {
  time: ['展览几点开门？', '茶会还要等多久？', '幾時開場呀？', 'When does the choir start?'],
  place: ['Where is the pottery studio?', '排练室在哪一边？', '紙鳶喺邊一邊呀？', 'Which way is the library?'],
  check: ['你是说要去小广场，对吗？', '你係咪話要轉右呀？', 'So we meet outside, right?', 'Did you mean the upper shelf?'],
  repeat: ['刚才那句能慢点说吗？', '講慢啲得唔得呀？', 'Could you repeat the last part?', 'Could you say that more slowly?'],
  invite: ['下次要不要一起去骑车？', '下次一唔一齊去畫畫呀？', 'Shall we go hiking together next time?', '我们下次再一起看展，好吗？'],
  null: ['今天的风真舒服。', '紙鳶好靚呀。', 'The apples are ripe.', 'I really like this tune.']
}

const rows = Object.entries(samples).flatMap(([label, phrases]) =>
  phrases.map(text => {
    const sample = encode(text)
    if (!sample) throw new Error('Unexpected rejection in demo class ' + label)
    return {y:label, x:Object.fromEntries(sample.X)}
  })
)
process.stdout.write(JSON.stringify(rows))
