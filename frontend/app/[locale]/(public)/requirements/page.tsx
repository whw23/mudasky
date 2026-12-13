"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 申请条件页面 */
export default function RequirementsPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="requirements" title={p("requirements")} subtitle={p("requirementsSubtitle")} />
      <PageBlocksRenderer pageSlug="requirements" />
    </>
  )
}
