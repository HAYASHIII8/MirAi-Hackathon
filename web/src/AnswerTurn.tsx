import type {GameState,Language} from '../../shared/index.ts'
import {partyName} from './Hub'

const turns={
 zh:['每人都要输入同一个答案，分别点「验证」。','上轮没通过，所有人的提交已清空。每人重新输入答案，再点「验证」。','轮到你了。输入大家确认的答案，点「验证」。','你的答案已提交。等其他人点「验证」。','还需验证','本题也要选相同的结局。'],
 yue:['個個都要填同一個答案，各自撳「驗證」。','上次未過，大家嘅提交已經清空。個個都要再填答案，再撳「驗證」。','到你喇。填返大家夾好嘅答案，撳「驗證」。','你交咗喇，等其他人撳「驗證」。','仲要撳驗證','呢題仲要揀同一個結局。'],
 en:['Enter the same answer on each device. Everyone taps Unlock.','That try failed. All entries were reset. Everyone must enter the answer again and tap Unlock.','Your turn. Enter the answer you agreed on and tap Unlock.','Your entry is in. Wait for the others to tap Unlock.','Still to submit','Choose the same ending too.'],
 ja:['全員が同じ答えを入力し、それぞれ「開錠」を押してください。','開きませんでした。全員の入力がリセットされました。もう一度、各自で答えを入力して「開錠」を押してください。','あなたの番です。相談した答えを入力して「開錠」を押してください。','送信済みです。ほかの人が「開錠」を押すまでお待ちください。','未送信','今回は結末も全員でそろえてください。'],
 ko:['모두 같은 답을 각자 입력하고 ‘잠금 풀기’를 누르세요.','열리지 않아 모두의 답이 초기화됐어요. 각자 다시 답을 입력하고 ‘잠금 풀기’를 누르세요.','내 차례예요. 함께 정한 답을 입력하고 ‘잠금 풀기’를 누르세요.','내 답은 제출됐어요. 다른 분들이 ‘잠금 풀기’를 누를 때까지 기다리세요.','아직 제출하지 않은 사람','이번에는 결말도 똑같이 선택하세요.']
} satisfies Record<Language,string[]>

export function AnswerTurn({g,menu}:{g:GameState;menu:Language}){
 const s=g.story
 if(!s)return null
 const labels=turns[menu]
 const message=s.signed?3:s.signedCount?2:s.retry?1:0
 const names=s.missing?.map(id=>partyName(g,id,g.players.find(p=>p.id===id)?.name))
 return <small className="answer-turn" lang={menu} data-testid="answer-turn" role="status" aria-atomic="true">
  <strong>{s.signedCount}/{g.party?.size} {s.signed?'✓':''}</strong>　{labels[message]} {s.step===11&&labels[5]}
  {!!names?.length&&<span> · {labels[4]}　{names.map((name,i)=><bdi key={i}>{i?'、':''}{name}</bdi>)}</span>}
 </small>
}
