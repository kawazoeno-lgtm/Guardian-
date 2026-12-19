// 活動記録(1つのメモ)から、チャネルごとの原稿たたき台を作る。
// AIは使わず固定テンプレートで生成し、画面で人が手直しする前提。

import { CHANNEL_STRATEGY } from "./channels";

export type ActivityInput = {
  title: string;
  activityDate: Date;
  place?: string | null;
  summary: string;
  blogUrl?: string | null;
};

const DEFAULT_HASHTAGS = [
  "#決算サポート",
  "#経理",
  "#中小企業支援",
  "#GrowthPassionPlanning",
  "#活動報告",
];

function formatDate(d: Date) {
  return new Intl.DateTimeFormat("ja-JP", { dateStyle: "long" }).format(d);
}

function firstSentences(text: string, maxChars: number) {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= maxChars) return trimmed;
  return trimmed.slice(0, maxChars - 1) + "…";
}

export function buildInstagramCaption(input: ActivityInput) {
  return [
    `📷 ${input.title}`,
    "",
    firstSentences(input.summary, 200),
    "",
    input.place ? `📍 ${input.place}` : null,
    "詳しいレポートはプロフィールのリンク(ホームページ)から👀",
    "",
    DEFAULT_HASHTAGS.join(" "),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildFacebookBody(input: ActivityInput) {
  return [
    `【活動報告】${input.title}`,
    "",
    `${formatDate(input.activityDate)}${input.place ? `、${input.place}にて` : ""}「${input.title}」を実施しました。`,
    "",
    input.summary.trim(),
    "",
    "今回の取り組みで得られた学びは、日々の決算サポート業務にも活かしてまいります。",
    "決算・経理体制についてのご相談はお気軽にお問い合わせください。",
    input.blogUrl ? `\n▼詳しくはブログで\n${input.blogUrl}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildBlogTitle(input: ActivityInput) {
  return `【活動レポート】${input.title}`;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildBlogBody(input: ActivityInput) {
  const title = escapeHtml(input.title);
  const place = input.place ? escapeHtml(input.place) : "";
  const summary = escapeHtml(input.summary.trim()).replace(/\n/g, "<br />");
  return [
    "<h2>はじめに</h2>",
    `<p>${formatDate(input.activityDate)}${place ? `、${place}` : ""}で「${title}」を行いました。この記事では当日の様子と、そこから得られた気づきをご紹介します。</p>`,
    "<h2>活動の概要</h2>",
    `<p>${summary}</p>`,
    "<h2>当日の様子</h2>",
    "<p>(写真を2〜3枚入れ、それぞれに一言コメントを添えましょう)</p>",
    "<h2>得られた学び・成果</h2>",
    "<p>(参加者の声、数字で表せる成果、次回への改善点などを書きましょう)</p>",
    "<h2>決算・経理のお悩みはご相談ください</h2>",
    "<p>GrowthPassionPlanningでは、月次・年次決算の進め方から経理体制づくりまでサポートしています。お気軽にお問い合わせください。</p>",
  ].join("\n");
}

export function buildAllDrafts(input: ActivityInput) {
  return {
    igCaption: buildInstagramCaption(input),
    fbBody: buildFacebookBody(input),
    blogTitle: buildBlogTitle(input),
    blogBody: buildBlogBody(input),
  };
}

export const CHANNEL_FORMAT_HINT = {
  INSTAGRAM: CHANNEL_STRATEGY.INSTAGRAM.format,
  FACEBOOK: CHANNEL_STRATEGY.FACEBOOK.format,
  BLOG: CHANNEL_STRATEGY.BLOG.format,
};
