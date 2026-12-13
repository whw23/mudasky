"use client"

import { useTranslations } from "next-intl"
import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

export default function RequirementsDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <ArticleDetailPage
          articleId={id}
          backPath="/requirements"
          bannerTitle={p("requirements")}
          bannerSubtitle={p("requirementsSubtitle")}
        />
      )}
    </StaticDetailRoute>
  )
}
