import test from 'node:test'
import assert from 'node:assert/strict'
import {LANGUAGES, ROOMS, type GameState, type StoryProgress} from '../shared/index.ts'
import {clear, gap, obstacles, open} from '../shared/path.ts'
import {canRegroup} from '../server/adventure.ts'
import type {Run} from '../server/model.ts'
import {Travel, pace} from '../web/src/motion.ts'
import {nextTask, ownNotes} from '../web/src/motion/state.ts'
import {SwitchReceipt} from '../web/src/switchReceipt.ts'
import {switchDurationMs, switchFrame, switchLast, switchPixels} from '../web/src/switchMotion.ts'

test('a round trip around a table keeps both walkers on the floor', () => {
  const walls = obstacles('home', [{id:'table', x:50, y:80}])
  const start = {x:91, y:163}, end = {x:264, y:163}
  assert.equal(clear(start, end, walls), false)
  for (const hz of [30, 120]) {
    const trip = new Travel(start, walls)
    for (const goal of [end, start]) {
      trip.go(goal)
      for (let frame = 0; frame < 7 * hz; frame++) {
        const actor = trip.actor.p, pet = trip.pet.p
        trip.advance(1000 / hz)
        assert.ok(open(trip.actor.p, walls) && open(trip.pet.p, walls))
        assert.ok(gap(actor, trip.actor.p) <= pace / hz + 0.001)
        assert.ok(gap(pet, trip.pet.p) <= 1.5 * pace / hz + 0.001)
      }
      assert.ok(gap(goal, trip.actor.p) < 0.001)
      assert.equal(trip.actor.face, goal === end ? 'E' : 'W')
      assert.ok(!trip.moving && !trip.pet.walking)
      const separation = gap(trip.actor.p, trip.pet.p)
      assert.ok(separation >= 15 && separation < 23)
    }
  }
})

test('a delayed peer sample cannot rewind position or facing after a long frame', () => {
  const start = {x:86, y:160}, end = {x:211, y:160}
  const peer = new Travel(start, [])
  peer.sample(end, 2, 'NE')
  peer.advance(3000)
  const travelled = gap(start, peer.actor.p)
  assert.ok(travelled > 0 && travelled < pace / 5)
  peer.sample(start, 1, 'W')
  for (let i = 0; i < 180; i++) peer.advance(16)
  assert.ok(gap(peer.actor.p, end) < 0.001)
  assert.equal(peer.actor.face, 'NE')
})

test('all seats must inspect their own clues before a vote, including after activation', () => {
  const team = ['a', 'b', 'c']
  const run:Run = {
    team, mode:'quick', phase:'split', chapter:1, ready:[], review:{}, hints:{},
    rooms:{a:'control', b:'control', c:'platform'},
    inspected:{a:['control'], b:['control'], c:['platform']}
  }
  for (const mode of ['quick', 'dynamic'] as const) {
    run.mode = mode
    run.inspected.b = ['platform']
    assert.equal(canRegroup(run), false)
    run.inspected.b = ['control']
    assert.equal(canRegroup(run), true)
  }
  run.mode = 'story'
  run.story = {
    version:1, home:'demo', step:0, activated:['a','b'],
    team:team.map(id => ({id, country:'CN', target:id === 'c' ? 'ja' : 'en'}))
  }
  run.inspected = Object.fromEntries(team.map(id => [id, ['note', 'switch']]))
  assert.equal(canRegroup(run), false)
  run.story.activated.push('c')
  for (const id of team) {
    for (const item of ['note', 'switch']) {
      run.inspected[id] = [item]
      assert.equal(canRegroup(run), false)
    }
    run.inspected[id] = ['note', 'switch']
  }
  assert.equal(canRegroup(run), true)
})

function view(): GameState & {story: StoryProgress} {
  return {
    me:'a', code:null, hostId:null, phase:'split', matching:false, mode:'story',
    chapter:1, room:'control', players:[], prepared:[], ready:[], inspected:[],
    souvenirs:[], placements:[], messages:[{from:'b', text:'chat-only', at:1}],
    party:{size:2, online:2, grace:0, phase:'split', chapter:1, revision:1},
    story:{step:0, buttons:[], activated:false},
    scene:{title:'Lab', task:'Inspect', items:[
      {id:'note', x:20, y:40, label:'A', text:'first-only'},
      {id:'switch', x:70, y:40, label:'B', text:'second-only'}
    ]}
  }
}

test('in every menu language, approaching a marker reveals no notes and never votes', () => {
  for (const lang of LANGUAGES) {
    const g = view()
    for (const reach of ['far', 'near'] as const) {
      const task = nextTask(g, lang, {interaction:{id:'note', reach}})
      assert.equal(task.kind, reach === 'near' ? 'nearby' : 'toward')
      assert.doesNotMatch(JSON.stringify(task), /first-only|second-only|chat-only/)
      assert.deepEqual(ownNotes(g), [])
    }
    g.inspected.push('note')
    assert.deepEqual(ownNotes(g), ['A · first-only'])
    assert.equal(nextTask(g, lang).marker?.id, 'switch')
    g.inspected.push('switch')
    assert.equal(nextTask(g, lang).kind, 'send')
    assert.equal(nextTask(g, lang, {stamp:0}).kind, 'lock')
    g.story.activated = true
    assert.equal(nextTask(g, lang, {canRegroup:false}).target, undefined)
    assert.equal(nextTask(g, lang, {canRegroup:true}).target, 'reunite')
    assert.deepEqual(g.ready, [])
  }
})

test('only a fresh confirmation animates the switch, never a replay or restored seat', () => {
  const g = view(), receipt = new SwitchReceipt()
  const receive = (serial:number, time:number) => receipt.accept({...g, snapshotNo:serial}, time)
  g.story.submitted = true
  assert.deepEqual(receive(1, 100), {at:null})
  g.story.activated = true
  assert.deepEqual(receive(2, 200), {at:200})
  assert.equal(receive(1, 300), undefined)
  assert.deepEqual(receive(3, 400), {at:200})
  g.walk = 2
  assert.deepEqual(receive(4, 500), {at:null})
  assert.deepEqual(new SwitchReceipt().accept(g, 600), {at:null})
})

test('activation moves through distinct images and settles in every room', () => {
  const pose = {activated:true, startedAtMs:0, timeMs:0}
  assert.equal(switchFrame({...pose, activated:false}), 0)
  assert.equal(switchFrame({...pose, reducedMotion:true}), switchLast)
  assert.equal(switchFrame({activated:true, timeMs:0}), switchLast)
  for (const room of ROOMS) {
    assert.deepEqual(switchPixels(0, room, '↑'), switchPixels(0, room, '↓'))
    const images = new Set<string>()
    let previous = 0
    for (let i = 0; i <= 60; i++) {
      const frame = switchFrame({...pose, timeMs:i * switchDurationMs / 60})
      assert.ok(frame >= previous && frame > 0)
      previous = frame
      images.add(switchPixels(frame, room, '↑').join('|'))
    }
    assert.ok(images.size >= 8)
    assert.equal(previous, switchLast)
    assert.notDeepEqual(switchPixels(previous, room, '↑'), switchPixels(previous, room, '↓'))
  }
})
