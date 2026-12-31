import type {Language} from '../../shared/index.ts'

const copy={
 zh:['草稿来自上一阶段。请核对后再发。','按原轮发送','改为当前阶段，继续编辑','收件人有变化。此草稿不能转发，请清空后重写。','清空草稿'],
 yue:['呢段係之前打嘅，對清楚先好傳。','照原本嗰輪傳','轉做而家呢輪，再編輯','收件人變咗。唔可以轉傳，請清空再寫。','清空草稿'],
 en:['Earlier draft. Check the round before sending.','Send with original round','Use current context and edit','Recipients changed. Clear this draft and start again.','Clear draft'],
 ja:['前の下書きです。送る前に回数を確認してください。','元の回として送信','現在の状況に切り替えて編集','宛先が変わりました。この下書きは送れません。消して書き直してください。','下書きを消す'],
 ko:['이전 초안이에요. 보내기 전에 회차를 확인하세요.','원래 회차로 보내기','현재 상황으로 바꿔 편집','받는 사람이 바뀌었어요. 초안을 지우고 다시 작성하세요.','초안 지우기']
} satisfies Record<Language,string[]>

type Props={kind:'post'|'chat',menu:Language,origin?:string,sendOriginal?:()=>void,edit?:()=>void,clear:()=>void}
export function DraftReview({kind,menu,origin,sendOriginal,edit,clear}:Props){
 const [earlier,original,confirm,changed,reset]=copy[menu]
 const id=kind+'-draft-'
 // Keep keyboard navigation native. A pointer confirmation leaves the editor's selection intact.
 return <div lang={menu} className="draft-review" data-testid={id+'warning'}>
  <div role="status">{edit?earlier:changed} {origin&&<bdi>{origin}</bdi>}</div>
  <div onMouseDown={e=>e.preventDefault()}>
   {sendOriginal&&<button type="button" data-testid={id+'original'} onClick={sendOriginal}>{original}</button>}
   {edit&&<button type="button" data-testid={id+'current'} onClick={edit}>{confirm}</button>}
   <button type="button" data-testid={id+'clear'} onClick={clear}>{reset}</button>
  </div>
 </div>
}
