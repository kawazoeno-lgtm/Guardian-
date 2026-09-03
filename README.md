# GrowthPassionPlanning

決算サポート株式会社「GrowthPassionPlanning」 — 自社経理担当者向けの決算業務支援アプリです。

## 主な機能

- **ダッシュボード**: 決算タスクの進捗率、期限超過タスク、直近の期限タスクを一覧表示
- **決算タスク・進捗管理**: 決算期間(月次/年次)ごとにチェックリストタスクを作成し、担当者・期限・ステータスを管理
- **書類・証憑管理**: 決算に必要な請求書・証憑ファイルをアップロードし、期間やタスクに紐付けて保管
- **取引先マスタ管理**: 決算業務に関連する取引先(得意先・仕入先など)の基本情報を管理
- **MoneyForward連携**: OAuth 2.0(PKCE)によるMoneyForwardクラウド会計との連携設定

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

## ディレクトリ構成

```
app/
  page.tsx                 # ダッシュボード
  tasks/                   # 決算タスク管理
  documents/                # 書類・証憑管理
  partners/                  # 取引先マスタ
  settings/moneyforward/    # MoneyForward連携設定
  api/moneyforward/         # OAuth認可・コールバック・解除
  api/documents/[id]/       # アップロードファイルのダウンロード
prisma/
  schema.prisma
  seed.ts
lib/
  prisma.ts
  moneyforward.ts
```
