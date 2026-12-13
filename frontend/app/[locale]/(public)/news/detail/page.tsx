"use client"

import { useTranslations } from "next-intl"
import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

export default function NewsDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <ArticleDetailPage
          articleId={id}
          backPath="/news"
          bannerTitle={p("articleDetail")}
          bannerSubtitle={p("newsSubtitle")}
        />
      )}
    </StaticDetailRoute>
  )
}
