"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 留学生活页面 */
export default function LifePage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="life" title={p("life")} subtitle={p("lifeSubtitle")} />
      <PageBlocksRenderer pageSlug="life" />
    </>
  )
}
