"use client"

import { useTranslations } from "next-intl"
import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

export default function LifeDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <ArticleDetailPage
          articleId={id}
          backPath="/life"
          bannerTitle={p("life")}
          bannerSubtitle={p("lifeSubtitle")}
        />
      )}
    </StaticDetailRoute>
  )
}
