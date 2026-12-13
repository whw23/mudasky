"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 成功案例页面 */
export default function CasesPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="cases" title={p("cases")} subtitle={p("casesSubtitle")} />
      <PageBlocksRenderer pageSlug="cases" />
    </>
  )
}
