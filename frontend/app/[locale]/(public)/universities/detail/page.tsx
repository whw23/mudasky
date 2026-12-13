"use client"

import { useTranslations } from "next-intl"
import { PageBanner } from "@/components/layout/PageBanner"
import { UniversityDetail } from "@/components/public/UniversityDetail"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

/** 静态院校详情入口。 */
export default function UniversityDetailPage() {
  const p = useTranslations("Pages")
  return (
    <StaticDetailRoute>
      {(id) => (
        <>
          <PageBanner
            pageKey="universities"
            title={p("universities")}
            subtitle={p("universitiesSubtitle")}
          />
          <section className="mx-auto max-w-7xl px-4 py-10 md:py-16">
            <UniversityDetail universityId={id} />
          </section>
        </>
      )}
    </StaticDetailRoute>
  )
}
