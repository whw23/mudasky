"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 签证办理页面 */
export default function VisaPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="visa" title={p("visa")} subtitle={p("visaSubtitle")} />
      <PageBlocksRenderer pageSlug="visa" />
    </>
  )
}
