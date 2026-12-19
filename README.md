# GrowthPassionPlanning

決算サポート株式会社「GrowthPassionPlanning」 — 自社経理担当者向けの決算業務支援アプリです。

## 主な機能

- **ダッシュボード**: 決算タスクの進捗率、期限超過タスク、直近の期限タスクを一覧表示
- **決算タスク・進捗管理**: 決算期間(月次/年次)ごとにチェックリストタスクを作成し、担当者・期限・ステータスを管理
- **書類・証憑管理**: 決算に必要な請求書・証憑ファイルをアップロードし、期間やタスクに紐付けて保管
- **取引先マスタ管理**: 決算業務に関連する取引先(得意先・仕入先など)の基本情報を管理
- **MoneyForward連携**: OAuth 2.0(PKCE)によるMoneyForwardクラウド会計との連携設定
- **情報発信(SNS・HP)**: Instagram / Facebook / ホームページ(ブログ)の役割分担を示す発信戦略画面、
  活動記録から3チャネル分の原稿を自動作成、投稿状況の管理、Meta(Facebook・Instagram)と WordPress への投稿連携

## 技術スタック

- Next.js 14 (App Router) / TypeScript / React Server Components + Server Actions
- Tailwind CSS
- Prisma + SQLite(開発用。本番ではPostgreSQL等への切り替えを推奨)

## セットアップ

```bash
npm install
cp .env.example .env
npm run db:push     # SQLiteにスキーマを反映
npm run db:seed      # サンプルデータ(当月の決算タスク等)を投入
npm run dev
```

`http://localhost:3000` でアプリが起動します。

## MoneyForward連携について

このアプリはOAuth 2.0 Authorization Code + PKCE フローでMoneyForwardと連携する
scaffold(土台)を実装しています。実際に連携するには、MoneyForwardの
開発者/パートナープログラムでアプリ登録を行い、発行された `client_id` /
`client_secret` と正しいAPIエンドポイントを `.env` に設定してください。

```
MF_CLIENT_ID="..."
MF_CLIENT_SECRET="..."
MF_REDIRECT_URI="http://localhost:3000/api/moneyforward/callback"
MF_AUTHORIZE_URL="https://api.biz.moneyforward.com/authorize"
MF_TOKEN_URL="https://api.biz.moneyforward.com/token"
MF_SCOPE="..."
```

> **注意**: `id.moneyforward.com` の account_selector 画面はMoneyForward社内の
> Web製品(会計クラウド本体)向けログイン基盤であり、外部アプリが登録できる
> OAuthクライアントとは別物です。エンドポイントやスコープは必ず
> MoneyForward Developer Center の最新ドキュメントに従って設定してください。
> また、ID・パスワードをこのアプリや会話に直接入力・共有しないでください。

設定画面(`/settings/moneyforward`)の「MoneyForwardと連携する」ボタンから
認可フローを開始できます。連携が完了するとアクセストークンがDB
(`MfConnection`テーブル)に保存されます。

## SNS・ホームページ連携について

提案内容は [`docs/sns-strategy.md`](docs/sns-strategy.md) にまとめています。

| チャネル | 連携方式 | 必要な設定(`.env`) |
|---|---|---|
| Facebookページ | Meta Graph API(Facebookログイン / OAuth) | `META_APP_ID` / `META_APP_SECRET` / `META_REDIRECT_URI` |
| Instagram | 同上(Facebookページにリンクしたプロアカウント) | 同上 |
| ホームページ / ブログ | WordPress REST API + アプリケーションパスワード | `WP_SITE_URL` / `WP_USERNAME` / `WP_APP_PASSWORD` |

API連携をしなくても、`/settings/sns` で各アカウントのURLを登録すれば
「原稿を作る → コピーして各アプリで投稿 → 投稿URLを記録」という手動運用ができます。

### Facebook / Instagram を連携する手順

1. Instagramアプリでアカウントを「プロアカウント(ビジネス)」に切り替え、Facebookページとリンクする
2. [Meta for Developers](https://developers.facebook.com/) でアプリ(タイプ: ビジネス)を作成し、「Facebookログイン」を追加
3. 有効なOAuthリダイレクトURIに `META_REDIRECT_URI`(例: `http://localhost:3000/api/meta/callback`)を登録
4. App ID / App Secret を `.env` に設定し、`/settings/sns` の「Facebookでログインして連携する」を押す
5. 本番公開(他の人のアカウントで使う)には、`pages_manage_posts` / `instagram_content_publish` 等の権限についてMetaのアプリレビューが必要です

Instagram API投稿は画像の**公開URL(https)**が必要です。ブログはWordPressへ**下書き**として送り、公開はWordPress上で確認してから行います。

> トークンは開発用にDB(`MetaConnection`)へ平文で保存しています。本番運用では暗号化保存を推奨します。

## ディレクトリ構成

```
app/
  page.tsx                 # ダッシュボード
  tasks/                   # 決算タスク管理
  documents/                # 書類・証憑管理
  partners/                  # 取引先マスタ
  marketing/                # 発信戦略・活動記録(SNS/ブログ原稿)
  settings/sns/             # SNS・ホームページ連携設定
  settings/moneyforward/    # MoneyForward連携設定
  api/meta/                 # Facebook/Instagram OAuth認可・コールバック・解除
  api/moneyforward/         # OAuth認可・コールバック・解除
  api/documents/[id]/       # アップロードファイルのダウンロード
prisma/
  schema.prisma
  seed.ts
lib/
  prisma.ts
  moneyforward.ts
  meta.ts                   # Facebook / Instagram (Graph API)
  wordpress.ts              # WordPress REST API
  sns/                      # チャネル戦略定義・原稿テンプレート
docs/
  sns-strategy.md           # 情報発信の進め方(提案)
```
