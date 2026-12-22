'use strict';
/* 街の人との会話 */
const FAMILY = ['佐伯', '黒田', '三枝', '古賀', '名取', '浜口', '小野寺', '須藤', '安西', '堀', '波多野', '江島'], WORKS = { city: ['会社員', '板前', '配管工', 'バーテンダー', '夜勤明けの看護師', 'タクシー運転手', '古着屋の店員'], rural: ['米農家', '果樹農家', '猟師', '郵便配達員', '直売所の店員'] };
const LINES = {
  city: ['傘なんて、この街じゃ三日で壊れるよ。', '運河に落ちた車、今月だけで四台だって。', '電車は海沿いを通るんだ。晴れたら眺めがいいらしい。見たことないけど。', '錆鮫組の連中とは目を合わせないほうがいい。', '終電を逃してね。もう歩いて帰るよ。', 'この街は雨が多いけど、冬の雪はきれいだよ。'],
  rural: ['街の人かい。こっちは静かだろう。', '今年は雨が多くて、田んぼばかり元気だ。', 'トラクターは勝手に乗らんでくれよ。', '夜中に基地のほうで、戦車の音がするんだ。', '刑務所から出てきた人は、だいたい黙って駅へ歩いていくね。'],
  hint: ['第三団地の押し入れから、変な声がするんだって。ピポ、ピポって。', '廃墟には近寄らないで。魔法陣があって、死人が歩くの。', 'ゾンビは火に弱いらしい。瓶と布とガソリンで火炎瓶を作るといい。', '南の沖に灯台の島がある。桟橋の船で行けるよ。何か隠してあるって噂だ。', '警官になりたいなら、地図の青い「警」の印へ行くといい。いつも人手不足だ。', '銭湯に入れば、血も警察も落ちるって話だ。', '基地には近寄るな。見つかったら撃たれるぞ。', '警官に銃を向けられたら、動かないことだ。捕まるだけで済む。', '刑務所の窓口で保釈金を払えば、すぐ出られるらしい。', '車を売るなら西の解体屋。戦車でも買うって言ってたな。', '電車は一回四十円。止まっている間に乗り降りするんだ。'],
  inmate: ['ここの飯は、雨より味が薄い。', '出たあとで三人も殺せば、次は手錠じゃなくて弾が飛んでくる。', '俺は車を一台借りただけだ。返すつもりだった。', '看守に金を渡せば、早く出られるぞ。'],
  cop: ['傘もささずに、どうしました。', '夜の一人歩きは気をつけて。', 'どうも見覚えのある顔ですね。覚えておきます。'], army: ['ここは立入禁止だ。戻れ。', '任務中だ。話すことはない。'],
  blood: ['そ、その血……。何でもない、何も見てない。', '怪我してるの？　……違う、それ、あなたの血じゃない。'],
};
const who = (p) => { const ru = p.x > RURAL_X, L = ru ? WORKS.rural : WORKS.city; return p.inmate ? `受刑者 ${FAMILY[p.seed % 12]}` : p.kind === 'army' ? '兵士' : p.kind === 'cop' ? (G.jail ? '看守' : '警官') : `${L[p.seed % L.length]}の${FAMILY[p.seed % 12]}`; };
const canTalk = (p) => p.ally ? !p.dead : !p.dead && !p.clerk && !p.resident && !p.crook && !p.cuffed && !p.quarry && !p.patient && !p.hail && !p.car && !p.foe && !p.burn && !p.report && (p.kind === 'civ' ? p.st !== 'flee' && p.st !== 'crawl' : (p.kind === 'cop' || p.kind === 'army') && G.heat === 0 && !p.angry);
UI.chat = function (p, line) {
  if (p.ally) { Crew.menu(p); return; }
  const pl = G.player; p.a = Math.atan2(pl.y - p.y, pl.x - p.x); const kind = p.inmate ? 'inmate' : p.kind === 'civ' ? (pl.blood > 0.35 && G.gore ? 'blood' : p.x > RURAL_X ? 'rural' : 'city') : p.kind, say = (k) => { const L = LINES[k]; p.ln = (p.ln === undefined ? p.seed : p.ln) + 1; return L[p.ln % L.length]; };
  this.open(who(p), (b) => {
    this.p(b, `「${line || say(kind)}」`);
    this.item(b, '世間話をする', null, '', () => { p.trust = Math.min(1, (p.trust || 0) + 0.3); this.chat(p); });
    if (p.kind === 'civ' && !p.inmate) {
      if (!p.post) this.item(b, '「仲間になろうぜ」と誘う', null, '話したり渡したりして仲良くなると、うなずきやすい', () => Crew.ask(p));
      this.item(b, '街のことを聞く', null, '', () => this.chat(p, say('hint')));
      this.item(b, '¥50 渡す', null, '', () => { if (this.pay(50)) { p.trust = 2; this.chat(p, 'え、いいの？　……ありがとう。あなたのことは誰にも言わないよ。'); } }, G.money < 50);
      this.item(b, '脅して金を出させる', null, '通報されるかもしれない', () => { this.close(); if (p.robbed || chance(0.25)) { this.toast(`${who(p)}「助けて！」`); } else { const n = irand(30, 140); p.robbed = true; G.money += n; Snd.play('cash'); this.toast(`${yen(n)} を奪った`); } p.st = 'flee'; p.stT = 8; p.fx = pl.x; p.fy = pl.y; if (chance(0.6)) p.report = { t: 6, sev: 0.8 }; });
    }
    this.item(b, '立ち去る', null, '', () => this.close());
  }, 'chat');
};
