"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 新闻政策页面 */
export default function NewsPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="news" title={p("news")} subtitle={p("newsSubtitle")} />
      <PageBlocksRenderer pageSlug="news" />
    </>
  )
}
