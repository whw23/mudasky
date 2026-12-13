"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 出国留学页面 */
export default function StudyAbroadPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="study-abroad" title={p("studyAbroad")} subtitle={p("studyAbroadSubtitle")} />
      <PageBlocksRenderer pageSlug="study-abroad" />
    </>
  )
}
