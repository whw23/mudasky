"use client"

import { useTranslations } from "next-intl"
import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

export default function VisaDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <ArticleDetailPage
          articleId={id}
          backPath="/visa"
          bannerTitle={p("visa")}
          bannerSubtitle={p("visaSubtitle")}
        />
      )}
    </StaticDetailRoute>
  )
}
