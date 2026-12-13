"use client"

import { useTranslations } from "next-intl"
import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

export default function StudyAbroadDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <ArticleDetailPage
          articleId={id}
          backPath="/study-abroad"
          bannerTitle={p("studyAbroad")}
          bannerSubtitle={p("studyAbroadSubtitle")}
        />
      )}
    </StaticDetailRoute>
  )
}
