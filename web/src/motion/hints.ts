import type {Language} from '../../../shared/index.ts'
import {five} from './words.ts'

// Authored reasoning operations only. No codes, room text or generated cases.
const bank=[
 // 1 · Luggage
 five("回看自己的笔记，分出首位和末位两条线索。", "Reopen your note. Separate clues for the first and last digits.", "睇返自己筆記，分開頭位同尾位。", "自分のメモで先頭と末尾の手掛かりを分けよう。", "내 메모에서 첫 자리와 끝 자리 단서를 나눠 보세요."),
 five("问搭档月牙朝向对应哪一栏，箱子的哪一面对应末位。", "Ask which column matches the crescent’s tips and which side of the case sets the last digit.", "問拍檔月牙尖對邊欄，箱邊一面定尾數。", "月の先の向きと列の対応、箱のどの面が末尾を決めるかを聞こう。", "초승달 끝 방향에 맞는 열과 끝 자리를 정하는 상자 면을 물어보세요."),
 five("先按月牙方向选栏，读首位。再确认看箱底还是箱盖，取末位。按首位、末位输入，每个人都要验证。", "Match the crescent’s direction to a column for the first digit. Check base or lid for the last digit. Enter them in that order. Everyone must tap Unlock.", "先用月牙方向揀欄讀頭位，再分清箱底定箱蓋攞尾數。頭位行先，個個都要驗證。", "月の先の向きで列を選び、先頭の数字を読む。底かふたかで末尾を選ぶ。この順に入力し、全員が開錠を押そう。", "초승달 방향으로 열을 골라 첫 숫자를 읽으세요. 바닥과 뚜껑 중 해당하는 면에서 끝 숫자를 찾으세요. 첫 자리부터 입력하고 모두 잠금 풀기를 누르세요."),
 // 2 · Lights
 five("看笔记里的亮灯记录，区分图案和编号。", "Read the light log. Separate symbols from numbers.", "睇亮燈記錄，分清圖案同號碼。", "点灯メモで絵と番号を分けよう。", "점등 기록에서 그림과 번호를 구분하세요."),
 five("问最早和最晚亮的图案，再问各自编号。", "Ask which symbols lit first and last and what their numbers are.", "問邊個圖案最先同最尾著燈，再問號碼。", "最初と最後に光った絵と、それぞれの番号を聞こう。", "맨 처음과 마지막에 켜진 그림과 각 번호를 물어보세요."),
 five("把先亮的图案换成首位，最后亮的换成末位。别按画面排列。", "Use the first light’s number, then the last light’s number. Ignore screen order.", "先著嗰個做頭位，最尾著做尾位，唔好跟畫面次序。", "最初の絵の番号、最後の絵の番号の順。画面の並びには従わないよ。", "처음 켜진 그림의 번호 뒤에 마지막 그림의 번호를 붙이세요. 화면 순서와 달라요."),
 // 3 · Clock
 five("把原定时刻和变更分钟数分开。", "Separate scheduled time from minutes of change.", "分開原定時間同改動分鐘。", "予定時刻と変更の分数を分けよう。", "예정 시각과 변경된 분 수를 나누세요."),
 five("问小时、分针指向、变动方向和分钟数。", "Ask for the hour, minute hand position, direction of change and minutes.", "問鐘數、分針指邊、早定遲同幾多分。", "時、長針の位置、変更の向きと分数を聞こう。", "시, 분침 위치, 변경 방향과 분 수를 물어보세요."),
 five("分针指的钟面数字乘五，拼回原定时刻。按变更方向计算，满一小时进位，写四位时分。", "Multiply the minute hand’s dial number by five. Restore the schedule, apply the change, carry full hours and enter HHMM.", "分針指住嘅數乘五，夾返原定時間。照改動方向計，夠鐘進位，入四位時分。", "長針の数字に五を掛けて予定時刻を作る。変更を反映し、時を繰り上げて時分を四桁で入力しよう。", "분침이 가리킨 숫자에 5를 곱해 예정 시각을 만들어요. 변동을 적용하고 한 시간이 넘으면 올려 시분 네 자리를 쓰세요."),
 // 4 · Gate
 five("找入口的方位线索和门灯线索。", "Find clues about the gate’s direction and its lamp.", "搵入口方位同門燈嘅線索。", "入口の方角と門灯を探そう。", "입구 방향과 문등 단서를 찾으세요."),
 five("问钟楼哪侧是入口，要认哪盏灯，各怎么查号。", "Ask which side of the tower, which lamp and how each maps to a digit.", "問鐘樓邊面、認邊盞燈，同埋點查號碼。", "時計塔のどちら側か、どの灯りか、各番号の引き方を聞こう。", "시계탑 어느 쪽인지, 어떤 등인지, 각각 어떻게 번호를 찾는지 물어보세요."),
 five("方位查门号首位，灯的特征查末位。把两个结果依次连起来。", "Look up the first digit by gate direction and the last by lamp. Join them in that order.", "方位查頭位，燈嘅特徵查尾位，順住拼埋。", "門の方角で先頭、灯りで末尾を引いて順に並べよう。", "방향으로 첫 자리, 등으로 끝 자리를 찾아 이어 쓰세요."),
 // 5 · Grid
 five("在笔记中找起点与每步的变化。", "Locate the starting square and the change per step.", "睇起點同每步點變。", "出発マスと一歩の変化を確認しよう。", "출발 칸과 한 걸음의 변화를 찾으세요."),
 five("问先走哪步、哪里封路、各方向令格号怎么变。", "Ask about the first move, blocked paths and how each direction changes the number.", "問行邊步先、邊度封路、每個方向改幾多。", "最初の一歩、通行止め、方角ごとの増減を聞こう。", "첫 이동, 막힌 길, 방향별 번호 변화를 물어보세요."),
 five("从起点格号开始，按可走的顺序每步更新一次格号。填终点，不填走了几步。", "Start with the initial square. Update the number after each legal move. Enter the final square, not the step count.", "由起點開始，跟行得通嘅次序逐步改格號，填終點格號。", "通れる順に一歩ずつ番号を更新し、到着マスの番号を入れよう。", "출발 번호에서 길이 열린 순서로 한 걸음씩 계산하세요. 마지막 칸 번호를 입력하세요."),
 // 6 · Platform
 five("分开看桥头方向和路灯次序。", "Separate bridge direction from lamp order.", "分開睇橋頭方向同燈嘅次序。", "橋の方角と街灯の順番を分けよう。", "다리 방향과 가로등 순서를 구분하세요."),
 five("问走哪边、第几盏、方向和次序怎样编码。", "Ask which way, which lamp and how each is coded.", "問向邊行、第幾盞燈、兩樣點轉號碼。", "進む方角、何番目の灯りか、各数字の対応を聞こう。", "진행 방향, 몇 번째 등인지, 각각의 숫자를 물어보세요."),
 five("从桥头沿指定方向数灯。用方向查首位，序号查末位，不把序号直接填进去。", "Count lamps along the chosen direction. Direction gives the first digit. Look up the lamp’s index for the last digit.", "由橋頭跟方向數燈，方向查頭位，第幾盞查尾位，唔係直接填次序。", "橋から指定方向に数え、方角で先頭、灯りの順番で末尾の数字を引こう。", "다리에서 해당 방향으로 등을 세고 방향으로 첫 자리, 등 순서에 해당하는 숫자로 끝 자리를 찾으세요."),
 // 7 · Letter
 five("把收到信的年份和在途时长分列。", "Separate the arrival year from travel time.", "分開收信年份同路程年數。", "到着年と経過年数を分けよう。", "받은 해와 걸린 연수를 나누세요."),
 five("问收件年份由什么确定，哪段邮程要计入。", "Ask how to identify the arrival year and which travel periods count.", "問點查收信年份，邊段郵程要計。", "到着年を決める手掛かりと数える期間を聞こう。", "받은 해를 정하는 단서와 포함할 기간을 물어보세요."),
 five("先确定到达年份，按所选邮袋或分段记录算总年数。从到达年份倒推寄出年份。", "Identify the arrival year. Use the chosen mailbag or total the listed stages. Count back that many years to find the posting year.", "搵收信年份，照郵袋或者各段記錄計總年數，再倒數返寄信年份。", "到着年を決め、該当する郵袋か各区間の記録で総年数を出す。到着年から引いて投函年を求めよう。", "도착 연도를 찾고 해당 우편 자루나 구간별 기록으로 총 연수를 구하세요. 도착 연도에서 빼면 보낸 해예요."),
 // 8 · Date
 five("先分清邮戳形状，再找日期顺序。", "Identify the stamp shape and date order.", "先分郵戳形狀，再睇日期次序。", "消印の形と日付の順を見よう。", "소인 모양과 날짜 순서를 확인하세요."),
 five("问哪枚戳表示寄出，左右差多少，哪边写月。", "Ask which stamp means posting, the gap between sides and which side is the month.", "問邊個印係寄出、兩邊差幾多、月份寫邊面。", "差出日の印、左右の差、月を書く側を聞こう。", "발송 소인, 양쪽 차이와 월을 적는 쪽을 물어보세요."),
 five("选寄件戳。用左数和该戳的差求右数，再按日期格式取月份。个位月份前补零。", "Choose the posting stamp. Apply its difference to the left number to find the right one. Read the month by date order and pad a single digit with zero.", "揀寄件戳，用左數同差額算右數。跟日期格式攞月份，個位前面補零。", "差出日の印の左の数と差から右を求める。書式に沿って月を選び、一桁なら前にゼロを付けよう。", "발송 소인의 왼쪽 수와 차이로 오른쪽 수를 구하세요. 날짜 순서에 따라 월을 찾고 한 자리면 앞에 0을 붙이세요."),
 // 9 · Witnesses
 five("分清事件顺序和证人编号。", "Keep event order separate from witness IDs.", "分清事件先後同證人編號。", "出来事の順序と証人番号を区別しよう。", "사건 순서와 증인 번호를 구분하세요."),
 five("问最先和最后发生什么，谁听见或看见了。", "Ask what happened first and last and who heard or saw each event.", "問最先同最尾發生咩事，邊個聽到或者見到。", "最初と最後の出来事、誰が聞いたか見たかを聞こう。", "처음과 마지막에 무슨 일이 있었고 누가 듣거나 봤는지 물어보세요."),
 five("先排事件，再把两个事件各换成证人编号，按时间先后拼接，不按编号大小排。", "Order the events first. Replace each with its witness ID. Join chronologically, not numerically.", "排好事件，換做對應嘅證人編號，跟時間拼埋，唔好跟大細。", "出来事を時系列にして証人番号に置き換え、数字の大小に関係なく順に並べよう。", "사건을 시간순으로 놓고 증인 번호로 바꾸세요. 숫자 크기와 관계없이 시간순으로 붙이세요."),
 // 10 · Train
 five("找行程目的和同行条件。", "Find the destination and travel requirements.", "搵目的地同同行條件。", "行き先と同伴条件を確認しよう。", "목적지와 동행 조건을 확인하세요."),
 five("问要去哪里，谁也要上车，哪张表分别管哪一位。", "Ask where to go, who must board and which table sets each digit.", "問去邊、邊個都要上車、各張表定邊一位。", "行き先、同乗者、どの表が何桁目を決めるか聞こう。", "행선지, 함께 탈 대상, 각 자리를 정하는 표를 물어보세요."),
 five("用目的地筛首位，用同行条件筛末位。拼好后再反查两项是否同时满足。", "Use the destination for the first digit and the companion rule for the last. Check both conditions together.", "目的地揀頭位，同行條件揀尾位，再對兩個條件係咪都啱。", "行き先で先頭、同伴条件で末尾を選び、両方を満たすか照合しよう。", "목적지로 첫 자리, 동행 조건으로 끝 자리를 정한 뒤 두 조건이 모두 맞는지 확인하세요."),
 // 11 · Meeting
 five("把最早能到和最晚要走分开记。", "Separate earliest arrival from latest departure.", "分開睇最快到同最遲走。", "最も早い到着と出発の限界を分けよう。", "가장 이른 도착과 떠날 시각을 구분하세요."),
 five("问到站、上车时间，开席规则和不可用的时段。", "Ask about arrival, boarding, seating rules and unavailable times.", "問到站、上車、開席規矩同邊段時間唔得。", "到着、乗車、開始条件、使えない時間帯を聞こう。", "도착, 승차, 시작 조건과 불가능한 시간대를 물어보세요."),
 five("列出能赶上的整点，再按笔记排除不开放、已满或时间不够的选择。用二十四小时制，只填小时。", "List feasible whole hours. Use the notes to rule out closed, full or too-short slots. Enter only the hour in 24-hour time.", "列出趕得切嘅整點，照筆記剔走唔開、滿座或者唔夠時間嘅，淨係填廿四小時制鐘數。", "間に合う正時を並べ、営業条件、満席、必要時間で絞ろう。二十四時間表記の時だけを入力。", "가능한 정시를 나열하고 운영 조건, 만석, 필요한 시간으로 좁히세요. 24시간제의 시만 입력하세요."),
 // 12 · Wishes
 five("把路线编号和最后的结局选择分开。", "Separate the route number from your ending choice.", "分開路線編號同最後揀嘅結局。", "路線番号と最後の結末選択を分けよう。", "노선 번호와 마지막 결말 선택을 구분하세요."),
 five("问两份心愿各要求什么，哪条规则管路线的哪一位。", "Ask what each wish requires and which digit each rule determines.", "問兩個願望要咩，邊條規則定邊一位。", "二つの願いと、それぞれが決める桁を聞こう。", "각 소원에 필요한 것과 각 규칙이 정하는 자리를 물어보세요."),
 five("送信目的地定首位，同行条件定末位。路线满足两份心愿后，再商量一个共同结局，各自选好并验证。", "Use the delivery destination first and the companion rule last. Check both wishes, then agree on one ending and each submit it with the route.", "送信地點揀頭位，同行條件揀尾位。對清兩個心願，再商量同一個結局，各自揀好驗證。", "配達先で先頭、同伴条件で末尾を決めよう。両方の願いを確かめ、結末を相談して全員同じものを選び開錠。", "배달 목적지로 첫 자리, 동행 조건으로 끝 자리를 정해요. 두 소원을 확인한 뒤 같은 결말을 골라 각자 잠금을 푸세요."),
 // 13 · Timetable
 five("找出原定发车时刻和延误通知。", "Find the scheduled departure and the delay notice.", "搵原定開車時間同延誤通知。", "発車予定と遅れの通知を探そう。", "예정 출발 시각과 지연 안내를 찾으세요."),
 five("向同伴核对原定小时、分钟和每张变更单。", "Ask for the original hour, minutes and each change notice.", "問原定鐘數、分鐘同每張變更單。", "予定の時と分、各変更通知を聞こう。", "원래 시와 분, 각 변경 안내를 물어보세요."),
 five("原定时刻加每笔不同的延误，重复通知只计一次。分钟满一小时进位，写四位时分。", "Add each distinct delay to the schedule once. Carry whole hours and enter HHMM.", "原定時間加晒各次延誤，同一張只計一次。夠鐘進位，填四位時分。", "予定に各遅延を一度ずつ加え、時間を繰り上げて時分四桁にしよう。", "예정 시각에 각 지연을 한 번씩 더하고 한 시간이 넘으면 올려 시분 네 자리로 적으세요."),
 // 14 · Theatre
 five("分清剧场开演时间和改期通知。", "Separate show time from schedule changes.", "分清開場時間同改期通知。", "開演予定と変更のお知らせを分けよう。", "공연 시작 시각과 변경 공지를 구분하세요."),
 five("问原定开演时刻，各张通知各延后多少。", "Ask for the original curtain time and the delay on each notice.", "問原定幾點開場、每張通知遲幾耐。", "元の開演時刻と各通知の遅れを聞こう。", "예정 개막 시각과 공지별 지연 시간을 물어보세요."),
 five("按通知编号去重，累加延后分钟。从原定开演时刻向后推，填四位时分。", "Count each notice ID once. Add those minutes to curtain time and enter HHMM.", "每個通知號計一次，將分鐘加落原定開場時間，填四位時分。", "通知番号の重複を除いて遅れを合計し、開演予定に加えて時分四桁にしよう。", "같은 공지 번호는 한 번만 세고 합계 분을 개막 시각에 더해 시분 네 자리를 입력하세요."),
 // 15 · Tide
 five("读自己的送信条，分清要问谁和告诉谁。", "Read your slip. Check whom to ask and whom to tell.", "睇送信紙，分清問邊個同話畀邊個。", "自分の配達メモで聞く相手と伝える相手を確認しよう。", "배달 쪽지에서 물어볼 상대와 알려 줄 상대를 구분하세요."),
 five("问自己礼物对应的地标、相对方向和这一轮的印记。", "Ask for your gift’s landmark, relative direction and current seal.", "問自己份禮物對住咩地標、邊個方向同今輪印仔。", "自分の贈り物の目印、相対方向、今のスタンプを聞こう。", "내 선물의 기준 지점, 상대 방향, 이번 도장을 물어보세요."),
 five("从地标走一格。若说的是地标在礼物哪边，就反向走。核对收到的印记再放礼物。", "Move one square from the landmark. Reverse the direction if the landmark was described relative to the gift. Check the received seal before placing.", "由地標行一格。如果講嘅係地標喺禮物邊邊，就掉轉行。對啱收到嘅印仔再放禮物。", "目印から一マス。贈り物から見た目印の方向なら逆に進もう。聞いたスタンプを確認して配置。", "기준점에서 한 칸 이동하세요. 선물 기준으로 지점을 설명했다면 반대로 가세요. 받은 도장을 확인하고 놓으세요."),
]
export function guidance(topic:number,level:1|2|3,lang:Language){
 if(!Number.isInteger(topic)||topic<0||topic>14)throw new RangeError('Invalid task')
 return bank[topic*3+level-1][lang]
}
