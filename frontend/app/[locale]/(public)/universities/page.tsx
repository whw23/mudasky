"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 院校选择页面 */
export default function UniversitiesPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="universities" title={p("universities")} subtitle={p("universitiesSubtitle")} />
      <PageBlocksRenderer pageSlug="universities" />
    </>
  )
}
