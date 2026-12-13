"use client"

/** 成功案例详情，浏览器动态加载，支持静态站点托管。 */

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileText,
  GraduationCap,
  Quote,
} from "lucide-react"
import { PageBanner } from "@/components/layout/PageBanner"
import { ConsultButton } from "@/components/common/ConsultButton"
import { Link } from "@/i18n/navigation"
import api from "@/lib/api"
import { imageUrl } from "@/lib/image"

interface CaseDetailData {
  student_name: string
  university: string
  program: string
  year: number | null
  testimonial: string | null
  avatar_image_id: string | null
  offer_image_id: string | null
  related_university?: { id: string } | null
}

export function CaseDetail({ caseId }: { caseId: string }) {
  const p = useTranslations("Pages")
  const t = useTranslations("Cases")
  const [caseData, setCaseData] = useState<CaseDetailData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api.get<CaseDetailData>(`/public/cases/detail/${caseId}`)
      .then(({ data }) => { if (active) setCaseData(data) })
      .catch(() => { if (active) setCaseData(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [caseId])

  return (
    <>
      <PageBanner pageKey="cases" title={t("detailTitle")} subtitle={p("casesSubtitle")} />
      <div className="mx-auto max-w-4xl px-4 py-10 md:py-16">
        <Link
          href="/cases"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToList")}
        </Link>

        {loading ? (
          <p className="mt-8 text-muted-foreground">Loading...</p>
        ) : !caseData ? (
          <p className="mt-8 text-muted-foreground">{t("noContent")}</p>
        ) : (
          <>
            <div className="mt-8 rounded-xl border bg-white p-8">
              <div className="flex items-center gap-4">
                {caseData.avatar_image_id ? (
                  <img
                    src={imageUrl(caseData.avatar_image_id, "thumb")}
                    alt={caseData.student_name}
                    className="h-16 w-16 rounded-full object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                    <GraduationCap className="h-8 w-8 text-primary" />
                  </div>
                )}
                <div>
                  <h1 className="text-2xl font-bold">{caseData.student_name}</h1>
                  <p className="text-sm text-muted-foreground">
                    {t("year")}: {caseData.year}
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-lg bg-gray-50 p-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {t("admittedTo")}
                    </p>
                    {caseData.related_university ? (
                      <Link
                        href={`/universities/detail?id=${caseData.related_university.id}`}
                        className="mt-1 inline-flex items-center gap-1 text-lg font-bold text-primary transition-colors hover:text-primary/80"
                      >
                        {caseData.university}
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    ) : (
                      <p className="mt-1 text-lg font-bold text-primary">{caseData.university}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {t("major")}
                    </p>
                    <p className="mt-1 text-lg font-bold">{caseData.program}</p>
                  </div>
                </div>
              </div>

              {caseData.offer_image_id && (
                <div className="mt-6">
                  <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                    <FileText className="mr-1 inline-block h-4 w-4" />
                    录取通知书
                  </h2>
                  <a
                    href={imageUrl(caseData.offer_image_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block overflow-hidden rounded-lg border transition-all hover:shadow-lg"
                  >
                    <img
                      src={imageUrl(caseData.offer_image_id, "card")}
                      alt="录取通知书"
                      className="w-full object-contain"
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                </div>
              )}

              {caseData.testimonial && (
                <div className="mt-6">
                  <h2 className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
                    {t("testimonialTitle")}
                  </h2>
                  <div className="mt-3 flex gap-3 rounded-lg border-l-4 border-primary/30 bg-gray-50 p-5">
                    <Quote className="mt-0.5 h-5 w-5 shrink-0 text-primary/40" />
                    <p className="italic leading-relaxed text-muted-foreground">
                      {caseData.testimonial}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-10 text-center">
              <p className="text-muted-foreground">{t("ctaDesc")}</p>
              <ConsultButton className="mt-4 inline-flex items-center gap-2 rounded-lg border-2 border-primary bg-white px-8 py-3 font-medium text-primary transition-colors hover:bg-primary hover:text-white">
                {t("ctaButton")} <ArrowRight className="h-4 w-4" />
              </ConsultButton>
            </div>

            <div className="mt-12 border-t pt-6">
              <Link
                href="/cases"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("backToList")}
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  )
}
