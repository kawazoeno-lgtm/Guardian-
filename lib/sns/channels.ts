// 3つの発信チャネルの役割分担(提案内容)。
// 画面表示・初期データ・原稿テンプレートの共通定義として使う。

export type ChannelKey = "INSTAGRAM" | "FACEBOOK" | "BLOG";

export const CHANNEL_KEYS: ChannelKey[] = ["INSTAGRAM", "FACEBOOK", "BLOG"];

export type ChannelStrategy = {
  key: ChannelKey;
  displayName: string;
  icon: string;
  role: string;
  audience: string;
  tone: string;
  contents: string[];
  format: string;
  targetPerMonth: number;
  kpi: string[];
};

export const CHANNEL_STRATEGY: Record<ChannelKey, ChannelStrategy> = {
  INSTAGRAM: {
    key: "INSTAGRAM",
    displayName: "Instagram",
    icon: "📷",
    role: "活動を「写真」で見せる。人柄・雰囲気・現場感を伝える入口。",
    audience: "地域の方、これから知り合う経営者、採用候補者",
    tone: "親しみやすく短く。1投稿1メッセージ。",
    contents: [
      "セミナー・勉強会・地域活動の様子(写真・カルーセル)",
      "スタッフ紹介・オフィスの日常",
      "決算期の舞台裏(数字は見せず雰囲気だけ)",
      "ストーリーズで告知・当日の速報",
    ],
    format: "写真1〜10枚 + キャプション150〜300字 + ハッシュタグ5〜10個",
    targetPerMonth: 8,
    kpi: ["フォロワー数", "保存数", "プロフィールからのHP遷移数"],
  },
  FACEBOOK: {
    key: "FACEBOOK",
    displayName: "Facebook",
    icon: "💼",
    role: "ビジネス寄りの発信。既存顧客・紹介者・士業ネットワークとの信頼づくり。",
    audience: "既存顧客、紹介元(税理士・金融機関)、経営者コミュニティ",
    tone: "丁寧・実務的。成果や学びを具体的に。",
    contents: [
      "活動報告(実績・参加人数・得られた成果)",
      "決算・税務スケジュールのお知らせ",
      "セミナー・相談会の告知とイベントページ",
      "ブログ記事の紹介(リンク付き)",
    ],
    format: "本文300〜600字 + 写真 or ブログリンク",
    targetPerMonth: 4,
    kpi: ["リーチ数", "リンククリック数", "問い合わせ・紹介件数"],
  },
  BLOG: {
    key: "BLOG",
    displayName: "ホームページ / ブログ",
    icon: "📝",
    role: "すべての発信が最後に集まる「母艦」。検索で見つけてもらい、問い合わせにつなげる。",
    audience: "検索で課題を調べている経営者・経理担当者",
    tone: "専門的だが平易に。読み終えたら次の行動が分かる構成。",
    contents: [
      "活動レポート(Instagram/Facebookの内容を詳しくまとめて蓄積)",
      "お役立ち記事(決算の進め方、経理の効率化、よくある質問)",
      "事例紹介(お客様の許可を得た範囲で)",
      "サービス・料金・問い合わせページへの導線",
    ],
    format: "1,500〜3,000字 + 写真 + 問い合わせボタン",
    targetPerMonth: 2,
    kpi: ["検索流入数", "記事からの問い合わせ数", "滞在時間"],
  },
};
