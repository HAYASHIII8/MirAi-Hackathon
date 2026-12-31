import type {Language} from '../../../shared/index.ts'
import {particle} from './review.ts'
type Slot=[string[],number,string]
type Pack={scene:string;line:string;help:string;slots:Slot[];transfer:string}
const zh:Pack={
 scene:'邮局 · 顾客',line:'寄明信片，我需要两＿邮票和一＿伞。',help:'两 liǎng ③ · 张 zhāng ① · 邮票 yóupiào ②④ · 把 bǎ ③ · 伞 sǎn ③',
 slots:[[['本','张','把'],1,'邮票是薄片。再想想纸的量词。'],[['把','张','本'],0,'拿在手里、有柄的物件，用哪个量词？']],
 transfer:'图书角 · 你换成店员。客人要买词典，数量是三。用完整的话把书递给对方。'
}
const yue:Pack={
 scene:'街市 · 檔主',line:'「個磅喺雪櫃左手邊。」講返個方向，再問清楚。',help:'喺 hai2 · 左手邊 zo2 sau2 bin1 · 右手邊 jau6 sau2 bin1 · 邊個 bin1 go3',
 slots:[[['即係喺雪櫃右邊？','即係喺雪櫃左邊？'],1,'留意左右。左 ←　→ 右'],[['你講緊邊個雪櫃呀？','好，我知喇。'],0,'「我知喇」係回應，未問清楚邊個。']],
 transfer:'泳池 · 你係救生員。有人話條毛巾喺張凳右手邊。用自己嘅講法講返位置，再問清楚係邊張凳。'
}
const en:Pack={
 scene:'Café · host',line:'Brunch was at ten. It’s been moved to noon.',help:'“Moved to” introduces the new time. Ask about the new time, then check what it replaced.',
 slots:[[['ten','instead of','Did you say','noon'],2,'Start with a question.'],[['noon'],0,'Check the new time first.'],[['instead of'],0,'Compare the two times.'],[['ten'],0,'Which was the original time?']],
 transfer:'Dance studio · You are a dancer. Practice is on Friday now, not Monday. Ask a question to check the change. Mention both days.'
}
const ja:Pack={
 scene:'プール・選手',line:'14時 ━━━ 15時　／　15時＿泳ぎ続けます。',help:'泳ぎ続けます（およぎつづけます）。継続の終点は「まで」、完了の期限は「までに」。',
 slots:[[['までに','まで'],1,'泳ぎ続けるのは、一度で終わる動作かな？'],[['継続','完了の期限'],0,'泳いでいる時間の幅に注目。']],
 transfer:'ホテル・あなたは受付係です。鍵の返却期限は午前10時。お客様に一文でお願いしてください。'
}
// Fixed nouns only. Practice examples use no case names or answers.
const samples=['공원','바다','터널'].map(n=>n+particle(n,'topic')+' ‘'+n+particle(n,'direction')+'’').join(', ')
const ko:Pack={
 scene:'거리 · 안내원',line:'은행＿ ＿. 처음 만난 분에게 길을 안내하세요.',help:'ㄹ 이외의 받침이 있으면 ‘으로’, 받침이 없거나 ㄹ 받침이면 ‘로’를 붙여요. 처음 만난 분에게는 ‘가세요’처럼 공손하게 말해요. '+samples+'.',
 slots:[[['로','으로'],1,'‘행’의 받침은 ㅇ이에요. ㄹ 받침이 아니므로 ‘으로’를 붙여요.'],[['가세요','가'],0,'‘가’는 반말이에요. 처음 만난 분에게 공손하게 말해 보세요.']],
 transfer:'학교 · 이번에는 선생님이에요. 손님에게 먼저 학교에 오고 그다음 교실에 가는 길을 정중하게 안내하세요. ‘학교’와 ‘교실’ 바로 뒤에 방향 조사를 붙여 보세요.'
}
export const packs:Record<Language,Pack>={zh,en,yue,ja,ko}
