"use client"

/**
 * 文章详情页共享组件。
 * 静态站点在浏览器中加载文章与分类，内容更新无需重新构建。
 */

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowLeft } from "lucide-react"
import { Banner } from "@/components/layout/Banner"
import { Link } from "@/i18n/navigation"
import { ArticleContent } from "@/components/content/ArticleContent"
import api from "@/lib/api"

interface Category {
  id: string
  name: string
}

interface Article {
  id: string
  title: string
  content_type: string
  content: string
  file_id: string | null
  excerpt: string
  category_id: string
  published_at: string | null
  created_at: string
}

interface ArticleDetailPageProps {
  articleId: string
  backPath: string
  bannerTitle: string
  bannerSubtitle: string
}

/** 文章详情页共享组件。 */
export function ArticleDetailPage({
  articleId,
  backPath,
  bannerTitle,
  bannerSubtitle,
}: ArticleDetailPageProps) {
  const t = useTranslations("News")
  const tCommon = useTranslations("Universities")
  const [article, setArticle] = useState<Article | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      api.get<Article>(`/public/content/article/${articleId}`),
      api.get<Category[]>("/public/content/categories"),
    ])
      .then(([articleRes, categoryRes]) => {
        if (!active) return
        setArticle(articleRes.data)
        setCategories(categoryRes.data ?? [])
      })
      .catch(() => {
        if (active) setArticle(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [articleId])

  const category = article
    ? categories.find((item) => item.id === article.category_id)
    : undefined

  return (
    <>
      <Banner title={bannerTitle} subtitle={bannerSubtitle} />
      <article className="mx-auto max-w-7xl px-4 py-10 md:py-16">
        <Link
          href={backPath}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToList")}
        </Link>

        {loading ? (
          <p className="mt-8 text-muted-foreground">{tCommon("loading")}</p>
        ) : !article ? (
          <p className="mt-8 text-muted-foreground">{t("noContent")}</p>
        ) : (
          <>
            <div className="mt-6">
              <div className="flex flex-wrap items-center gap-3">
                {category && (
                  <span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-medium text-primary">
                    {category.name}
                  </span>
                )}
                <span className="text-sm text-muted-foreground">
                  {(article.published_at ?? article.created_at).slice(0, 10)}
                </span>
              </div>
              <h1 className="mt-4 text-2xl font-bold leading-tight md:text-3xl">
                {article.title}
              </h1>
              {article.excerpt && (
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  {article.excerpt}
                </p>
              )}
            </div>

            <div className="my-8 h-px bg-border" />
            <ArticleContent
              contentType={article.content_type ?? "html"}
              content={article.content}
              fileId={article.file_id ?? null}
            />

            <div className="mt-12 border-t pt-6">
              <Link
                href={backPath}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary/80"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("backToList")}
              </Link>
            </div>
          </>
        )}
      </article>
    </>
  )
}
