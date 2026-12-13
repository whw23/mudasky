"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 关于我们页面 */
export default function AboutPage() {
  const p = useTranslations("Pages")
  return (
    <>
      <PageBanner pageKey="about" title={p("about")} subtitle={p("aboutSubtitle")} />
      <PageBlocksRenderer pageSlug="about" />
    </>
  )
}
