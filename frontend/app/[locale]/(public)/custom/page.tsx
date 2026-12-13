"use client"

import { useLocale } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"
import { useConfig } from "@/contexts/ConfigContext"
import { getLocalizedValue } from "@/lib/i18n-config"

function CustomPageContent({ slug }: { slug: string }) {
  const locale = useLocale()
  const { navConfig } = useConfig()
  const navItem = navConfig.custom_items.find((item) => item.slug === slug)
  const title = navItem ? getLocalizedValue(navItem.name, locale) || slug : slug
  const subtitle = navItem && typeof navItem.name === "object"
    ? navItem.name.en || ""
    : ""

  return (
    <>
      <PageBanner pageKey={slug} title={title} subtitle={subtitle} />
      <PageBlocksRenderer pageSlug={slug} />
    </>
  )
}

/** 自定义导航页面，slug 通过 query 参数传递以支持纯静态导出。 */
export default function CustomPage() {
  return (
    <StaticDetailRoute param="slug">
      {(slug) => <CustomPageContent slug={slug} />}
    </StaticDetailRoute>
  )
}
