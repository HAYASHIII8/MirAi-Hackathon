import type {Language} from '../../shared/index.ts'

// Public story context only. Never select text from a player, a room, or the answer key.
// The second sentence is a voluntary conversation prompt, not a game action.
type Lines = readonly [scene: string, question: string]
const passages: ReadonlyArray<Record<Language, Lines>> = [
  {
    zh: ["末班车走了。月台上，一只猫还守着一只旧箱子。","你看到的记号在箱子的什么位置？"],
    yue: ["尾班車開咗。月台仲有隻貓守住個舊喼。","你見到個記號喺個喼邊個位？"],
    en: ["The last train has gone. A cat is guarding an old suitcase.","Where on the case did you see the mark?"],
    ja: ["終電の後、ホームで猫が古いかばんを見張っている。","目印はかばんのどこにあった？"],
    ko: ["막차가 떠난 뒤에도 고양이 한 마리가 낡은 가방을 지키고 있어요.","표시는 가방 어디에 있었어요?"]
  },
  {
    zh: ["找对箱子了。猫碰了碰搭扣，几盏小灯接连亮起。","你那边先亮的是哪一盏？"],
    yue: ["搵啱個喼喇。隻貓掂一掂個扣，啲燈就逐盞着。","你嗰邊邊盞燈先着？"],
    en: ["You found the suitcase. A tap of the cat’s paw sets off a row of lights.","Which light came on first on your side?"],
    ja: ["かばんが見つかった。猫が留め具に触れると、ランプが順に光った。","そっちで最初に光ったのはどれ？"],
    ko: ["가방을 찾았어요. 고양이가 잠금쇠를 건드리자 불이 차례로 켜졌어요.","그쪽에서는 어떤 불이 먼저 켜졌어요?"]
  },
  {
    zh: ["灯亮齐了，箱锁上露出一只小钟。","你说的是原定时间，还是实际出发的时间？"],
    yue: ["啲燈着晒，喼鎖上面露出咗個細鐘。","你講緊原定時間，定係實際開車時間？"],
    en: ["With the lights on, you can see a tiny clock on the lock.","Do you mean the scheduled departure or when the train actually left?"],
    ja: ["ランプがそろうと、鍵の小さな時計が見えてきた。","それは発車予定の時刻？ それとも実際に出た時刻？"],
    ko: ["불이 다 켜지자 자물쇠에 달린 작은 시계가 보였어요.","예정 시각을 말한 거예요, 아니면 실제로 출발한 시각이요?"]
  },
  {
    zh: ["旧车票的背面，钟楼旁画着一扇门。","从哪个地标往哪个方向走？"],
    yue: ["舊車飛背面畫咗座鐘樓，隔籬有道門。","由邊個地標起步？向邊個方向行？"],
    en: ["On the back of the ticket, a gate stands beside the clock tower.","Which landmark should I start from, and which way do I go?"],
    ja: ["古い切符の裏には、時計塔の隣に門が描いてある。","何を目印に、どっちへ行けばいい？"],
    ko: ["낡은 표 뒷면을 보니 시계탑 옆에 문이 그려져 있어요.","어디를 기준으로 어느 쪽으로 가면 돼요?"]
  },
  {
    zh: ["门后是条小路。雾里只能看清脚边的格子。","先往哪边走？到了哪里再转弯？"],
    yue: ["門後面有條小路。大霧到淨係睇到腳邊啲格仔。","先行邊邊？去到邊度先轉彎？"],
    en: ["Beyond the gate, the fog hides all but the squares underfoot.","Which way first? Where do I turn?"],
    ja: ["門の向こうは霧の中。足元のマスしか見えない。","最初はどっち？ どこまで行ったら曲がるの？"],
    ko: ["문 너머에 안개가 껴서 발밑의 칸만 보여요.","먼저 어느 쪽으로 가요? 어디서 꺾어요?"]
  },
  {
    zh: ["到了桥头。站牌褪了色，岸边还有几盏灯。","从哪一头开始数？要找第几盏？"],
    yue: ["到咗橋頭。站牌甩晒色，岸邊仲有幾盞燈。","由邊頭開始數？要搵第幾盞？"],
    en: ["At the bridge, the station sign has faded. Lamps line the shore.","Which end do we count from? Which lamp do we need?"],
    ja: ["橋のたもとに着いた。駅名はもう読めないが、岸に明かりが並んでいる。","どっち側から数えて何番目の明かり？"],
    ko: ["다리 입구에 도착했어요. 역 이름은 바랬지만 물가에 등이 늘어서 있어요.","어느 쪽부터 세면 돼요? 몇 번째 등이에요?"]
  },
  {
    zh: ["折叠地图指向旧邮局。柜台上有封迟到的信。","你查到的是具体年份，还是路上花的时间？"],
    yue: ["張摺埋嘅地圖指住舊郵局。櫃面有封遲咗到嘅信。","你查到嘅係邊一年，定係等咗幾多年？"],
    en: ["The folded map leads to an old post office. A letter arrived late.","Did you find a year or a number of years?"],
    ja: ["折りたたみ地図をたどると、古い郵便局に着いた。遅れて届いた手紙がある。","それは届いた年？ それとも届くまでにかかった年数？"],
    ko: ["지도를 따라 옛 우체국에 왔어요. 뒤늦게 도착한 편지가 있어요.","몇 년도인지 알아냈어요, 아니면 몇 년이 걸렸는지요?"]
  },
  {
    zh: ["年份查清了。邮局的旧日历还得翻到寄信那一页。","这个日期先写月还是先写日？"],
    yue: ["搵到年份喇。仲要喺舊日曆度搵返寄信嗰日。","呢個日期寫月份先定日子先？"],
    en: ["You have the year. Find the mailing date on the old calendar.","Does the month or the day come first here?"],
    ja: ["年がわかった。古い暦で手紙を出した日を探そう。","この日付、月と日のどっちが先？"],
    ko: ["연도를 알아냈어요. 옛 달력에서 편지를 보낸 날을 찾아봐요.","이 날짜는 월과 일 중 어느 쪽을 먼저 써요?"]
  },
  {
    zh: ["那天的值班簿里，几个人记下了不同的瞬间。","谁最先注意到动静？后来发生了什么？"],
    yue: ["嗰日嘅當值簿入面，幾個人記低咗唔同嘅片段。","邊個最先發覺有動靜？之後發生咩事？"],
    en: ["The station log has several accounts of that day. Each covers a different moment.","Who noticed something first? What happened after that?"],
    ja: ["その日の当直日誌には、それぞれ違う場面が記されている。","最初に気づいたのは誰？ その後、何があったの？"],
    ko: ["그날 당직 일지에는 저마다 다른 순간을 기록해 뒀어요.","누가 먼저 알아챘어요? 그 뒤에 무슨 일이 있었어요?"]
  },
  {
    zh: ["证人认出了箱子。回信盖好邮戳，该选车了。","除了目的地，选车还得考虑什么？"],
    yue: ["證人認得個喼。封回信蓋好郵戳，係時候揀車喇。","除咗去邊，揀車仲要留意啲咩？"],
    en: ["A witness recognizes the case. The reply is stamped. Now choose a train.","What else matters besides where the train goes?"],
    ja: ["目撃者がかばんを覚えていた。返事に消印を押して、列車を選ぼう。","行き先のほかに、どんな条件がある？"],
    ko: ["목격자가 가방을 알아봤어요. 답장에 소인도 찍었으니 이제 열차를 골라요.","목적지 말고 또 어떤 조건이 있어요?"]
  },
  {
    zh: ["车次定了。还有人从城的另一头赶来。","你最早几点能到？那时还有空位吗？"],
    yue: ["揀好班車喇。仲有人由城嗰頭趕緊過嚟。","你最快幾點到？嗰陣仲有冇位？"],
    en: ["You’ve picked a train. A friend is still on the way.","What’s the earliest you can get here? Is there room then?"],
    ja: ["乗る列車が決まった。仲間がまだ街の反対側から向かっている。","早くて何時に着ける？ その時間は空いてる？"],
    ko: ["열차를 정했어요. 아직 마을 반대편에서 오고 있는 일행이 있어요.","가장 빨리 오면 몇 시예요? 그때 자리가 있어요?"]
  },
  {
    zh: ["人到齐了。月台的钟再次响起，两个心愿还等着你们。","哪条路线能兼顾两边的心愿？我们选同一个结局吗？"],
    yue: ["人齊喇。月台嘅鐘又響，仲有兩個心願等住你哋。","行邊條線先可以兩邊都顧到？我哋揀同一個結局好唔好？"],
    en: ["Everyone is here. The station clock chimes again. Two wishes remain.","Which route works for both wishes? Can we agree on an ending?"],
    ja: ["みんなそろった。駅の鐘がまた鳴る。残る願いは二つ。","どの路線なら両方の願いがかなう？ 結末はどうしようか？"],
    ko: ["다들 모였어요. 역의 종이 다시 울려요. 이제 두 가지 소원이 남았어요.","어떤 노선이면 두 소원을 다 이룰 수 있어요? 결말은 뭘로 할까요?"]
  }
]

export function storyThread(step:number, lang:Language, practice:boolean): Lines|undefined {
  if (practice || !Number.isInteger(step) || step<0 || step>=passages.length) return
  return passages[step]?.[lang]
}

// Epilogues use new situations. No solution, score or voice event enters the round.
export const travelBook = {
  "zh": {
    "focus": [
      "描述与确认",
      "照着地标指路",
      "按时间还原经过",
      "约定时间与条件"
    ],
    "ask": "试着问队友",
    "tryIt": "用另一种情景试试",
    "meaning": "查看释义",
    "again": "再试一次",
    "notes": [
      [
        "车票夹在箱底，背面画着一座钟楼。",
        "寄存处来了两件行李。客人说：“背包我自己拿，只寄存箱子。”",
        "寄存一件行李。",
        "寄存两件行李。",
        "“自己拿”的背包不算在寄存的行李里。"
      ],
      [
        "站牌后藏着一张折叠地图，边角印着邮局的徽记。",
        "你们正看同一幅街景。书店在剧院左边。队友从书店去剧院，画面里该往哪走？",
        "往右走。",
        "往左走。",
        "起点换成了书店。要到剧院，就得反过来。"
      ],
      [
        "邮差递来一枚铜邮戳，还有一封等着上车的回信。",
        "“关门前，店长取走了信。关门后，邮差才到。” 谁先到？",
        "店长。",
        "邮差。",
        "把两件事放在关门前后，留意“才”。"
      ],
      [
        "车站送来一台列车模型，纪念这趟同行。",
        "“我周三起才有空。”“我周五就出发了，周日才回来。” 这周约哪天？",
        "周四。",
        "周六。",
        "周三起有空，周五就要走。周四两人都在。"
      ]
    ]
  },
  "yue": {
    "focus": [
      "描述同確認",
      "睇住地標指路",
      "按時間講返經過",
      "約時間同講條件"
    ],
    "ask": "試吓問隊友",
    "tryIt": "換個情景試吓",
    "meaning": "睇意思",
    "again": "再揀過",
    "notes": [
      [
        "張車飛攝咗喺喼底，背面畫咗座鐘樓。",
        "客人帶咗個背囊同一個喼嚟，話：「背囊我自己孭，淨係寄存個喼。」",
        "寄存一件行李。",
        "寄存兩件行李。",
        "「淨係」即係只寄存個喼，背囊佢自己孭。"
      ],
      [
        "站牌後面收埋咗張地圖，角落有郵局個標誌。",
        "你哋睇緊同一張街景相。書店喺戲院左邊。由書店去戲院，喺相入面要向邊邊行？",
        "向右行。",
        "向左行。",
        "書店喺左邊，由書店返去戲院就要向右行。"
      ],
      [
        "郵差遞咗個銅郵戳過嚟，仲有封回信等住送上車。",
        "「未閂門，店長已經攞走咗封信。閂咗門，郵差先至到。」邊個早啲到？",
        "店長。",
        "郵差。",
        "「已經」同「先至」講緊兩件事嘅先後。"
      ],
      [
        "車站送咗架模型火車，紀念今次一齊走過嘅旅程。",
        "「我星期三先得閒。」「我星期五出發，星期日先返嚟。」今個星期約邊日？",
        "星期四。",
        "星期六。",
        "一個星期三先得閒，另一個星期五就走，星期四兩個都得。"
      ]
    ]
  },
  "en": {
    "focus": [
      "Check the details",
      "Give directions",
      "Put events in order",
      "Agree on a plan"
    ],
    "ask": "Ask your partner",
    "tryIt": "Try a new situation",
    "meaning": "Show meaning",
    "again": "Try again",
    "notes": [
      [
        "A ticket lies at the bottom of the case. A clock tower is sketched on the back.",
        "A traveler brings a backpack and a suitcase. “I’ll keep the backpack. Just store the suitcase.”",
        "One bag to store.",
        "Two bags to store.",
        "“I’ll keep” means the backpack stays with the traveler."
      ],
      [
        "A folded map behind the sign bears a post office stamp.",
        "You’re looking at the same street photo. The bookshop is left of the theater. Which way across the photo takes you from the shop to the theater?",
        "Go right.",
        "Go left.",
        "The shop is on the left, so the theater is to its right."
      ],
      [
        "The mail carrier hands you a brass postmark stamp and a reply ready to travel.",
        "“The manager picked up the letter before closing. The courier didn’t arrive until after closing.” Who came first?",
        "The manager.",
        "The courier.",
        "“Didn’t arrive until” puts the courier’s arrival after closing."
      ],
      [
        "A model train from the station is yours to keep, a reminder of the journey.",
        "“I’m free from Wednesday.” “I leave on Friday and won’t be back until Sunday.” Which day works this week?",
        "Thursday.",
        "Saturday.",
        "Thursday falls after Wednesday and before the trip."
      ]
    ]
  },
  "ja": {
    "focus": [
      "描写と確認",
      "目印と道案内",
      "出来事の順番",
      "待ち合わせと条件"
    ],
    "ask": "仲間に聞いてみよう",
    "tryIt": "別の場面で試す",
    "meaning": "意味を見る",
    "again": "やり直す",
    "notes": [
      [
        "かばんの底に切符があった。裏には時計塔の絵。",
        "荷物は二つ。「リュックは自分で持ちます。スーツケースだけ預かってください」",
        "一つ預かります。",
        "二つ預かります。",
        "「だけ」が付いたスーツケースを預かります。"
      ],
      [
        "標識の裏に折りたたみ地図。隅には郵便局のマーク。",
        "同じ写真を見ています。本屋は劇場の左です。写真の中で、本屋から劇場へ行くには？",
        "右へ行く。",
        "左へ行く。",
        "出発点は本屋。劇場はその右にあります。"
      ],
      [
        "配達員が銅の消印用スタンプと、列車に載せる返事の手紙を渡してくれた。",
        "「閉店前に店長が手紙を受け取りました。配達員が来たのは閉店後です」先に来たのは？",
        "店長。",
        "配達員。",
        "「前」と「後」を、同じ閉店時刻を基準に比べます。"
      ],
      [
        "旅の記念に、駅から列車の模型が届いた。",
        "「水曜からなら空いてるよ」「金曜から日曜まで旅行なんだ」今週、いつ会える？",
        "木曜日。",
        "土曜日。",
        "水曜から予定が空き、金曜からは旅行。木曜なら会えます。"
      ]
    ]
  },
  "ko": {
    "focus": [
      "설명과 확인",
      "길 안내",
      "사건의 순서",
      "약속과 조건"
    ],
    "ask": "동료에게 물어보기",
    "tryIt": "다른 상황에서 연습",
    "meaning": "뜻 보기",
    "again": "다시 해 보기",
    "notes": [
      [
        "가방 밑에서 표를 찾았어요. 뒷면에 시계탑이 그려져 있어요.",
        "짐은 두 개예요. “배낭은 제가 멜게요. 여행 가방만 맡아 주세요.”",
        "한 개를 맡아야 해요.",
        "두 개를 맡아야 해요.",
        "‘만’이 붙은 여행 가방을 맡아요. 배낭은 손님이 메요."
      ],
      [
        "표지판 뒤에서 접힌 지도를 찾았어요. 모서리에 우체국 표시가 있어요.",
        "거리 사진에서 서점은 극장 왼쪽에 있어요. 서점에서 극장으로 가려면 어느 쪽으로 가야 해요?",
        "오른쪽으로 가요.",
        "왼쪽으로 가요.",
        "서점이 왼쪽에 있으니 서점에서 보면 극장은 오른쪽이에요."
      ],
      [
        "집배원이 구리 도장과 열차에 실을 답장을 건넸어요.",
        "“문을 닫기 전에 점장님이 편지를 찾아갔어요. 문을 닫은 뒤에야 집배원이 왔어요.” 누가 먼저 왔어요?",
        "점장님.",
        "집배원.",
        "‘전에’와 ‘뒤에야’를 가게 문을 닫은 때를 기준으로 비교해요."
      ],
      [
        "함께한 여행을 기념해 역에서 모형 열차를 보내 왔어요.",
        "“수요일부터 시간이 돼요.” “금요일에 떠나서 일요일에 돌아와요.” 이번 주 언제 만날까요?",
        "목요일.",
        "토요일.",
        "수요일부터 시간이 되고 금요일에 떠나니 목요일에 만날 수 있어요."
      ]
    ]
  }
} as const
