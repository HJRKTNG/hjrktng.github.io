import type { L } from '../i18n'
import type { IconName } from '../components/icons'

/* ═══════════════════════════════════════════════════════════
   サイトの文章（プロジェクトごとの文章は cases.ts）。事実は就活マスターシート（§7・§8・§11・§11補2・§22）
   と入力用プロフィールに合わせる（2026-12-20 確認）。卒業研究は research/RAG の論文の草稿（D1398）に合わせる。
   数字は見出しにせず、課題とその考え方を書く。推測で数字を足さない。個人情報（住所・電話・生年月日）は載せない。
   文は「です・ます」でそろえる。
   ═══════════════════════════════════════════════════════════ */

export interface Spec {
  label: L
  value: L
}

/** 工夫のひとつひとつに添える、動く小さな図（Figure.tsx） */
export type FigName = 'polling' | 'clock' | 'resend' | 'rewind' | 'bias'

export interface Craft {
  title: L
  text: L
  fig?: FigName
}

/** 仕組みの流れ図の1段。icon は Flow.tsx の絵の名前、tech は使った技術や方法の名前 */
export interface FlowStep {
  icon: IconName
  title: L
  text: L
  tech?: string | L
}

export interface CaseStudy {
  id: string
  /** wide: 画面を横いっぱいに並べ、工夫は下に2列 / split: 左に工夫、右に画面 / solo: 画面なし */
  layout: 'wide' | 'split' | 'solo'
  name: string
  nameJa?: string
  /** 見出しの下の4項目：種別、体制、期間、状況 */
  type: L
  team: L
  period: string
  status: L
  headline: L
  /** 何を、なぜ作ったか */
  lead: L
  /** 仕組みの流れ図 */
  flow: { note: L; steps: FlowStep[] }
  /** 課題と、その考え方と、したこと */
  craft: Craft[]
  /** 得られた知見 */
  learned?: L
  specs: Spec[]
  links?: { label: string; url: string }[]
  /** 区画の最後に置く補足（以前の研究など） */
  aside?: { label: L; text: L }
  /** 一覧に出す一行 */
  summary: L
  media: Media
}

/** 作品の見せ方。phones: iPhoneを並べて実際の画面を出す / video: 遊んでいる映像と場面の画像 /
 *  devices: PCとiPhone / hands: 2台の映像と、復元した両手の動く3D / diagram: 模式図 / none: なし */
export type MediaKind = 'phones' | 'video' | 'devices' | 'hands' | 'diagram' | 'none'

export interface Shot {
  src: string
  alt: L
  /** 画面の下に出す名前と、ひとこと */
  title?: L
  note?: L
  /** 画像の向き（一覧と拡大のときの見せ方を変える） */
  shape: 'tall' | 'wide'
}

export interface Clip {
  src: string
  poster: string
  alt: L
  title?: L
  note?: L
}

/** 音つきで最後まで見る映像。id を付けた場所に置くので、「#id」のURLで直接開ける */
export interface Film {
  id: string
  src: string
  poster: string
  title: L
  alt: L
  caption: L
}

export interface Media {
  kind: MediaKind
  /** phones: 並べる画面 / video: 場面の画像 / devices: [PCの画面, スマホの画面] / hands: 元のアプリの画面 */
  shots: Shot[]
  /** phones の先頭に置く、公式サイトの映像 */
  lp?: Clip
  /** phones の横に小さく添える画面（GOUN FESの管理画面） */
  inset?: Shot
  video?: Clip
  caption?: L
  film?: Film
}

/* ═══════════════ 基本情報 ═══════════════ */

export const profile = {
  name: '沓脱 聖',
  nameEn: 'Hijiri Kutsunugi',
  email: 'hijiri.kutsunugi@gmail.com',
  github: 'https://github.com/HJRKTNG',
  photo: '/media/photo.webp',
  photoAlt: { ja: '沓脱 聖の顔写真', en: 'Portrait of Hijiri Kutsunugi' } as L,
  status: { ja: 'インターンシップ参加希望 · 2029年卒', en: 'Open to internships · Class of 2029' } as L,
  tagline: { ja: 'AIとWebで、\n使えるものを作る。', en: 'Building things\npeople actually use.' } as L,
  lead: {
    ja: '課題を見つけるところから、使ってもらって改善するところまで、一貫して開発しています。',
    en: 'I build things from finding the problem through to watching people use them and improving what I learn.',
  } as L,
  intro: {
    ja: '九州大学 工学部 電気情報工学科の4年生です。イベントの参加型ゲームサイト、App Storeで配信中の早押しクイズ、手作業を手順書にする道具などを開発してきました。',
    en: 'I am a senior in Electrical Engineering and Computer Science at Kyushu University. So far: a festival’s interactive game site, a quiz game on the App Store, and a tool that turns hand-work into manuals.',
  } as L,
  facts: [
    {
      label: { ja: '所属', en: 'Now' },
      value: { ja: '九州大学 工学部 電気情報工学科 4年', en: 'B4, EECS, Kyushu University' },
    },
    {
      label: { ja: '進路', en: 'Next' },
      value: {
        ja: '九州大学大学院 システム情報科学府 情報理工学専攻（2027年4月から）',
        en: 'M.S., Information Science and Technology, Kyushu University (from Apr 2027)',
      },
    },
    {
      label: { ja: '志望', en: 'Aiming for' },
      value: { ja: 'PM・PdM、プロダクト企画、ゲーム企画', en: 'PM / PdM, product planning, game design' },
    },
  ] as Spec[],
}

/* プロジェクトごとの文章は cases.ts */
export { cases } from './cases'

/* ═══════════════ 経歴 ═══════════════ */

export const timeline: { date: string; text: L }[] = [
  { date: '2019.04', text: { ja: '開成高等学校に入学。物理部（副部長）', en: 'Kaisei High School; physics club vice-captain' } },
  { date: '2021.01', text: { ja: '文化祭で、UnityのFPSと自作のコントローラーを発表（高校2年）', en: 'Unity FPS and homemade controller at the school festival' } },
  { date: '2023.04', text: { ja: '九州大学 工学部 電気情報工学科に入学', en: 'Entered Kyushu University, EECS' } },
  { date: '2025.06', text: { ja: '1on1支援ツールをベンチャー企業から受託し、2人で開発・納品（11月まで）', en: 'Contract-built a 1-on-1 support tool for a startup, team of two (to Nov)' } },
  { date: '2025.10', text: { ja: 'ミニリンクを開発し、一般公開', en: 'Built and launched Minilink' } },
  { date: '2025.11', text: { ja: 'GOUN FES FUKUOKAのサイトを一人で開発（本番は2026年1月10日）', en: 'Solo-built the GOUN FES FUKUOKA sites (event: 10 Jan 2026)' } },
  { date: '2026.05', text: { ja: '「箱の中身はなんだろな」の開発を開始（9月16日にApp Storeで配信）', en: 'Started HakoGame (on the App Store from 16 Sep)' } },
  { date: '2026.07', text: { ja: '九州大学大学院に合格。UPWARDSでバージニア工科大学へ（7月28日〜8月9日）', en: 'Admitted to grad school; UPWARDS at Virginia Tech (28 Jul – 9 Aug)' } },
  { date: '2026.08', text: { ja: '福岡未踏のSolveコースに、3人チームで採択（WAZA Annotator）', en: 'Selected for MITOU Fukuoka Solve with a team of three' } },
  { date: '2026.11', text: { ja: 'Novagridで長期インターン（リモート、バックエンドの開発）。九州大学のTA。Cliff Aces（クリフエース）の開発を開始', en: 'Long-term intern at Novagrid (remote, backend); TA at Kyushu University; started Cliff Aces' } },
  { date: '2027.04', text: { ja: '九州大学大学院に進学予定', en: 'Starting my M.S. at Kyushu University' } },
]

/* ═══════════════ 自己紹介 ═══════════════ */

export const about = {
  body: [
    {
      ja: '現在は、ITのPM・PdM、プロダクト企画、ゲーム企画を中心に考えています。何を作るかを決めるときは、それを使った人にどんな影響を与えたいかを考え、使った人が「便利だ」「楽しい」と思えるものを作りたいと考えています。',
      en: 'I am aiming for IT product management, product planning and game design. When deciding what to build, I start from the effect I want it to have on the people who use it — I want them to find it useful, or fun.',
    },
    {
      ja: '修士のテーマはまだ決めていません。並列計算・シミュレーションと、研究室の計算資源を使ったLLMの活用に関心があります。',
      en: 'My master’s topic is not set yet. I am interested in parallel computing and simulation, and in putting the lab’s compute to work with LLMs.',
    },
  ] as L[],
  abroad: {
    ja: '2026年7月28日〜8月9日、日米半導体人材育成プログラム「UPWARDS」（Micron財団・東京エレクトロン支援）で米国バージニア工科大学に滞在し、半導体の講義とクリーンルーム実習に参加しました。',
    en: 'From 28 July to 9 August 2026, I joined UPWARDS, a Japan–US semiconductor program backed by the Micron Foundation and Tokyo Electron, at Virginia Tech — lectures and hands-on cleanroom training.',
  } as L,
  rows: [
    { label: { ja: '大学', en: 'University' }, value: { ja: '九州大学 工学部 電気情報工学科 4年', en: 'Kyushu University, EECS, B4' } },
    { label: { ja: '大学院', en: 'Graduate' }, value: { ja: '九州大学大学院 システム情報科学府 情報理工学専攻（2026年7月合格）', en: 'Kyushu University, Information Science and Technology (admitted Jul 2026)' } },
    { label: { ja: '研究室', en: 'Lab' }, value: { ja: '小野謙二研究室', en: 'Ono Lab' } },
    { label: { ja: '出身校', en: 'High school' }, value: { ja: '開成高等学校', en: 'Kaisei High School' } },
    { label: { ja: '拠点', en: 'Based in' }, value: { ja: '福岡', en: 'Fukuoka, Japan' } },
  ] as Spec[],
}

/* ═══════════════ 技術（使った場面つき） ═══════════════ */

export const skills: { group: L; items: { name: string; where: L }[] }[] = [
  {
    group: { ja: '画面', en: 'Front end' },
    items: [
      { name: 'React / TypeScript', where: { ja: 'GOUN FES · 1on1 · このサイト', en: 'GOUN FES · 1on1 · this site' } },
      { name: 'Flutter / Dart', where: { ja: '箱の中身はなんだろな', en: 'HakoGame' } },
      { name: 'SwiftUI', where: { ja: 'WAZAの撮影アプリ · Mac版ミニリンク（AppKit）', en: 'WAZA capture app · Minilink for Mac (AppKit)' } },
      { name: 'three.js', where: { ja: 'このサイト · WAZAの手の3D表示', en: 'this site · WAZA 3D hands' } },
    ],
  },
  {
    group: { ja: 'サーバー', en: 'Back end' },
    items: [
      { name: 'Node.js / Express', where: { ja: 'GOUN FES · 1on1', en: 'GOUN FES · 1on1' } },
      { name: 'PostgreSQL', where: { ja: 'GOUN FES · 1on1', en: 'GOUN FES · 1on1' } },
      { name: 'Firebase / Firestore', where: { ja: '箱の中身はなんだろな', en: 'HakoGame' } },
      { name: 'Cloudflare Workers · Durable Objects · R2', where: { ja: 'ミニリンク', en: 'Minilink' } },
    ],
  },
  {
    group: { ja: 'ゲーム · 通信', en: 'Games · Netcode' },
    items: [
      { name: 'Unity / C#', where: { ja: 'Cliff Aces · 高校のFPS', en: 'Cliff Aces · high-school FPS' } },
      { name: 'UDP（LiteNetLib）', where: { ja: 'Cliff Aces', en: 'Cliff Aces' } },
      { name: 'WebSocket', where: { ja: 'ミニリンク', en: 'Minilink' } },
    ],
  },
  {
    group: { ja: '研究 · AI', en: 'Research · AI' },
    items: [
      { name: 'Python / MPET', where: { ja: '卒業研究', en: 'Thesis research' } },
      { name: 'OpenCV（校正 · 三角測量）', where: { ja: 'WAZA · Posture Twin Coach', en: 'WAZA · Posture Twin Coach' } },
      { name: 'LLM API', where: { ja: 'WAZAの手順書 · 1on1', en: 'WAZA manuals · 1on1' } },
      { name: 'RAG / GraphRAG', where: { ja: '以前の研究', en: 'Earlier research' } },
    ],
  },
  {
    group: { ja: '運用', en: 'Ops' },
    items: [
      { name: 'GitHub Actions', where: { ja: '箱の中身はなんだろな · GOUN FES', en: 'HakoGame CI · GOUN FES' } },
      { name: 'VPS / PM2', where: { ja: 'GOUN FESの本番', en: 'GOUN FES production' } },
      { name: 'Docker', where: { ja: 'TradeSignal JP', en: 'TradeSignal JP' } },
    ],
  },
]

/* ═══════════════ そのほかに作ったもの ═══════════════ */

export const otherWorks: { name: string; period: string; text: L }[] = [
  {
    name: '1on1支援ツール',
    period: '2025.06 – 2025.11',
    text: {
      ja: 'ベンチャー企業の社長から受託し、2人で開発・納品した1on1支援のWebサービスです。フロントエンドと前処理を担当しました。',
      en: 'A 1-on-1 meeting tool contract-built for a startup by a team of two. I owned the front end and preprocessing.',
    },
  },
  {
    name: 'TradeSignal JP',
    period: '2026.04 – 2026.06',
    text: {
      ja: '株・暗号資産のシグナル、バックテスト、ペーパートレードをまとめた個人用のWebアプリです（投資助言ではありません）。実際の売買が行われない仕組みを組み込みました。',
      en: 'A personal web app for signals, backtests and paper trading (not investment advice), with safeguards against real orders.',
    },
  },
  {
    name: 'Posture Twin Coach',
    period: '2026.06',
    text: {
      ja: 'iPhone 2台の映像から、マーカーなしで3Dの姿勢を推定する試作です。福岡未踏のProコースでは採択されませんでしたが、技術はWAZA Annotatorに引き継ぎました。',
      en: 'A prototype for markerless 3D pose from two iPhones. Not selected for MITOU Fukuoka Pro; its tech became the base of WAZA Annotator.',
    },
  },
  {
    name: '6-Ball Puzzle',
    period: '2026.03 –',
    text: {
      ja: 'iPhone向けのパズルの試作です。Godotで開発を始め、Unity 6へ移行しました。現在は休止しています。',
      en: 'An iPhone puzzle prototype, moved from Godot to Unity 6. On hold.',
    },
  },
  {
    name: '宅建の学習アプリ',
    period: '2025.08 – 2026.01',
    text: {
      ja: '宅建の過去問（2000〜2024年）を一問一答で解き、Gemini APIで解説を作る自分用のアプリです。',
      en: 'A personal study app for the real-estate licensing exam, with AI explanations.',
    },
  },
  {
    name: '動画づくりの自動化',
    period: '2026.02 – 2026.03',
    text: {
      ja: '素材集めから編集・投稿までを、ほぼ自動化した動画制作の仕組みです。',
      en: 'A pipeline that automates most of video production, from sourcing to publishing.',
    },
  },
]

/* ═══════════════ 画面の文言 ═══════════════ */

export const ui = {
  nav: {
    work: { ja: 'プロジェクト', en: 'Work' } as L,
    about: { ja: '自己紹介', en: 'About' } as L,
    contact: { ja: 'お問い合わせ', en: 'Contact' } as L,
    menu: { ja: 'メニュー', en: 'Menu' } as L,
  },
  index: {
    title: { ja: 'プロジェクト', en: 'Selected work' } as L,
    note: { ja: '各プロジェクトの課題、設計の考え方、仕組みを紹介します。', en: 'The problem, the thinking and the mechanism behind each project.' } as L,
  },
  case: {
    type: { ja: '種別', en: 'Type' } as L,
    team: { ja: '体制', en: 'Team' } as L,
    period: { ja: '期間', en: 'Period' } as L,
    status: { ja: '状況', en: 'Status' } as L,
    flow: { ja: '仕組み', en: 'How it works' } as L,
    craft: { ja: '課題と工夫', en: 'Problems and decisions' } as L,
    learned: { ja: '得られた知見', en: 'What I took away' } as L,
    specs: { ja: 'プロジェクトの詳細', en: 'Project details' } as L,
    drag: { ja: 'ドラッグで回転できます', en: 'Drag to rotate' } as L,
    pause: { ja: '映像を停止する', en: 'Pause video' } as L,
    play: { ja: '映像を再生する', en: 'Play video' } as L,
    film: { ja: '映像だけを開く', en: 'Open the video on its own' } as L,
    admin: { ja: '運営の管理画面', en: 'Admin screen' } as L,
    app: { ja: '実際のMacアプリの画面', en: 'The Mac app’s actual view' } as L,
    open: { ja: '拡大して表示', en: 'Enlarge' } as L,
    close: { ja: '閉じる', en: 'Close' } as L,
    shots: { ja: 'プレイ中の場面', en: 'Scenes' } as L,
  },
  motion: {
    camA: { ja: 'スマホA', en: 'Phone A' } as L,
    camB: { ja: 'スマホB', en: 'Phone B' } as L,
    made: { ja: '復元した3D', en: 'Rebuilt in 3D' } as L,
    views: { ja: '表示する向き', en: 'View from' } as L,
    auto: { ja: '自動回転', en: 'Orbit' } as L,
    A: { ja: 'スマホA', en: 'Phone A' } as L,
    B: { ja: 'スマホB', en: 'Phone B' } as L,
    top: { ja: '真上', en: 'Above' } as L,
  },
  diagram: {
    alt: { ja: '充電の途中で電流を段階的に下げる模式図。見積もりに誤差があると、電流を下げる時刻が遅れる', en: 'Schematic: the current is stepped down during charging; if the estimate is off, the step comes late' } as L,
    current: { ja: '電流', en: 'Current' } as L,
    time: { ja: '充電の時間', en: 'Charging time' } as L,
    right: { ja: '適切な時刻', en: 'When it should step' } as L,
    late: { ja: '見積もりの誤差による遅れ', en: 'Late: the estimate was off' } as L,
    risk: { ja: 'この間に析出するおそれがあります', en: 'Plating may occur until it steps' } as L,
    ok: { ja: '析出の判定なし', en: 'Not judged to plate' } as L,
    okNote: { ja: 'シミュレーションの10条件での結果です', en: 'In the ten settings I simulated' } as L,
    signal: { ja: '電流を下げる合図', en: 'Signal for each step' } as L,
    est: { ja: '見積もり', en: 'Estimate' } as L,
    volt: { ja: '電圧', en: 'Voltage' } as L,
    both: { ja: '両方', en: 'Both' } as L,
  },
  fig: {
    before: { ja: '変更前：同時に問い合わせる', en: 'Before: all at once' } as L,
    after: { ja: '変更後：間隔をずらす', en: 'After: staggered' } as L,
    server: { ja: 'サーバー', en: 'Server' } as L,
    phones: { ja: '端末', en: 'Phones' } as L,
    load: { ja: '負荷', en: 'Load' } as L,
    left: { ja: '残り', en: 'Left' } as L,
    sec: { ja: '秒', en: 's' } as L,
    polling: { ja: '模式図：全員の端末の問い合わせが同じ瞬間に重なる場合と、間隔をずらした場合。残り秒数は、どちらも全員で同じ', en: 'Schematic: polls landing together versus staggered; the countdown is the same for everyone' } as L,
    clock: { ja: '模式図：端末の時計はそれぞれずれているが、順位はサーバーに届いた順で決まる', en: 'Schematic: phone clocks disagree, but the order is the order of arrival at the server' } as L,
    arrive: { ja: '届いた順', en: 'Order of arrival' } as L,
    place: { ja: '着', en: '' } as L,
    resend: { ja: '模式図：リアルタイムの接続で応答がないとき、HTTPで再送して届く', en: 'Schematic: no reply on the live connection, so it is resent over HTTP and arrives' } as L,
    live: { ja: '通常の接続（WebSocket）', en: 'Live link (WebSocket)' } as L,
    http: { ja: 'HTTPで再送', en: 'Resend over HTTP' } as L,
    rewind: { ja: '模式図：撃った人に見えていた相手の位置と、サーバー上の現在の位置。サーバーは相手を見えていた位置まで戻して、当たりを判定する', en: 'Schematic: where the shooter saw the target and where it is now on the server; the server rewinds it to the seen position to judge the hit' } as L,
    you: { ja: '撃った人', en: 'Shooter' } as L,
    seen: { ja: '見えていた位置', en: 'Where it was seen' } as L,
    now: { ja: '現在の位置', en: 'Where it is now' } as L,
    back: { ja: '判定のときだけ戻す', en: 'Rewound to judge' } as L,
    bias: { ja: '10条件のうち、析出の判定なしで充電できた条件の数です。', en: 'How many of the ten settings charged without being judged to plate.' } as L,
    biasAxis: { ja: '見積もりの誤差（ポイント）', en: 'Error in the estimate (points)' } as L,
    biasEst: { ja: '見積もりだけで下げる', en: 'Estimate only' } as L,
    biasVolt: { ja: '電圧で下げる', en: 'Voltage' } as L,
    biasBoth: { ja: '両方を使う', en: 'Both' } as L,
    biasSrc: { ja: 'シミュレーションの結果です。電圧だけの方式は見積もりを使わないため、誤差によって変わりません。', en: 'Simulation results. The voltage method does not use the estimate, so it does not change with the error.' } as L,
  },
  about: {
    title: { ja: '自己紹介', en: 'About' } as L,
    timeline: { ja: '経歴', en: 'Timeline' } as L,
    skills: { ja: '使用技術', en: 'Skills, and where I used them' } as L,
    others: { ja: 'その他の制作物', en: 'Other work' } as L,
    abroad: { ja: '海外', en: 'Abroad' } as L,
  },
  contact: {
    title: { ja: 'インターンシップやお仕事の\nご相談をお待ちしております。', en: 'I would be glad to hear from you\nabout internships or work.' } as L,
    note: { ja: '下記のメールアドレスまでご連絡ください。どうぞよろしくお願いいたします。', en: 'Please reach me at the address below. Thank you for reading.' } as L,
    mail: { ja: 'メール', en: 'Email' } as L,
  },
  footer: {
    note: { ja: '本サイトも自作しています（React · three.js）', en: 'Hand-built with React and three.js' } as L,
  },
}
