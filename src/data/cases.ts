/* ═══════════════════════════════════════════════════════════
   プロジェクトごとの文章。どれも同じ並び：
   見出しと要約 → 画面 → 仕組みの流れ図 → 課題と工夫 → 得られた知見。
   事実は就活マスターシート、各リポジトリの実装、卒業論文の草稿（D1398）に合わせる（2026-12-20 確認）。
   推測で数字を足さない。文は「です・ます」でそろえる。
   ═══════════════════════════════════════════════════════════ */
import type { CaseStudy } from './site'

export const cases: CaseStudy[] = [
  /* ── GOUN FES ── */
  {
    id: 'goun-fes',
    layout: 'wide',
    name: 'GOUN FES',
    nameJa: 'GOUN FES FUKUOKA',
    type: { ja: 'Webサイト', en: 'Web' },
    team: { ja: '個人で開発・運用', en: 'Solo, build to ops' },
    period: '2025.11 – 2026.01',
    status: { ja: '開催終了', en: 'Event completed' },
    headline: {
      ja: '待つか、先に答えるか。\nその駆け引きを、会場の全員で。',
      en: 'Wait, or answer first?\nA gamble for the whole hall.',
    },
    lead: {
      ja: '2026年1月に福岡で開催された、若者向けのイベントです。大学の先輩の誘いで10人の企画チームに加わり、限られた会場で千人が参加できるか、途中で負けてもまだ勝てると思えるかを話し合いながら、ゲームの案を絞りました。開発は自ら申し出て、公式サイトの実装と、参加型ゲームサイトの設計から当日の運用までを一人で担当しました。',
      en: 'A youth festival held in Fukuoka in January 2026. A senior invited me onto the ten-person planning team. We narrowed down the games by asking whether a thousand people could play in a limited hall, and whether someone who had lost would still feel they had a chance. I offered to build the sites: I implemented the official one, and designed, built and operated the audience game site on my own.',
    },
    flow: {
      note: { ja: '参加者の回答が届き、勝者が決まるまでの流れです。', en: 'From a tap in the audience to a winner on stage.' },
      steps: [
        {
          icon: 'qr',
          title: { ja: '参加', en: 'Join' },
          text: { ja: 'リストバンドのQRコードから、ゲームの画面を開く', en: 'Scan the wristband’s QR code to open the game' },
        },
        {
          icon: 'phone',
          title: { ja: '回答', en: 'Answer' },
          text: { ja: '選んで送信すると、その場ですぐに届く', en: 'Pick and send; it goes out immediately' },
          tech: 'React',
        },
        {
          icon: 'clock',
          title: { ja: '受付', en: 'Receive' },
          text: { ja: '受付時間内かどうかを、サーバーの時計で確認する', en: 'The server’s clock decides if the round is open' },
          tech: 'Express',
        },
        {
          icon: 'db',
          title: { ja: '記録', en: 'Record' },
          text: { ja: '届いた時刻とともに、リストバンド1つにつき1回だけ保存する', en: 'Saved with its arrival time, once per wristband' },
          tech: 'PostgreSQL',
        },
        {
          icon: 'panel',
          title: { ja: '抽出', en: 'Select' },
          text: { ja: '運営が管理画面で正解者を確認し、勝者を決める', en: 'Staff check the right answers and pick winners' },
          tech: 'React',
        },
      ],
    },
    craft: [
      {
        title: { ja: '企画の意図を残すための専用サイト', en: 'A dedicated site, to keep the original idea' },
        text: {
          ja: '企画は、千人規模の回答時刻を記録する方法で行き詰まっていました。Googleフォームは回答時刻の扱いが難しく、公式LINEには導入費用の課題がありました。手作業で進める案も出て、仲間は当初の企画を諦めかけていました。考えた遊び方をできるだけ実現したいと思い、専用サイトの開発を申し出ました。',
          en: 'The plan stalled on how to record when a thousand people answered. Google Forms handled answer times poorly, and the official LINE account cost too much to set up. Ideas for running it by hand came up, and my teammates were close to giving up. I wanted to save as much of their game as I could, so I offered to build a dedicated site.',
        },
      },
      {
        title: { ja: '駆け引きを支える公平な記録', en: 'Fair records behind the gamble' },
        text: {
          ja: '箱の中身を当てるゲームでは、正解者が9人を超えると先着順で勝者が決まります。ヒントを待って確信を得るか、早く答えて先着を狙うか。この判断を楽しんでもらうために、回答時刻は端末ではなくサーバーで記録し、回答はリストバンド1つにつき1回に限定しました。',
          en: 'In the what’s-in-the-box game, if more than nine people are right, the earliest answers win. Wait for another hint to be sure, or answer early to be first? To make that choice worth enjoying, answer times are recorded by the server, never the phone, and each wristband can answer only once.',
        },
      },
      {
        title: { ja: '負荷の原因の特定', en: 'Finding the real load' },
        text: {
          ja: '用意されたサーバーはメモリ4GBのVPS 1台で、負荷試験では想定のピークに耐えられませんでした。予算と時間の制約があり、増強はできません。原因は投票そのものではなく、受付状況の問い合わせが全員の端末から同じ瞬間に集中することだと考えました。',
          en: 'We had a single 4 GB VPS, and load tests showed it could not survive the expected peak. Budget and time ruled out a bigger one. I reasoned that the votes were not the heavy part: it was every phone asking “is it open yet?” at the same instant.',
        },
      },
      {
        title: { ja: '通信の分散と表示の同期', en: 'Stagger the traffic, synchronise the screens' },
        text: {
          ja: '全員に同じ残り時間を見せるために、通信まで同時に行う必要はありません。受付状況の問い合わせを、投票画面では4〜5秒、ほかの画面では5〜7秒の間でランダムにずらしました。残り秒数はサーバーと端末の時計の差から計算し、全員の画面でそろえています。再試験では、対策前より大きな負荷でも安定しました。',
          en: 'Showing everyone the same countdown does not require everyone to talk to the server at once. The “is it open?” check runs at random intervals: 4–5 seconds on the voting screen, 5–7 elsewhere. The countdown is computed from the offset between the server clock and each phone, so every screen agrees. Retested, it stayed stable under a heavier load than before.',
        },
        fig: 'polling',
      },
      {
        title: { ja: '当日の進行に合わせた運用', en: 'Operating to the pace of the stage' },
        text: {
          ja: '受付の開始・延長・締め切りを、管理画面からその場で操作できるようにしました。当日は開始直後にQRコードの読み込みが集中し、画面が開きにくくなりましたが、約30秒で回復し、最後まで運営しました。',
          en: 'The admin screen can open, extend or close a round on the spot. On the day, QR scans piled up right at the start and pages were slow to open; it recovered in about 30 seconds and ran through to the end.',
        },
      },
    ],
    learned: {
      ja: '参加者にどのような選択を楽しんでもらうかを考えると、設計で守るべき条件が明確になると学びました。',
      en: 'Once you decide which choice people should enjoy making, what the design must protect becomes clear.',
    },
    specs: [
      { label: { ja: '来場', en: 'Visitors' }, value: { ja: '約900人（公式の開催レポートでは902名）', en: 'About 900 (902 in the official report)' } },
      { label: { ja: '担当', en: 'Role' }, value: { ja: '公式サイトの実装、ゲームサイトの設計・開発、当日の運用', en: 'Official site build; game site design and development; event-day ops' } },
      { label: { ja: '技術', en: 'Stack' }, value: { ja: 'React · TypeScript · Express · PostgreSQL · PM2', en: 'React · TypeScript · Express · PostgreSQL · PM2' } },
    ],
    links: [{ label: 'GitHub', url: 'https://github.com/HJRKTNG/GOUNFESGAME' }],
    summary: {
      ja: '若者向けイベントの公式サイトと参加型ゲーム。設計から当日の運用までを一人で担当。',
      en: 'A youth festival’s official site and live audience games — built and run on my own.',
    },
    media: {
      kind: 'phones',
      lp: {
        src: '/media/goun-lp.mp4',
        poster: '/media/goun-lp.webp',
        title: { ja: '公式サイト（LP）', en: 'Official site' },
        note: { ja: '幕が落ちる演出から始まる、1ページの案内です。', en: 'A curtain drops, then one long page tells the story' },
        alt: { ja: 'GOUN FESの公式サイトをスマートフォンで開き、上から下へスクロールしている映像', en: 'The GOUN FES official site on a phone, scrolling from top to bottom' },
      },
      shots: [
        {
          src: '/media/goun-box.webp',
          title: { ja: '箱の中身チャレンジ', en: 'Box Challenge' },
          note: { ja: '配られたヒントを周りの人と持ち寄り、箱の中身を当てます。', en: 'Pool your hints with people nearby and guess what is inside' },
          alt: { ja: '箱の中身チャレンジ（3つのヒントから箱の中身を当てる）', en: 'Box challenge: guess what is in the box from three hints' },
          shape: 'tall',
        },
        {
          src: '/media/goun-janken.webp',
          title: { ja: 'リベンジダービー', en: 'Revenge Derby' },
          note: { ja: 'トーナメントごとに優勝者を予想し、1人ずつ投票します。', en: 'Vote for one winner in each tournament' },
          alt: { ja: 'リベンジダービー（A〜Cの各トーナメントの優勝者を1人ずつ選んで投票する）', en: 'Revenge Derby: vote for one winner in each of tournaments A–C' },
          shape: 'tall',
        },
        {
          src: '/media/goun-cracker.webp',
          title: { ja: '運命のクラッカー', en: 'Cracker of Fate' },
          note: { ja: '優勝者を予想して、1人を選びます。', en: 'Predict the winner and pick one' },
          alt: { ja: '運命のクラッカー（優勝者を予想して選ぶ）', en: 'Cracker of Fate: predict the winner' },
          shape: 'tall',
        },
      ],
      inset: { src: '/media/goun-admin.webp', alt: { ja: '運営の管理画面（受付の開始と締め切りを操作する）', en: 'Admin screen for opening and closing each round' }, shape: 'wide' },
      caption: { ja: 'こちらは実際のサイトの画面です。公式サイトは当時のコードを動かして録画し、ゲームの画面は公開中のコードに試験用のデータを入れて撮影しています。', en: 'These are the real sites. The official site was recorded by running the original code, and the game screens were captured from the public code with test data.' },
    },
  },

  /* ── 箱ゲーム ── */
  {
    id: 'hakogame',
    layout: 'wide',
    name: 'HakoGame',
    nameJa: '箱の中身はなんだろな',
    type: { ja: 'iPhoneアプリ', en: 'iPhone app' },
    team: { ja: '個人開発', en: 'Solo' },
    period: '2026.05 –',
    status: { ja: 'App Storeで配信中', en: 'On the App Store' },
    headline: {
      ja: '遊んだ人の声と記録をもとに、\n問題とルールを改善し続ける。',
      en: 'Improving questions and rules\nfrom how people actually play.',
    },
    lead: {
      ja: 'ヒントから答えを連想し、ひらがなで入力する速さを競う、オンラインの早押しクイズです。2026年9月に日本のApp Storeで無料配信を始めました。どうすれば楽しんでもらえるかを、問題の言葉づかいから、画面、広告の出し方まで見直し続けています。',
      en: 'An online buzzer quiz: guess the answer from hints and type it in hiragana faster than anyone else. Free on the Japanese App Store since September 2026. I keep revisiting what makes it fun, from the wording of a hint to the screens and where ads appear.',
    },
    flow: {
      note: { ja: '離れた場所にいる参加者どうしで、早押しの順位を決めるまでの流れです。', en: 'How players in different places get one fair order.' },
      steps: [
        {
          icon: 'sync',
          title: { ja: '出題', en: 'Ask' },
          text: { ja: '全員の画面に、同じヒントを1つずつ表示する', en: 'The same hints appear one by one on every phone' },
          tech: 'Flutter',
        },
        {
          icon: 'buzz',
          title: { ja: '早押し', en: 'Buzz' },
          text: { ja: '答えが分かった人がボタンを押し、ひらがなで入力する', en: 'Press when you know it, then type in hiragana' },
        },
        {
          icon: 'clock',
          title: { ja: '受付', en: 'Receive' },
          text: { ja: '押した操作が届いた時刻を、サーバーの時計で記録する', en: 'The press is stamped with the server’s time' },
          tech: 'Cloud Firestore',
        },
        {
          icon: 'rank',
          title: { ja: '採点', en: 'Score' },
          text: { ja: '正解者を受付の早い順に並べ、得点を計算する', en: 'Correct players are ordered by that time and scored' },
        },
        {
          icon: 'phone',
          title: { ja: '結果', en: 'Result' },
          text: { ja: '全員の画面に、同じ順位と得点を反映する', en: 'Everyone sees the same order and points' },
        },
      ],
    },
    craft: [
      {
        title: { ja: '出題候補の全件見直し', en: 'Rereading every question' },
        text: {
          ja: '自分で遊んだときに知らない名称が多いと感じ、出題候補をすべて読み直しました。富士山、ピカチュウ、東京タワーのように誰もが知っているものをやさしい問題の基準とし、専門的な名称や、用途をそのまま問うだけの問題は除外しました。',
          en: 'Playing it myself, I kept hitting names I did not know. So I reread every candidate question, set things anyone knows — Mt. Fuji, Pikachu, Tokyo Tower — as the bar for easy ones, and dropped specialist names and flat what-is-it-for questions.',
        },
      },
      {
        title: { ja: '読みやすさと入力のしやすさ', en: 'Easy to read, easy to type' },
        text: {
          ja: 'ヒントは短い句にまとめ、iPhoneの画面で1行に収まることを実際の幅で確認しました。漢字やカタカナの入力も正解とし、「たいむましーん」と「たいむましん」のような長音の違いも受け付けます。',
          en: 'Hints are short phrases, measured against the real screen width so each fits on one line. Answers typed in kanji or katakana count, and so do ones that differ only in a long vowel.',
        },
      },
      {
        title: { ja: 'サーバーの時刻による早押し判定', en: 'Ranking by the server’s clock' },
        text: {
          ja: '端末の時計には、それぞれずれがあります。端末の時刻で順位を決めると、そのずれが結果に影響します。そこで、サーバーが受け付けた時刻で順位を決めることにしました。ホストが退出した場合は残った参加者が役割を引き継ぎ、通信が切れても途中から復帰できます。',
          en: 'Phone clocks drift, and ranking by the time each phone reports would let that drift decide the result. So the order follows the time the server received each buzz. If the host leaves, another player takes over, and a dropped player can rejoin mid-game.',
        },
        fig: 'clock',
      },
      {
        title: { ja: '利用者の声と記録にもとづく改善', en: 'Improving from voices and logs' },
        text: {
          ja: '「電車のように、みんなが知っているものを増やしてほしい」という声を受け、身近な題材の問題を追加しました。よく遊ぶ人の記録を集計すると、同じ問題が繰り返し出ていたため、最近出した問題を避けるようにしました。',
          en: 'A player asked for more things everyone knows, like trains, so I added everyday topics. Logs from the most active players showed the same questions coming back, so the game now avoids recent ones.',
        },
      },
      {
        title: { ja: '続けて遊びたくなる要素の追加', en: 'Reasons to come back' },
        text: {
          ja: '10級から名人までの級位、連勝、自己ベストを取り入れ、上達の達成感と、自分のステータスを持てるようにしました。広告は回答の入力中には表示せず、全面広告は遊び始めには表示しません。',
          en: 'I added ranks from 10-kyu up to Meijin, win streaks and personal bests, for the feeling of climbing and a status of your own. Ads never appear while you are typing an answer, and full-screen ads never at the start of play.',
        },
      },
    ],
    learned: {
      ja: 'どのようなゲームが面白いのか、どうすれば人に楽しんでもらえるのかを、深く考えるようになりました。',
      en: 'It made me think hard about what people find fun, and how to give them a good time.',
    },
    specs: [
      { label: { ja: '人数', en: 'Players' }, value: { ja: '2〜50人（既定は4人）', en: '2–50 (4 by default)' } },
      { label: { ja: '問題', en: 'Questions' }, value: { ja: '2,050問を読み直し、1,603問に絞り込み', en: 'Cut to 1,603 after rereading 2,050' } },
      { label: { ja: 'テスト', en: 'Tests' }, value: { ja: '権限のない読み書きを拒む規則を、変更のたびにCIで検査', en: 'Security rules checked on every change in CI' } },
      { label: { ja: '技術', en: 'Stack' }, value: { ja: 'Flutter · Firebase · GitHub Actions', en: 'Flutter · Firebase · GitHub Actions' } },
    ],
    links: [{ label: 'App Store', url: 'https://apps.apple.com/jp/app/id6773178190' }],
    summary: {
      ja: 'ヒントから答えを当てる、オンラインの早押しクイズ。App Storeで配信中。',
      en: 'A real-time buzzer quiz you play from hints, live on the App Store.',
    },
    media: {
      kind: 'phones',
      shots: [
        { src: '/media/hako-05-genre.webp', title: { ja: 'ジャンルの選択', en: 'Pick a genre' }, note: { ja: '遊びたい分野を選びます。', en: 'Choose what to play' }, alt: { ja: 'ジャンルを選ぶ画面', en: 'Genre selection' }, shape: 'tall' },
        { src: '/media/hako-01-game.webp', title: { ja: '出題', en: 'Question' }, note: { ja: 'ヒントが1つずつ表示されます。', en: 'Hints appear one by one' }, alt: { ja: '出題中の画面（ヒントが1つずつ表示される）', en: 'Question screen, hints appear one by one' }, shape: 'tall' },
        { src: '/media/hako-02-result.webp', title: { ja: '1問ごとの結果', en: 'Round result' }, note: { ja: '正解と順位を確認できます。', en: 'The answer and the order' }, alt: { ja: '1問ごとの結果', en: 'Result of each question' }, shape: 'tall' },
        { src: '/media/hako-04-final.webp', title: { ja: '最終結果と級位', en: 'Final result and rank' }, note: { ja: '合計点と級位が決まります。', en: 'Total points and your rank' }, alt: { ja: '最終結果と級位', en: 'Final results and rank' }, shape: 'tall' },
      ],
      caption: { ja: 'こちらは実際のアプリの画面です。左から、遊ぶ順に掲載しています。', en: 'These are real screens from the app, shown left to right in the order you play.' },
    },
  },

  /* ── WAZA Annotator ── */
  {
    id: 'waza',
    layout: 'wide',
    name: 'WAZA Annotator',
    type: { ja: '福岡未踏の採択事業', en: 'MITOU Fukuoka project' },
    team: { ja: '3人チームのリーダー', en: 'Lead of a team of three' },
    period: '2026.08 –',
    status: { ja: '開発中', en: 'In progress' },
    headline: {
      ja: '熟練の手の動きを、\n好きな向きから見て学ぶ。',
      en: 'Learn from a skilled pair of hands,\nat any angle you like.',
    },
    lead: {
      ja: '熟練者の手順は体で覚えられていて、言葉になっていません。動画に撮っても長く、どこを見ればよいかが分かりません。福岡未踏のSolveコースで、株式会社BluePortの課題「熟練者の“ワザ”を伝わるマニュアルへ」に提案し、九州大学の3人チームで採択されました。お手本を2台のスマートフォンで撮影すると、両手の動きを3Dで復元し、工程ごとの解説動画とPDFの手順書を作成します。',
      en: 'Experts carry their steps in their bodies, not in words, and even on video it is hard to know where to look. In the Solve course of MITOU Fukuoka, our three-person Kyushu University team was selected for BluePort’s challenge: turning experts’ skills into manuals people can follow. Film a demonstration with two phones, and the tool rebuilds both hands in 3D and makes step-by-step videos and a PDF manual.',
    },
    flow: {
      note: { ja: 'お手本の撮影から、手順書ができるまでの流れです。', en: 'From filming a demonstration to a finished manual.' },
      steps: [
        {
          icon: 'phones',
          title: { ja: '撮影', en: 'Film' },
          text: { ja: '2台のiPhoneで時刻を合わせ、別々の向きから撮る', en: 'Two iPhones, in sync, from two directions' },
          tech: 'SwiftUI',
        },
        {
          icon: 'board',
          title: { ja: '校正', en: 'Calibrate' },
          text: { ja: '模様の付いた板を写し、2台の位置関係を計算する', en: 'A patterned board gives the two cameras’ positions' },
          tech: 'OpenCV',
        },
        {
          icon: 'hand',
          title: { ja: '推定', en: 'Estimate' },
          text: { ja: 'それぞれの映像から、両手の関節の位置を推定する', en: 'Find the joints of both hands in each video' },
          tech: 'WiLoR · AnyHand',
        },
        {
          icon: 'tri',
          title: { ja: '3D復元', en: 'Rebuild' },
          text: { ja: '2方向の位置を組み合わせ、片手21点の3D座標を求める', en: 'Combine both views into 21 joints per hand in 3D' },
          tech: { ja: '三角測量', en: 'Triangulation' },
        },
        {
          icon: 'book',
          title: { ja: '手順書', en: 'Manual' },
          text: { ja: 'AIの下書きを人が直し、解説動画とPDFにする', en: 'AI drafts, a person corrects, video and PDF come out' },
          tech: 'SwiftUI · Python',
        },
      ],
    },
    craft: [
      {
        title: { ja: '対象の絞り込みと汎用化', en: 'Narrower subject, wider use' },
        text: {
          ja: '当初は職人の作業を全身で撮影する計画でしたが、技術的に難しく、まず手元の技に対象を絞りました。一つの作業に特化する案も、課題の解決につながらないと判断して見送りました。2方向から撮影すれば、どのような作業でもマニュアルにできる道具を目指し、折り紙、あやとり、ドリップコーヒーなどで試しています。',
          en: 'We first planned to film craftspeople’s whole bodies. That was technically hard, so we narrowed to what the hands do. We also dropped the idea of specialising in one job, because it would not solve the problem: the aim is a tool where any task filmed from two angles becomes a manual. We are trying it with origami, cat’s cradle and drip coffee.',
        },
      },
      {
        title: { ja: '数値と目視によるモデルの選定', en: 'Choosing models by number and by eye' },
        text: {
          ja: '手の形を推定する複数のモデルを、同じ映像で比較しました。画像とのずれや欠落を数値で評価したうえで、実写に重ねて目視でも確認しています。数値で上回ったモデルを、目視の結果から採用しなかったこともあります。',
          en: 'I compared many hand-estimation models on the same footage, measuring misalignment and dropouts, and then laid each result over the real video and judged it by eye. One model that won on numbers lost that comparison, and I did not adopt it.',
        },
      },
      {
        title: { ja: '揺れの抑制と動きの再現の調整', en: 'Less jitter, without losing motion' },
        text: {
          ja: '復元した手には細かな揺れが残りました。骨の長さを固定する方法は、画像とのずれが増えたため採用しませんでした。動きの速さに応じて平滑化する方法は、揺れを減らす代わりに速い動きを少し弱めます。その影響を測定したうえで、この方法を採用しました。',
          en: 'The raw hands jittered. Fixing the bone lengths increased the misalignment with the images, so I rejected it. Smoothing by speed cut the jitter but also softened fast motion a little; I measured that trade-off and took it.',
        },
      },
      {
        title: { ja: 'お手本との差の可視化', en: 'Showing the gap from the demonstration' },
        text: {
          ja: '学ぶ人にとって難しいのは、手順よりも、手の動きや姿勢の加減です。お手本と自分の動画の時刻をそろえ、関節の角度、手首の位置、速さの違いを検出します。どの指のどこが、お手本と比べてどう曲がっているかを、文と3Dの色で示す仕組みを作りました。',
          en: 'For learners the hard part is not the order of steps but the nuance of movement and posture. I align the learner’s video with the demonstration in time, find differences in joint angles, wrist position and speed, and say which finger bends how — in a sentence and in colour on the 3D hands.',
        },
      },
      {
        title: { ja: 'AIの下書きと人による確認', en: 'AI drafts, a person corrects' },
        text: {
          ja: '手順の文は、お手本の音声から起こした文字と、骨格を重ねた画像をもとに、AIが下書きします。そのまま使わず、人が画面で確認して修正し、同じ工程から動画とPDFを作成します。現場の音声を外部に送らずに済むよう、文字起こしは手元のパソコンで行います。',
          en: 'AI drafts each step from the demonstrator’s transcribed voice and skeleton overlays. It is never used as is: a person checks and corrects it, and the video and PDF are made from the same steps. Transcription runs on the local machine so audio from the site does not have to leave it.',
        },
      },
      {
        title: { ja: '今後の検証課題', en: 'What comes next' },
        text: {
          ja: '手の形はおおむね復元できていますが、3D空間での位置の精度はまだ十分ではなく、2台のカメラの校正から見直しています。学ぶ人の上達につながるかどうかは、今後検証する予定です。次の段階では、お手本と比べて自分の状態を把握しやすくすることに取り組みます。',
          en: 'Hand shapes come out roughly right, but position accuracy in 3D is not sufficient yet, and I am revising it from the two-camera calibration up. Whether learners improve will be tested next, along with making it easier to see where you stand against the demonstration.',
        },
      },
    ],
    learned: {
      ja: '作れることと役に立つことは、分けて確かめる必要があります。また、何をどこまで任せるかを決めることが、リーダーの仕事だと学びました。',
      en: 'Being able to build it and it being useful must be checked separately. And deciding what to hand over, and how far, is the leader’s job.',
    },
    specs: [
      { label: { ja: '役割', en: 'Role' }, value: { ja: '全体の設計と開発の大部分を担い、撮影と事前調査をメンバーに分担', en: 'Overall design and most of the development; filming and research shared with teammates' } },
      { label: { ja: '枠', en: 'Program' }, value: { ja: '福岡未踏 2026 Solveコース', en: 'MITOU Fukuoka 2026, Solve course' } },
      { label: { ja: '技術', en: 'Stack' }, value: { ja: 'Python · OpenCV · SwiftUI · three.js', en: 'Python · OpenCV · SwiftUI · three.js' } },
      { label: { ja: '発表', en: 'Milestones' }, value: { ja: '中間発表 2026.11.21 ／ 成果報告会 2027.01.31', en: 'Midterm 21 Nov 2026 / Final 31 Jan 2027' } },
    ],
    summary: {
      ja: '手作業を2台のスマートフォンで撮影し、3Dの手と手順書にする道具。福岡未踏で開発中。',
      en: 'Film hand-work with two phones; get 3D hands and a manual. In development at MITOU Fukuoka.',
    },
    media: {
      kind: 'hands',
      video: {
        src: '/media/waza-cams.mp4',
        poster: '/media/waza-cams.webp',
        alt: { ja: 'スマートフォン2台で別の向きから撮った両手の映像。復元した関節を重ねてある', en: 'Both hands filmed from two angles, with the reconstructed joints drawn on top' },
      },
      shots: [
        { src: '/media/waza-stage.webp', alt: { ja: 'Macアプリの3D表示の画面（中間発表の7枚目）', en: 'The 3D view of the Mac app (midterm slide 7)' }, shape: 'wide' },
      ],
      caption: { ja: 'スマートフォン2台で撮影した映像（白黒に加工）と、復元した3Dの手を、同じ時刻で再生しています。映像の線は、3Dの関節を元の映像に重ねたものです。3Dの形と位置は推定値で、実際の手との差は未測定です。', en: 'Hands filmed with two phones (shown in black and white) and the 3D hands rebuilt from them, playing in sync. The lines on the video are the 3D joints projected back onto it. The 3D is an estimate; its error against the real hands has not been measured.' },
      film: {
        id: 'waza-movie',
        src: '/media/waza-film.mp4',
        poster: '/media/waza-film.webp',
        title: { ja: '紹介動画（70秒・音あり）', en: 'Introduction film (70 seconds, with sound)' },
        alt: { ja: 'WAZA Annotator の紹介動画。コーヒーとあやとりを例に、撮影、手順書、3Dの手、お手本との見比べを順に見せる', en: 'WAZA Annotator introduction film: filming, the manual, the 3D hands and the comparison with a model, using coffee and string figures' },
        caption: { ja: 'コーヒーとあやとりを例に、撮影から手順書、3Dの手、お手本との見比べまでを紹介します。人と部屋は主に3DCGで、手元の一部は実際に撮影した映像です。3Dの手と押す強さは推定です。', en: 'From filming to the manual, the 3D hands and the comparison with a model, shown with coffee and string figures. The people and rooms are mostly 3DCG; some close-ups of hands are real footage. The 3D hands and the pressing force are estimates.' },
      },
    },
  },

  /* ── Cliff Aces ── */
  {
    id: 'cliff-aces',
    layout: 'wide',
    name: 'Cliff Aces',
    nameJa: 'クリフエース',
    type: { ja: 'iPhone・iPadゲーム', en: 'iPhone & iPad game' },
    team: { ja: '個人開発', en: 'Solo' },
    period: '2026.11 –',
    status: { ja: '公開準備中', en: 'Preparing for release' },
    headline: {
      ja: '「強くなった」と感じて、\nもう一戦。',
      en: '“I got better” —\nso, one more match.',
    },
    lead: {
      ja: '飛行機で撃ち合うオンライン対戦ゲームです。ビルの間を低く飛び、敵の後ろを取って撃ち落とします。高校時代の自分が『Call of Duty: Mobile』に夢中になったように、倒されてもすぐに再挑戦でき、前より上達したと感じられるゲームを、友達とスマートフォンで遊ぶ学生に届けたいと考えています。',
      en: 'An online dogfighting game: fly low between buildings, get behind an enemy, bring it down. The way I got hooked on Call of Duty: Mobile in high school, I want to give students who play on their phones with friends a game where being shot down only makes you try again — and where you can feel yourself getting better.',
    },
    flow: {
      note: { ja: '操作してから、全員の画面に同じ結果が表示されるまでの流れです。', en: 'From your thumb to the same result on every screen.' },
      steps: [
        {
          icon: 'pad',
          title: { ja: '操作', en: 'Steer' },
          text: { ja: '自分の機体は、通信を待たずにすぐ動かす', en: 'Your own plane moves at once, without waiting' },
          tech: 'Unity',
        },
        {
          icon: 'send',
          title: { ja: '送信', en: 'Send' },
          text: { ja: '操作の内容をサーバーへ送り続ける', en: 'Your inputs stream to the server' },
          tech: { ja: 'LiteNetLib（UDP）', en: 'LiteNetLib (UDP)' },
        },
        {
          icon: 'server',
          title: { ja: '判定', en: 'Judge' },
          text: { ja: '全員の位置と当たりを、サーバーがまとめて決める', en: 'The server alone decides positions and hits' },
          tech: { ja: 'サーバー権威型', en: 'Server-authoritative' },
        },
        {
          icon: 'sync',
          title: { ja: '配信', en: 'Share' },
          text: { ja: '決まった結果を、全員の端末へ送る', en: 'The result goes out to every device' },
        },
        {
          icon: 'plane',
          title: { ja: '補正', en: 'Correct' },
          text: { ja: '手元の位置との差を、なめらかに直す', en: 'Any gap from your own screen is eased away' },
          tech: 'Unity',
        },
      ],
    },
    craft: [
      {
        title: { ja: '題材をドローンから飛行機へ変更', en: 'From drones to planes' },
        text: {
          ja: '当初は、飛び回るドローンの動画を見て、ドローンのゲームとして作り始めました。実際に遊ぶと操作が難しかったため、なじみのある飛行機のほうが楽しめると考え、1週間で切り替えました。作ってみると、自分でも夢中になりました。',
          en: 'It began as a drone game, after I watched videos of drones tearing around. Playing it, the controls were simply hard. Planes are familiar and fun, so a week in I switched — and got hooked on it myself.',
        },
      },
      {
        title: { ja: '回避の余地と手応えの両立', en: 'Room to dodge, and a hit that lands' },
        text: {
          ja: '遊び続けるうちに、ミサイルが強すぎて避けられないと感じました。弱めると、今度は物足りなくなりました。その中間の強さに調整し、避ける余地と、当てたときの手応えの両方を残しています。',
          en: 'Playing match after match, missiles were too strong to dodge. Weakened, they felt flat. I set them in between, keeping both room to dodge and the punch of a hit.',
        },
      },
      {
        title: { ja: '戦況に影響しない技の作り直し', en: 'Remaking skills that change nothing' },
        text: {
          ja: '「フクロウ」の技は、壁の向こうの敵の輪郭を映すだけで、撃ち合いに影響しませんでした。そこで、分身を出して敵のミサイルを引きつける技に変更しました。分身は本物と重なった位置から分かれるため、見分けがつきません。AIが出す技の案は、そのままでは面白みに欠けることが多く、自分で直しています。',
          en: 'The Owl’s skill only outlined enemies behind walls and never changed a fight. I turned it into shadow clones that draw enemy missiles; they split from the plane’s own position, so you cannot tell which is real. AI’s ideas for skills are often dull as they come, so I rework them myself.',
        },
      },
      {
        title: { ja: '初めて遊ぶ人に合わせた難易度', en: 'Difficulty for a first match' },
        text: {
          ja: '慣れた人には楽しくても、初めて遊ぶ人には、コンピューターの相手が強すぎました。相手を弱くする3つの案を試験で比較し、最もやさしい案を採用しました。建物の手前で自動的に減速する補助も付けています。',
          en: 'What was fun for a practised player was too hard for a first-timer. I tested three ways of weakening the computer opponents, chose the gentlest, and added an assist that slows you down before buildings.',
        },
      },
      {
        title: { ja: '通信の遅れを考慮した当たり判定', en: 'Hits that match what the shooter saw' },
        text: {
          ja: 'オンラインでは通信の遅れがあり、相手は少し前の位置に見えています。見えたとおりに撃っても外れることがないよう、サーバーが相手の位置を、撃った人に見えていた時点まで戻して判定します。遅れへの対策は、現在も調整を続けています。',
          en: 'Online, you see an opponent where they were a moment ago. So that a shot that looked right does not miss, the server rewinds the opponent to the moment the shooter saw and judges the hit there. I am still tuning the lag.',
        },
        fig: 'rewind',
      },
      {
        title: { ja: '上達の可視化', en: 'Making progress visible' },
        text: {
          ja: '撃墜数、命中率、ランクで、以前の自分と比べられます。結果を見たあとは、機体の強化や見た目の変更をして、そのまま次の対戦へ進めます。機体ごとに技と必殺技があり、自分の飛び方に合う1機を探せます。',
          en: 'Kills, hit rate and rank let you compare yourself with last time. After the results you upgrade the plane, change its look, and head straight back out. Each plane has its own skill and special, so you can find the one that suits how you fly.',
        },
      },
    ],
    learned: {
      ja: '何を作り、どこを直すかは、自分で遊んで決めています。コードを書く作業の多くはAIに任せ、面白さの判断は自分で行います。',
      en: 'I decide what to build and what to fix by playing. AI writes much of the code; the judgement of what is fun stays with me.',
    },
    specs: [
      { label: { ja: '対戦', en: 'Match' }, value: { ja: '8機で3分間、撃墜の数を競う', en: 'Eight planes, three minutes, most kills' } },
      { label: { ja: '機体', en: 'Aircraft' }, value: { ja: '22種類（それぞれに技と必殺技）', en: '22, each with a skill and a special' } },
      { label: { ja: '対応', en: 'Platform' }, value: { ja: 'iPhone · iPad（横画面）', en: 'iPhone · iPad (landscape)' } },
      { label: { ja: '技術', en: 'Stack' }, value: { ja: 'Unity 6 · C# · LiteNetLib（UDP · サーバー権威型）', en: 'Unity 6 · C# · LiteNetLib (UDP · server-authoritative)' } },
    ],
    summary: {
      ja: '飛行機のオンライン対戦ゲーム。「強くなった」と感じ、もう一戦したくなる体験を目指す。',
      en: 'An online dogfighting game built around “I got better — one more match.”',
    },
    media: {
      kind: 'video',
      video: {
        src: '/media/cliff-loop.mp4',
        poster: '/media/cliff-play.webp',
        alt: { ja: '開発中のビルドで対戦している映像（音なし）', en: 'Gameplay of the current build (no sound)' },
      },
      shots: [
        { src: '/media/cliff-s1-city.webp', alt: { ja: '夜の街で敵（ムクドリ）をロックオンした場面', en: 'Locking on to an enemy over the city at night' }, shape: 'wide' },
        { src: '/media/cliff-s2-map.webp', alt: { ja: 'マップ「BOULEVARD STAR」（星の大通り・夜）', en: 'The “Boulevard Star” map at night' }, shape: 'wide' },
        { src: '/media/cliff-s3-mvp.webp', alt: { ja: '試合の終わりのMVPの場面（ミサイルでの撃墜）', en: 'The MVP replay at the end of a match' }, shape: 'wide' },
        { src: '/media/cliff-s4-snow.webp', alt: { ja: '雪の街で、川の上を低く飛ぶ場面', en: 'Flying low over a river in the snowy city' }, shape: 'wide' },
      ],
      caption: { ja: 'こちらは実際のプレイ映像です。2026年12月17日に、開発中のビルドをiPadで録画しました（音なし）。4枚の画像も同じ録画の場面です。', en: 'Real gameplay of the development build, recorded on iPad on 17 December 2026 (no sound). The four stills come from the same recording.' },
      // src は応募書類のPDFからも直接開かれるので、名前を変えない
      film: {
        id: 'cliff-aces-movie',
        src: '/media/cliff-play.mp4',
        poster: '/media/cliff-film.webp',
        title: { ja: 'プレイ映像（54秒・音あり）', en: 'Gameplay film (54 seconds, with sound)' },
        alt: { ja: 'Cliff Aces のプレイ映像。対戦、機体ごとの技、街と天気、タイムアタックを順に紹介する', en: 'Cliff Aces gameplay film: a match, each aircraft’s skill, cities and weather, and time attack' },
        caption: { ja: '対戦の流れ、機体ごとの技、街と天気の違い、タイムアタックを1本にまとめました。2026年11月と12月に、開発中のビルドをiPadで録画しました。', en: 'A match, each aircraft’s skill, the cities and weather, and time attack in one film. Recorded on iPad from development builds in November and December 2026.' },
      },
    },
  },

  /* ── ミニリンク ── */
  {
    id: 'minilink',
    layout: 'split',
    name: 'Minilink',
    nameJa: 'ミニリンク',
    type: { ja: 'Webアプリ・Macアプリ', en: 'Web & Mac app' },
    team: { ja: '個人開発', en: 'Solo' },
    period: '2025.10 –',
    status: { ja: '個人用として運用中', en: 'In personal use' },
    headline: {
      ja: '送ったテキストを、\n気づかないうちに失わない。',
      en: 'Never losing what you sent\nwithout noticing.',
    },
    lead: {
      ja: 'パソコンとiPhoneの間で文やファイルを送るとき、LINEではログイン、送信、コピーの手間がかかります。その手間をなくすため、自分用に開発しました。2025年に一般公開し、2026年8月に公開を終了して、個人用に作り直しました。11月にはMacのメニューバーのアプリも作りました。',
      en: 'Sending text or a file between my PC and iPhone through LINE means logging in, sending, copying. I built this for myself to remove those steps. I launched it publicly in 2025, then in August 2026 closed it and rebuilt it for my own use, adding a Mac menu-bar app in November.',
    },
    flow: {
      note: { ja: '入力した文が、別の端末に表示されるまでの流れです。', en: 'From typing on one device to reading on another.' },
      steps: [
        {
          icon: 'laptop',
          title: { ja: '入力', en: 'Type' },
          text: { ja: '文を書くと、自動で送信される', en: 'What you write is sent by itself' },
          tech: 'TypeScript · Swift',
        },
        {
          icon: 'room',
          title: { ja: '中継', en: 'Relay' },
          text: { ja: '全端末が同じ場所につながり、新しい内容だけを残す', en: 'All devices share one place that keeps only the newest text' },
          tech: 'Durable Objects',
        },
        {
          icon: 'phone',
          title: { ja: '受信', en: 'Receive' },
          text: { ja: '開いているほかの端末へ、すぐに表示する', en: 'It shows up at once on the other devices' },
          tech: 'WebSocket',
        },
        {
          icon: 'check',
          title: { ja: '確認', en: 'Confirm' },
          text: { ja: '届いたことを送信元へ返す。返事がなければ送り直す', en: 'A receipt comes back; with none, it is sent again' },
        },
      ],
    },
    craft: [
      {
        title: { ja: '切断された接続の検出', en: 'Catching connections that only look open' },
        text: {
          ja: '作り直したあと、送った内容が届かずに消えることがありました。端末のスリープや回線の切り替えで通信が切れても、接続は開いたままに見えていたためです。20秒ごとに確認の信号を送り、応答が途絶えたら自動で接続し直すようにしました。',
          en: 'In the rebuilt version, text sometimes vanished without arriving. When a device slept or switched networks, the link was dead but still looked open. Now it sends a check signal every 20 seconds and reconnects by itself when nothing comes back.',
        },
      },
      {
        title: { ja: '応答がない場合の別経路での再送', en: 'No reply? Take another road' },
        text: {
          ja: '送信したテキストには、必ず受け取りの応答を待ちます。6秒以内に応答がなければ、リアルタイムの接続（WebSocket）とは別の、通常のHTTPで送り直します。',
          en: 'Every text waits for a receipt. If none arrives within six seconds, it is resent over plain HTTP instead of the real-time WebSocket connection.',
        },
        fig: 'resend',
      },
      {
        title: { ja: '再送しても結果が変わらない設計', en: 'Resending changes nothing' },
        text: {
          ja: '変わった部分だけでなく全文を送り、受け取る側は全文で置き換えます。更新ごとに時刻を付け、古い更新が後から届いても上書きしません。そのため、何度送り直しても内容が重複しません。',
          en: 'Text is sent whole, not as a change, and the receiver replaces it whole. Each update carries a time, so a late, older one never overwrites. It can be resent any number of times without duplicates.',
        },
      },
      {
        title: { ja: '待ち時間を感じさせない設計', en: 'Keeping the machinery out of sight' },
        text: {
          ja: '認証は、期限が切れる前に更新します。画面はフレームワークを使わずに軽く作り、2回目からは通信を待たずに開きます。番号による保護は、一度解除した端末では次から入力が不要です。',
          en: 'Credentials are renewed before they expire. The interface is built light, with no framework, and from the second visit it opens without waiting for the network. The PIN is asked only once per device.',
        },
      },
    ],
    learned: {
      ja: '通信の不安定さを利用者に感じさせないためには、切断からの復帰と、再送しても結果が変わらないことを、設計の段階で組み込む必要があると学びました。',
      en: 'To keep people from ever sensing a bad connection, recovery and harmless resending have to be designed in from the start.',
    },
    specs: [
      { label: { ja: '同期', en: 'Sync' }, value: { ja: 'WebSocket（Cloudflare Durable Objects）', en: 'WebSocket (Cloudflare Durable Objects)' } },
      { label: { ja: '保管', en: 'Retention' }, value: { ja: 'テキストとファイルは24時間で自動削除（ファイルはCloudflare R2）', en: 'Text and files auto-delete after 24 h (files on Cloudflare R2)' } },
      { label: { ja: '画面', en: 'Client' }, value: { ja: 'TypeScript · PWA ／ Mac版はSwift', en: 'TypeScript · PWA / Swift on Mac' } },
      { label: { ja: '公開', en: 'Access' }, value: { ja: '一般公開は終了', en: 'Public service closed' } },
    ],
    summary: {
      ja: 'パソコンとiPhoneの間で、テキストとファイルをすぐに受け渡すアプリ。',
      en: 'Instant text and file sharing between PC and iPhone, rebuilt for my own use.',
    },
    media: {
      kind: 'devices',
      shots: [
        { src: '/media/minilink-desk.webp', alt: { ja: 'パソコンのブラウザで開いた画面', en: 'In a desktop browser' }, shape: 'wide' },
        { src: '/media/minilink-phone.webp', alt: { ja: 'iPhoneで開いた画面', en: 'On iPhone' }, shape: 'tall' },
      ],
      caption: { ja: 'こちらは実際のアプリの画面です。パソコンのブラウザとiPhoneで、サーバーに接続していない状態で撮影しています。', en: 'These are real screens in a desktop browser and on iPhone, captured without a server connection.' },
    },
  },

  /* ── 卒業研究 ── */
  {
    id: 'research',
    layout: 'split',
    name: 'Research',
    nameJa: '卒業研究',
    type: { ja: '電池の急速充電の研究', en: 'Battery fast charging' },
    team: { ja: '九州大学 小野謙二研究室', en: 'Ono Lab, Kyushu University' },
    period: '2026 –',
    status: { ja: '進行中', en: 'Ongoing' },
    headline: {
      ja: '見積もりに誤差があっても、\n電池を傷めずに速く充電する。',
      en: 'Fast charging that stays safe\neven when the estimate is off.',
    },
    lead: {
      ja: 'リチウムイオン電池を速く充電するには、はじめに大きな電流を流し、途中で段階的に下げます。下げるのが遅れると、負極に金属のリチウムが析出するおそれがあります。一方、リン酸鉄リチウム（LFP）の電池には、充電が進んでも電圧があまり変わらない区間があり、充電量を正確に見積もることが困難です。見積もりに誤差があるときに何を合図に電流を下げればよいかを、電極の粒子まで計算するシミュレーションで調べています。',
      en: 'To charge a lithium-ion cell fast, you start with a large current and step it down. Step down too late, and metallic lithium may plate on the anode. But lithium iron phosphate (LFP) cells have a range where voltage barely moves as they charge, so it is hard to tell how full they are. Using a simulation that resolves individual electrode particles, I study what signal should trigger each step-down when that estimate is off.',
    },
    flow: {
      note: { ja: '1つの充電方法を評価するまでの流れです。', en: 'How one charging method is evaluated.' },
      steps: [
        {
          icon: 'battery',
          title: { ja: 'モデル', en: 'Model' },
          text: { ja: '市販のLFP電池を、電極の粒子の単位で再現する', en: 'A commercial LFP cell, down to electrode particles' },
          tech: 'MPET',
        },
        {
          icon: 'stairs',
          title: { ja: '充電条件', en: 'Conditions' },
          text: { ja: 'はじめの電流の大きさなどを変え、10通りを用意する', en: 'Ten settings, varying the starting current and more' },
        },
        {
          icon: 'error',
          title: { ja: '誤差', en: 'Error' },
          text: { ja: '充電量の見積もりに、最大±5ポイントの誤差を加える', en: 'Shift the charge estimate by up to ±5 points' },
        },
        {
          icon: 'compare',
          title: { ja: '方式', en: 'Method' },
          text: { ja: '見積もり、電圧、両方の3つの合図で電流を下げる', en: 'Step down on the estimate, the voltage, or both' },
          tech: 'Python',
        },
        {
          icon: 'check',
          title: { ja: '判定', en: 'Verdict' },
          text: { ja: '負極の80%まで充電でき、析出が起きないかを調べる', en: 'Did the anode reach 80% without plating?' },
        },
      ],
    },
    craft: [
      {
        title: { ja: '研究の目的の見直し', en: 'Resetting the purpose' },
        text: {
          ja: '当初は、このシミュレーションの計算を速くする方法を研究していました。発表のたびに先生から助言をいただき、どのように使い、何を改善するのかを先に定めるべきだと考え直しました。現在のテーマは、そこから問いを立て直したものです。',
          en: 'I started out making this simulation run faster. Through my advisor’s feedback at each seminar, I came to see that how it would be used, and what it should improve, had to be settled first. The current topic is the question rebuilt from there.',
        },
      },
      {
        title: { ja: '合図だけを変えた公平な比較', en: 'Changing only the signal' },
        text: {
          ja: '電流を下げる合図は、充電量の見積もり、電池の電圧、その両方の3つです。電流の段階と、充電を終える状態は、どの方式でも同じにしました。結果に違いが出たとき、合図の違いによるものだと言えるようにするためです。',
          en: 'Three signals can trigger a step-down: the estimate of how far charging has got, the cell voltage, or both. The current levels and the finishing state are identical in every method, so any difference can be put down to the signal.',
        },
      },
      {
        title: { ja: '現時点の結果', en: 'Results so far' },
        text: {
          ja: '見積もりだけを合図にすると、誤差がない場合でも、10条件すべてで析出の判定が出ました。条件を満たしたのは、実際より多めに見積もり、早めに電流を下げた場合だけです。電圧を使う方式と、両方を使う方式では、この10条件のすべてで析出の判定が出ませんでした。',
          en: 'Using the estimate alone, all ten settings were judged to plate even with no error; some passed only when the estimate read high and the current stepped down early. With voltage, or with both, none of the ten was judged to plate.',
        },
        fig: 'bias',
      },
      {
        title: { ja: '充電時間の短縮に向けた課題', en: 'The cost, and what is left' },
        text: {
          ja: '電圧を使う方式は、電池の内部の状態を直接使う理想的な制御と比べて、充電時間が14〜31%長くなりました。両方を使っても、電圧だけの方式より速くはなりません。電圧の基準を調整する補正も試しましたが、短縮は中央値で2.6秒でした。事前に定めた5秒の基準に届かず、採用していません。いずれもシミュレーションの結果で、実物の電池では未検証です。',
          en: 'Compared with an ideal control that reads the cell’s internal state directly, the voltage method took 14–31% longer to charge, and using both was never faster than voltage alone. I also tried a correction to the voltage thresholds: the median gain was 2.6 seconds, short of the five-second bar fixed in advance, so I did not adopt it. All of this is in simulation and has not been verified on a physical cell.',
        },
      },
    ],
    aside: {
      label: { ja: '以前の研究テーマから得た教訓', en: 'What the earlier topic taught me' },
      text: {
        ja: '以前は、AIが資料を検索して答える仕組み（RAG）を研究していました。知識グラフを使うと精度が上がったように見えましたが、調べ直すと比べ方に偏りがあり、公平に測れていませんでした。成果として示したい気持ちはありましたが、偏ったまま進めるほうが損失が大きいと考え、公開データと統計の検定で評価を作り直しました。うまくいっているように見えるときほど評価の方法を疑う姿勢を、現在の研究でも続けています。',
        en: 'I previously studied RAG, where AI answers by searching documents. Knowledge graphs seemed to help — until I found my comparison was biased and had never been fair. I wanted to claim the result, but building on a wrong foundation would cost more, so I rebuilt the evaluation with public data and significance tests. When things look good is exactly when to doubt the measurement; I work the same way now.',
      },
    },
    specs: [
      { label: { ja: 'テーマ', en: 'Topic' }, value: { ja: 'LFP電池の急速充電で、充電量の推定に誤差があっても析出させない電流の切り替え方（暫定）', en: 'Current switching for LFP fast charging that avoids plating under SOC estimation error (working title)' } },
      { label: { ja: '道具', en: 'Tools' }, value: { ja: 'MPET（Python）· 研究室のワークステーション', en: 'MPET (Python) · lab workstation' } },
      { label: { ja: '進路', en: 'Next' }, value: { ja: '同じ研究室で大学院へ進学予定（2027年4月）', en: 'Continuing in the same lab for my M.S. (from Apr 2027)' } },
    ],
    summary: {
      ja: '電池の急速充電で、充電量の見積もりに誤差があっても析出させない電流の下げ方を研究。',
      en: 'How to step down the current in fast charging without plating, even when the estimate is off.',
    },
    media: {
      kind: 'diagram',
      shots: [],
      caption: { ja: '考え方を示した模式図です。線の形は計算した値ではありません。', en: 'A schematic of the idea; the curve is not computed values.' },
    },
  },

  /* ── 原点 ── */
  {
    id: 'origin',
    layout: 'solo',
    name: 'Origin',
    nameJa: '原点',
    type: { ja: 'PCゲームと自作コントローラー', en: 'PC game & homemade controller' },
    team: { ja: '開成高校 物理部', en: 'Kaisei High School physics club' },
    period: '2019 – 2022',
    status: { ja: '2021年1月の文化祭で発表', en: 'Shown at the January 2021 festival' },
    headline: {
      ja: 'コントローラーから作った、\n最初のゲーム。',
      en: 'My first game —\nstarting from the controller.',
    },
    lead: {
      ja: '開成高校の物理部で、デスクトップとノートパソコンの違いも分からないところから、アナログ回路、LEDの制御、プログラミングを学びました。副部長も務めました。',
      en: 'In the Kaisei High School physics club, I went from not knowing a desktop from a laptop to analog circuits, LED control and programming, and served as vice-captain.',
    },
    flow: {
      note: { ja: 'コントローラーの傾きが、ゲームの視点に伝わるまでの流れです。', en: 'How a tilt of the controller turns the view in the game.' },
      steps: [
        { icon: 'tilt', title: { ja: '傾ける', en: 'Tilt' }, text: { ja: '自作のコントローラーを手に持って傾ける', en: 'Hold the homemade controller and tilt it' } },
        { icon: 'sensor', title: { ja: '測る', en: 'Sense' }, text: { ja: 'センサーが傾きを読み取る', en: 'The sensor reads the angle' }, tech: { ja: '加速度センサー', en: 'Accelerometer' } },
        { icon: 'cable', title: { ja: '送る', en: 'Send' }, text: { ja: '自作のプログラムでパソコンへ送る', en: 'My own code passes it to the PC' }, tech: { ja: 'シリアル通信', en: 'Serial link' } },
        { icon: 'aim', title: { ja: '動かす', en: 'Aim' }, text: { ja: 'ゲームの中の視点が動く', en: 'The view in the game moves' }, tech: 'Unity · C#' },
      ],
    },
    craft: [
      {
        title: { ja: '物理部らしい入力装置の製作', en: 'An input worthy of a physics club' },
        text: {
          ja: '高校2年の文化祭に向けて、Unityで撃ち合いのゲーム（FPS）を作りました。キーボードとマウスでは物理部らしくないと考え、加速度センサーを使ったコントローラーも自作しました。ゲームの実装は友人に、部品の買い出しと製作は後輩に手伝ってもらい、コントローラーとゲームをつなぐシリアル通信のプログラムは、ほぼ自力で書きました。',
          en: 'For the 2021 school festival I made an FPS in Unity. A keyboard and mouse did not feel like a physics-club project, so I built an accelerometer controller too. Friends helped with the game and juniors with the parts; I wrote nearly all of the serial code linking controller and game myself.',
        },
      },
      {
        title: { ja: '現在の開発に生きる経験', en: 'Experience I still draw on' },
        text: {
          ja: '夏に友人からC言語を教わり、本番の2か月前にFPSを作ると決めました。分からないことを調べ、仮説を立て、動くところまで作り上げたこの経験は、回路からソフトウェアへ対象が変わった現在の開発にも生きています。',
          en: 'A friend taught me C that summer, and two months before the festival I decided on an FPS. I looked up what I did not know, formed hypotheses and built until it ran. My work has since moved from circuits to software, and that experience still supports it.',
        },
      },
    ],
    specs: [
      { label: { ja: '言語', en: 'Language' }, value: { ja: 'C#（Unity 2019.4）', en: 'C# (Unity 2019.4)' } },
      { label: { ja: '入力', en: 'Input' }, value: { ja: '加速度センサー · シリアル通信', en: 'Accelerometer · serial' } },
      { label: { ja: '発表', en: 'Shown' }, value: { ja: '2021年1月の文化祭（オンライン開催）', en: 'School festival, January 2021 (held online)' } },
    ],
    summary: {
      ja: '高校の物理部で作った、加速度センサーのコントローラーとUnityのゲーム。',
      en: 'A Unity game and a homemade accelerometer controller, in high school.',
    },
    media: { kind: 'none', shots: [] },
  },
]
