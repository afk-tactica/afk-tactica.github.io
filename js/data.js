/* マップと英雄のデータ。新しい英雄やマップは、ここに足す。 */
'use strict';

/* アプリの中で使う版の数。更新の知らせと、端末の内容を残す仕組みが見る。直して公開するたびに1つ増やし、sw.js の番号と同じにする（tools/check.js が確かめる）。
   使う人に見せる番号（1.1.2 など）は js/log.js */
const VERSION = 36;
/* 目印（id）を変えたときの対応表。{ 前の目印: 今の目印 }。端末に残っている古い目印を、開いたときに直す。
   例 hero: { Tumble: 'Tamble' } 。一度公開した目印は、消すときも変えるときも必ずここに書く */
const RENAMED = { hero: {}, map: {}, art: {}, mode: {} };

/* マスの並び。上の行ほど敵側。x は半マス単位の横位置、番号は下から数えた 1〜45。
   A1 と A2 はアーティファクトを置くマス。どのマップも、この形の中のマスを使う。 */
const ROWS = [
  { x: 7, tiles: [43, 45, null, 'A2'] },
  { x: 4, tiles: [35, 38, 40, 42, 44] },
  { x: 3, tiles: [28, 31, 34, 37, 39, 41] },
  { x: 2, tiles: [21, 24, 27, 30, 33, 36] },
  { x: 1, tiles: [14, 17, 20, 23, 26, 29, 32] },
  { x: 2, tiles: [10, 13, 16, 19, 22, 25] },
  { x: 1, tiles: [5, 7, 9, 12, 15, 18] },
  { x: 2, tiles: [2, 4, 6, 8, 11] },
  { x: 1, tiles: ['A1', null, 1, 3] },
];

/* ally = 味方のマス。敵のマスは点対称（46 から引いた番号）なので書かない。
   使わなくなったマップは消さずに old: true を付ける。選ぶ画面には出ず、保存した編成は開ける。
   buff = 強化マス（味方側だけ書く）。block = 英雄を置けない、色つきのマス。 */
const MAPS = [
  { id: 'arena-1', name: 'Arena I', ally: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 16] },
  { id: 'arena-2', name: 'Arena II', ally: [1, 2, 3, 4, 5, 6, 7, 8, 10, 13], block: [9, 11, 12, 15, 18, 28, 31, 34, 35, 37] },
  { id: 'arena-3', name: 'Arena III', ally: [1, 2, 4, 5, 7, 9, 13, 14, 16, 21], buff: [21], block: [10, 12, 15, 17, 22, 24, 29, 31, 34, 36] },
  { id: 'sa-1', name: 'Supreme Arena I', ally: [1, 2, 4, 6, 8, 11, 14, 16, 20], buff: [14], block: [5, 10, 17, 21, 25, 29, 36, 41] },
  { id: 'sa-3', name: 'Supreme Arena III', ally: [1, 2, 4, 11, 14, 16, 18, 25], block: [19, 20, 26, 27] },
  { id: 'sa-7', name: 'Supreme Arena VII', ally: [1, 3, 5, 7, 9, 10, 11, 13, 18, 25], block: [2, 4, 6, 8, 14, 15, 17, 22, 24, 29, 31, 32, 38, 40, 42, 44] },
  { id: 'sa-8', name: 'Supreme Arena VIII', ally: [1, 2, 3, 4, 5, 6, 7, 8, 9, 16, 21, 28], buff: [21], block: [14, 17, 22, 24, 29, 32] },
  { id: 'sa-10', name: 'Supreme Arena X', ally: [1, 2, 3, 5, 7, 9, 12, 15, 18], buff: [2], block: [4, 6, 8, 11, 35, 38, 40, 42] },
  { id: 'sa-11', name: 'Supreme Arena XI', ally: [2, 3, 4, 5, 8, 11, 12, 17], buff: [3, 17], block: [6, 9, 16, 23, 30, 37, 40] },
  { id: 'sa-12', name: 'Supreme Arena XII', ally: [1, 4, 7, 8, 11, 16, 18, 25], buff: [4], block: [3, 6, 9, 37, 40, 43] },
  { id: 'sa-13', name: 'Supreme Arena XIII', ally: [1, 3, 4, 6, 8, 17, 21, 24, 28], buff: [28] },
  { id: 'sa-14', name: 'Supreme Arena XIV', ally: [1, 2, 4, 11, 18, 19, 20, 25], block: [9, 12, 13, 15, 17, 22, 24, 29, 31, 33, 34, 37] },
  { id: 'sa-15', name: 'Supreme Arena XV', ally: [2, 3, 5, 7, 8, 11, 15, 18, 22, 25], buff: [2], block: [1, 6, 12, 34, 40, 45] },
  { id: 'sa-16', name: 'Supreme Arena XVI', ally: [1, 2, 3, 4, 6, 8, 10, 11, 13, 17], buff: [1, 17], block: [5, 7, 9, 37, 39, 41] },
];

/* 殿堂アリーナの週ごとのマップ（第1、第2、第3）。月曜9時（日本時間）に切り替わる。 */
const WEEKS = [
  { from: '2026-12-28', maps: ['sa-14', 'sa-3', 'sa-12'] },
  { from: '2027-01-04', maps: ['sa-7', 'sa-10', 'sa-16'] },
  { from: '2027-01-11', maps: ['sa-8', 'sa-15', 'sa-3'] },
  { from: '2027-01-18', maps: ['sa-12', 'sa-14', 'sa-11'] },
];

/* 勢力の色 */
const FACTIONS = {
  'セレスチアル': '#b57600',
  'カタストロフ': '#7a3fd1',
  'ボイドビジター': '#0b82b3',
  'ブライト': '#d6620a',
  'ヴェルディア': '#1f9150',
  'ババリア': '#cf3b3b',
  'グレイブボーン': '#4b6a8f',
  '幻霊': '#2b2410',
  '追加': '#4d4f5c',
};

const JOBS = { 'サ': 'サポート', 'タ': 'タンク', '魔': '魔導士', '暗': '暗殺者', '戦': '戦士', '射': '射手' };

/* [英語名, 日本語名, 職業] 英語名を保存の目印に使うので、後から変えない。 */
const HEROES = {
  'セレスチアル': [
    ['Rolan', 'ローランド', 'サ'],
    ['Alna', 'アルナ', 'タ'],
    ['Elijah', 'エリア', 'サ'],
    ['Lailah', 'ライラ', 'サ'],
    ['Marene', 'ジョリーン', '魔'],
    ['Athalia', 'アタリア', '暗'],
    ['Talene', 'タレン', '魔'],
    ['Dunlingr', 'ドレアル', 'タ'],
    ['Scarlita', 'スケッギョルド', '戦'],
    ['Dionel', 'サジタリス', '射'],
    ['Baelran', 'バハラム', '戦'],
    ['Aliceth', 'アレクシア', '射'],
    ['Aurora', 'アウロラ', '魔'],
    ['Sylphira', 'シルフィス', '暗'],
  ],
  'カタストロフ': [
    ['Aster', 'ネビュラ', '魔'],
    ['Contess', 'カーディス', 'サ'],
    ['Phraesto', 'プルースト', 'タ'],
    ['Gunnar', 'レトゥム', 'タ'],
    ['Mehira', 'メヒラ', '魔'],
    ['Harak', 'ハラック', '戦'],
    ['Reinier', 'エニエ', 'サ'],
    ['Aneva', 'ウェニエル', '戦'],
    ['Berial', 'ベリル', '暗'],
    ['Cryonaia', 'ティスニア', '魔'],
    ['Kulu', 'クルル', '射'],
    ['Saida', 'シーダ', '暗'],
    ['Lamentis', 'ラメンティス', '射'],
  ],
  'ボイドビジター': [
    ['Frieren', 'フリーレン', '魔'],
    ['Himmel', 'ヒンメル', '戦'],
    ['Taichi & Agumon', '太一＆アグモン', '戦'],
    ['Natsu', 'ナツ', '戦'],
    ['Lucy', 'ルーシィ', '魔'],
    ['Pandora', 'パンドラ', 'サ'],
    ['Laios', 'ライオス', '戦'],
    ['Marcille', 'マルシル', '魔'],
    ['Yamato & Gabumon', 'ヤマト＆ガブモン', '魔'],
    ['Sherlock Holmes', 'ホームズ', 'サ'],
  ],
  'ブライト': [
    ['Cassadee', 'カスティー', '魔'],
    ['Vala', 'ヴィラ', '暗'],
    ['Rowan', 'ロワン', 'サ'],
    ['Atalanta', 'アタランテ', '射'],
    ['Temesia', 'テミシア', 'タ'],
    ['Sonja', 'ソニア', '戦'],
    ['Cyran', 'ディアグレス', '魔'],
    ['Perseus', 'ペルセウス', '戦'],
    ['Gwyneth', 'グウィネス', '射'],
    ['Peggy', 'ペギー', 'サ'],
    ['Orion', 'エイドリアン', '戦'],
    ['Thane', 'セイン', '戦'],
    ['Valen', 'ヴァレン', '戦'],
    ['Mirael', 'ミレイル', '魔'],
    ['Marilee', 'メリス', '射'],
    ['Lucius', 'ルシウス', 'タ'],
    ['Korin', 'コリン', '戦'],
    ['Fay', 'フィー', 'サ'],
    ['Walker', 'ウォルク', '暗'],
    ['Sinbad', 'シンドバッド', '暗'],
    ['Lucca', 'ルカ', 'タ'],
    ['Hugin', 'フーキン', 'サ'],
    ['Zanie', 'ゾーヤ', '射'],
    ['Silven', 'シュー', '射'],
    ['Evie', 'イフリー', 'サ'],
    ['Estrilda', 'セリス', '暗'],
  ],
  'ヴェルディア': [
    ['Lily May', 'メイ', '暗'],
    ['Eironn', 'エルロン', '暗'],
    ['Arden', 'アルドン', '魔'],
    ['Tasi', 'タシー', '魔'],
    ['Hewynn', 'イヴォンヌ', 'サ'],
    ['Granny Dahnie', 'ダウナエ', 'タ'],
    ['Bryon', 'ブライアン', '射'],
    ['Florabelle', 'フラベル', '戦'],
    ['Lorsan', 'クイン', 'サ'],
    ['Indris', 'インドラ', '射'],
    ['Velara', 'エイン', 'サ'],
    ['Pang', 'パン', '戦'],
    ['Ravion', 'サリエ', '暗'],
    ['Solise', 'ソリス', 'サ'],
    ['Pippa', 'ピッパー', '魔'],
    ['Lyca', 'ライカ', '射'],
    ['Damian', 'ダミアン', 'サ'],
    ['Kafra', 'カブラ', '戦'],
    ['Parisa', 'パリーサ', '魔'],
    ['Ulmus', 'アルマス', 'タ'],
    ['Lenya', 'ラミア', '暗'],
    ['Faramor', 'フェルガルド', '暗'],
    ['Thador', 'タドール', 'タ'],
    ['Tilaya', 'ティラヤ', '戦'],
  ],
  'ババリア': [
    ['Brutus', 'ブルータス', '戦'],
    ['Lumont', 'ルル', 'タ'],
    ['Smokey & Meerky', 'アクンとモンモン', 'サ'],
    ['Rhys', 'リース', '射'],
    ['Shakir', 'シャキール', '暗'],
    ['Alsa', 'アルサ', '魔'],
    ['Mikola', 'マンカラ', 'サ'],
    ['Zandrok', 'ザルド', '戦'],
    ['Nazrik', 'ネフィル', '射'],
    ['Galahad', 'ガラハッド', '魔'],
    ['Hepler', 'ホープ', 'タ'],
    ['Voracia', 'ファティマ', '魔'],
    ['Odie', 'アド', '射'],
    ['Seth', 'セトス', '暗'],
    ['Kruger', 'クルーガー', '戦'],
    ['Satrana', 'サテラ', '魔'],
    ['Koko', 'ココ', 'サ'],
    ['Antandra', 'アンダンドラ', 'タ'],
    ['Soren', 'ソーン', '暗'],
    ['Gerda', 'ガルダ', 'タ'],
    ['Kordan', 'ゴーダン', '戦'],
    ['Kazim', 'カジム', '射'],
  ],
  'グレイブボーン': [
    ['Thoran', 'トーラン', 'タ'],
    ['Carolina', 'カレリーナ', '魔'],
    ['Igor', 'イゴール', '戦'],
    ['Cecia', 'セシア', '射'],
    ['Ludovic', 'リュボミル', 'サ'],
    ['Nara', 'ナーラ', '暗'],
    ['Hodgkin', 'ホジキン', '戦'],
    ['Shemira', 'シェミーラ', '魔'],
    ['Daimon', 'ダイモン', 'タ'],
    ['Zorya', 'ザレリヤ', '戦'],
    ['Eryndor', 'エドガー', '魔'],
    ['Senea', 'セレネ', '射'],
    ['Baden', 'バートン', '暗'],
    ['Tephesia', 'テペシュ', 'サ'],
    ['Niru', 'ニル', 'サ'],
    ['Silvina', 'シルヴィナ', '暗'],
    ['Salazer', 'スレーザー', '暗'],
    ['Viperian', 'ヴェパリアン', '魔'],
    ['Bonnie', 'ボニー', '射'],
    ['Valka', 'ヴェリカ', '戦'],
    ['Callan', 'ゴーラン', 'タ'],
    ['Isabella', 'イザベラ', 'サ'],
    ['Shadewing', 'デゼル', '暗'],
    ['Nerion', 'ネルヴァ', '射'],
    ['Karma', 'カーマ', 'タ'],
    ['Grizzle', 'グリーズル', '戦'],
  ],};

/* 2マスに分かれる英雄。1体として数える。 */
const PAIRS = { Elijah: 'Twins', Lailah: 'Twins' };

/* [目印, 名前, 印の向き] front は前の英雄、back は後ろの英雄に印が付く。人数には数えない。 */
const SPIRITS = [
  ['spirit-matter', '物質の楔', 'front'],
  ['spirit-power', '力の楔', 'back'],
  ['spirit-graveborn', 'グレイブボーンの幻霊', 'front'],
  ['spirit-lightbearer', '耀光の幻霊', 'front'],
  ['spirit-mauler', '蛮血の幻霊', 'front'],
  ['spirit-wilder', '緑裔の幻霊', 'back'],
];

const ARTIFACTS = [
  'Tidesurge', 'Healwind', 'Candleflame', 'Coreforge', 'Meteorfall', 'Bladesummon',
  'Bladestorm', 'Hurricane', 'Soulbound', 'Soulshock', 'Synergy', 'Thundermight',
  'Enlightening',
];

/* マップの中で2行に分ける名前 */
const SPLIT = {
  'スケッギョルド': 'スケッ|ギョルド', 'アクンとモンモン': 'アクンと|モンモン', '太一＆アグモン': '太一＆|アグモン',
  'ヤマト＆ガブモン': 'ヤマト＆|ガブモン', 'ラメンティス': 'ラメン|ティス', 'ディアグレス': 'ディア|グレス',
  'エイドリアン': 'エイド|リアン', 'シンドバッド': 'シンド|バッド', 'フェルガルド': 'フェル|ガルド',
  'アンダンドラ': 'アンダ|ンドラ', 'ヴェパリアン': 'ヴェパ|リアン', 'グレイブボーンの幻霊': 'グレイブ|の幻霊',
  '物質の楔': '物質|の楔', '耀光の幻霊': '耀光|の幻霊', '蛮血の幻霊': '蛮血|の幻霊', '緑裔の幻霊': '緑裔|の幻霊',
  'Granny Dahnie': 'Granny|Dahnie', 'Plague Creeper': 'Plague|Creeper', 'Crystal Beetle': 'Crystal|Beetle', 'Wedge of Matter': 'Matter|Wedge', 'Wedge of Power': 'Power|Wedge', Florabelle: 'Flora|belle',
  Tidesurge: 'Tide|surge', Healwind: 'Heal|wind', Candleflame: 'Candle|flame', Coreforge: 'Core|forge',
  Meteorfall: 'Meteor|fall', Bladesummon: 'Blade|summon', Bladestorm: 'Blade|storm', Hurricane: 'Hurri|cane',
  Soulbound: 'Soul|bound', Soulshock: 'Soul|shock', Thundermight: 'Thunder|might', Enlightening: 'Enlight|ening',
};

/* 文字から読み込むときの別の呼び方 */
const ALIASES = { '太一': 'Taichi & Agumon', 'モンモン': 'Smokey & Meerky', 'ヤマト': 'Yamato & Gabumon', '幻霊グレイブ': 'spirit-graveborn' };
