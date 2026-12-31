/* 更新履歴。公開のたびに、いちばん上に1つ足す（tools/check.js が足し忘れを止める）
   v は使う人に見せる番号。新しい機能は 1.2、直しや改良は 1.1.3 のように上げる。
   n は data.js の VERSION と同じ数。has は [記号, 日本語, 英語] で、できるようになったことを短く書く */
'use strict';
const LOG = [
  { v: '1.2.1', n: 40, on: '2026-12-31', has: [['jheart', '英雄のできることを、味方を回復、沈黙、味方の速度を上げるなど、細かく選べるように', 'Finer hero filters, such as heals allies, silence or raises ally speed']] },
  { v: '1.2', n: 39, on: '2026-12-31', has: [['hex', '「その他」にフリー編成。1〜5編成を選んで自動編成', 'Free build under Other. Pick one to five teams and build them automatically'], ['jheart', '英雄を、勢力と役割で複数選んで絞り込み', 'Filter heroes by several factions and classes'], ['person', '英雄情報タブ。134体の基礎情報、スキルの日本語の説明、頂上リーグの記録、ティア表', 'Heroes tab with the basics, short skill notes, Supreme League records and a tier list'], ['star', '英雄に自分でティアを付けられる', 'Rate heroes with your own tiers'], ['peak', 'ステージタブ。突破した編成を、借りた英雄とプレイ動画も一緒に、シーズンとフェーズごとに記録', 'Stages tab for teams that cleared a stage, by season and phase, with the borrowed hero and your video'], ['camera', 'ステージの記録は、勝った後のリプレイの録画から編成と配置を読める', 'Read the team and placement of a stage record from a video or screenshots'], ['camera', 'どの画面のスクショを読めるかを、見本の絵で表示', 'Sample pictures show which screenshots can be read'], ['tap', '画面の名前を、することが分かる言葉に。編成作成、保存編成、育成登録', 'Clearer screen names: Saved teams and Add heroes'], ['info', 'メニューを、編成の準備、ヘルプ、設定の3つに整理', 'Menu grouped into Get ready, Help and Settings'], ['gem', '残響とアクセサリを日本語名に。残響に記号も付いた', 'Symbols for every artifact']] },
  { v: '1.1.2', n: 36, on: '2026-12-31', has: [['clock', 'メニューに更新履歴を追加', 'Update history in the menu']] },
  { v: '1.1.1', n: 35, on: '2026-12-31', has: [['camera', 'スクショで読める英雄が増えた', 'Screenshots now recognize more heroes, including some skins'], ['check', '迷った英雄は決めつけず、確認に回す', 'Unclear heroes are left for you to check']] },
  { v: '1.1', n: 34, on: '2026-12-31', has: [['camera', '英雄ホールのスクショで、英雄、ランク、武器をまとめて登録', 'Add heroes, ranks and weapons at once from hero hall screenshots']] },
  { v: '1.0', n: 33, on: '2026-12-30', has: [['person', '自分の育成に合わせて自動編成', 'Teams built from your own heroes'], ['sword', '相手の編成に合わせて組み直し', 'Teams that change to beat the enemy'], ['two', '頂上リーグの2連戦に対応', 'Two matches in a row in Supreme League'], ['link', '編成の保存と、リンクでの共有', 'Save teams and share them by link']] },
];
const logSheet = () => open(L('更新履歴', 'Update history'), () => `
  <ol class="log">${LOG.map((x, i) => `<li${i ? '' : ' class="now"'}><h3><b class="num">${x.v}</b>${i ? '' : `<span class="tag real">${L('今の版', 'Current')}</span>`}<time class="num" datetime="${x.on}">${x.on.replace(/-/g, '/')}</time></h3>${x.has.map(([p, ja, en]) => `<p>${svg(p, 22)}<span>${L(ja, en)}</span></p>`).join('')}</li>`).join('')}</ol>`);
