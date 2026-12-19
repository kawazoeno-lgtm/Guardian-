"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CHANNEL_KEYS, type ChannelKey } from "@/lib/sns/channels";
import { buildAllDrafts } from "@/lib/sns/drafts";
import { publishToFacebookPage, publishToInstagram } from "@/lib/meta";
import { createWordpressDraft, wordpressConfig } from "@/lib/wordpress";

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v));

const postSchema = z.object({
  title: z.string().trim().min(1),
  activityDate: z.string().min(1),
  place: optionalText,
  summary: z.string().trim().min(1),
  imageUrl: optionalText.refine(
    (v) => v === null || /^https:\/\//.test(v),
    "画像URLは https:// から始まる公開URLを入力してください"
  ),
});

function readPostForm(formData: FormData) {
  return postSchema.parse({
    title: formData.get("title"),
    activityDate: formData.get("activityDate"),
    place: formData.get("place") ?? "",
    summary: formData.get("summary"),
    imageUrl: formData.get("imageUrl") ?? "",
  });
}

async function blogUrl() {
  const blog = await prisma.channel.findUnique({ where: { key: "BLOG" } });
  return blog?.profileUrl ?? null;
}

function revalidateAll(postId?: string) {
  revalidatePath("/marketing");
  revalidatePath("/marketing/posts");
  if (postId) revalidatePath(`/marketing/posts/${postId}`);
}

export async function createActivityPost(formData: FormData) {
  const parsed = readPostForm(formData);
  const activityDate = new Date(parsed.activityDate);
  const drafts = buildAllDrafts({ ...parsed, activityDate, blogUrl: await blogUrl() });

  const post = await prisma.activityPost.create({
    data: {
      ...parsed,
      activityDate,
      ...drafts,
      publications: { create: CHANNEL_KEYS.map((channel) => ({ channel })) },
    },
  });

  revalidateAll();
  redirect(`/marketing/posts/${post.id}`);
}

export async function updateActivityPost(formData: FormData) {
  const id = String(formData.get("id"));
  const parsed = readPostForm(formData);
  await prisma.activityPost.update({
    where: { id },
    data: {
      ...parsed,
      activityDate: new Date(parsed.activityDate),
      igCaption: String(formData.get("igCaption") ?? ""),
      fbBody: String(formData.get("fbBody") ?? ""),
      blogTitle: String(formData.get("blogTitle") ?? ""),
      blogBody: String(formData.get("blogBody") ?? ""),
    },
  });
  revalidateAll(id);
}

export async function regenerateDrafts(formData: FormData) {
  const id = String(formData.get("id"));
  const post = await prisma.activityPost.findUniqueOrThrow({ where: { id } });
  const drafts = buildAllDrafts({ ...post, blogUrl: await blogUrl() });
  await prisma.activityPost.update({ where: { id }, data: drafts });
  revalidateAll(id);
}

export async function deleteActivityPost(formData: FormData) {
  const id = String(formData.get("id"));
  await prisma.activityPost.delete({ where: { id } });
  revalidateAll();
  redirect("/marketing/posts");
}

const manualSchema = z.object({
  postId: z.string().min(1),
  channel: z.enum(["INSTAGRAM", "FACEBOOK", "BLOG"]),
  status: z.enum(["DRAFT", "READY", "PUBLISHED", "SKIPPED"]),
  externalUrl: optionalText,
});

// 手動投稿した場合の記録(API未連携でも運用できるように)
export async function updatePublication(formData: FormData) {
  const parsed = manualSchema.parse({
    postId: formData.get("postId"),
    channel: formData.get("channel"),
    status: formData.get("status"),
    externalUrl: formData.get("externalUrl") ?? "",
  });
  await prisma.channelPublication.upsert({
    where: { postId_channel: { postId: parsed.postId, channel: parsed.channel } },
    create: {
      postId: parsed.postId,
      channel: parsed.channel,
      status: parsed.status,
      externalUrl: parsed.externalUrl,
      publishedAt: parsed.status === "PUBLISHED" ? new Date() : null,
    },
    update: {
      status: parsed.status,
      externalUrl: parsed.externalUrl,
      error: null,
      publishedAt: parsed.status === "PUBLISHED" ? new Date() : null,
    },
  });
  revalidateAll(parsed.postId);
}

// API経由で各チャネルへ投稿(ブログはWordPressに下書き作成)
export async function publishViaApi(formData: FormData) {
  const postId = String(formData.get("postId"));
  const channel = String(formData.get("channel")) as ChannelKey;
  const post = await prisma.activityPost.findUniqueOrThrow({ where: { id: postId } });

  let result: { id: string; url: string | null };
  let status = "PUBLISHED";

  try {
    if (channel === "INSTAGRAM" || channel === "FACEBOOK") {
      const meta = await prisma.metaConnection.findFirst();
      if (!meta?.pageId || !meta.pageToken) {
        throw new Error("Facebook / Instagram が未連携です。SNS連携設定から連携してください。");
      }
      if (channel === "FACEBOOK") {
        result = await publishToFacebookPage({
          pageId: meta.pageId,
          pageToken: meta.pageToken,
          message: post.fbBody ?? post.summary,
          imageUrl: post.imageUrl,
        });
      } else {
        if (!meta.igUserId) throw new Error("Instagramプロアカウントが紐づいていません。");
        if (!post.imageUrl) throw new Error("Instagram投稿には画像の公開URLが必要です。");
        result = await publishToInstagram({
          igUserId: meta.igUserId,
          pageToken: meta.pageToken,
          caption: post.igCaption ?? post.summary,
          imageUrl: post.imageUrl,
        });
      }
    } else {
      if (!wordpressConfig().isConfigured) {
        throw new Error("WordPressが未設定です。.env に WP_SITE_URL などを設定してください。");
      }
      result = await createWordpressDraft({
        title: post.blogTitle ?? post.title,
        content: post.blogBody ?? post.summary,
      });
      status = "READY"; // WordPress上で最終確認して公開する
    }

    await prisma.channelPublication.upsert({
      where: { postId_channel: { postId, channel } },
      create: {
        postId,
        channel,
        status,
        externalId: result.id,
        externalUrl: result.url,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
      update: {
        status,
        externalId: result.id,
        externalUrl: result.url,
        error: null,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
    });
  } catch (err) {
    await prisma.channelPublication.upsert({
      where: { postId_channel: { postId, channel } },
      create: { postId, channel, error: (err as Error).message },
      update: { error: (err as Error).message },
    });
  }

  revalidateAll(postId);
}
