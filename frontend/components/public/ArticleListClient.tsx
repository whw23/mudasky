"use client"

/**
 * 文章列表客户端组件。
 * 从 API 获取文章数据，支持分类筛选和分页。
 * editable 模式下文章卡片可点击编辑。
 */

import { useEffect, useState, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { Pin, PinOff } from "lucide-react"
import { toast } from "sonner"
import { Link } from "@/i18n/navigation"
import api from "@/lib/api"
import { imageVariantUrl } from "@/lib/image"
import { EditableOverlay } from "@/components/admin/EditableOverlay"

/** 分类颜色映射 */
const CAT_COLORS: Record<number, string> = {
  0: "bg-blue-100 text-blue-700",
  1: "bg-green-100 text-green-700",
  2: "bg-amber-100 text-amber-700",
  3: "bg-purple-100 text-purple-700",
  4: "bg-rose-100 text-rose-700",
}

/** 每页文章数 */
const PAGE_SIZE = 10

interface Category {
  id: string
  name: string
  slug: string
}

interface Article {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string
  cover_image: string | null
  category_id: string
  status: string
  is_pinned: boolean
  published_at: string | null
  created_at: string
}

interface ArticleListClientProps {
  categorySlug?: string
  editable?: boolean
  onEdit?: (article: Article) => void
  onDelete?: (article: Article) => void
  onRefresh?: () => void
}

/** 文章列表客户端组件 */
export function ArticleListClient({
  categorySlug,
  editable,
  onEdit,
  onDelete,
}: ArticleListClientProps) {
  const t = useTranslations("News")
  const pg = useTranslations("Pagination")
  const searchParams = useSearchParams()

  const [categories, setCategories] = useState<Category[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [categoryReady, setCategoryReady] = useState(!categorySlug)

  /* 从 URL 读取初始值 */
  const [activeCategoryId, setActiveCategoryId] = useState<string | undefined>(
    () => searchParams.get("category") ?? undefined,
  )
  const [currentPage, setCurrentPage] = useState(
    () => Number(searchParams.get("page")) || 1,
  )

  /** 获取分类列表 */
  useEffect(() => {
    const url = editable
      ? "/admin/web-settings/categories/list"
      : "/public/content/categories"
    api
      .get<Category[]>(url)
      .then(({ data }) => {
        setCategories(data ?? [])
        if (categorySlug) {
          const cat = (data ?? []).find((c) => c.slug === categorySlug)
          if (cat) setActiveCategoryId(cat.id)
        }
        setCategoryReady(true)
      })
      .catch(() => {
        setCategories([])
        setCategoryReady(true)
      })
  }, [editable, categorySlug])

  /** 获取文章列表（等分类解析完再请求） */
  const fetchArticles = useCallback(async () => {
    if (!categoryReady) return
    setLoading(true)
    try {
      const url = editable
        ? "/admin/web-settings/articles/list"
        : "/public/content/articles"
      const params: Record<string, string | number> = {
        page: currentPage,
        page_size: PAGE_SIZE,
      }
      if (activeCategoryId) params.category_id = activeCategoryId
      const { data } = await api.get(url, { params })
      setArticles(data.items ?? [])
      setTotalPages(data.total_pages ?? 0)
    } catch {
      setArticles([])
      setTotalPages(0)
    } finally {
      setLoading(false)
    }
  }, [editable, activeCategoryId, currentPage, categoryReady])

  useEffect(() => {
    fetchArticles()
  }, [fetchArticles])

  /** 根据分类 ID 获取分类信息 */
  function getCategory(catId: string): Category | undefined {
    return categories.find((c) => c.id === catId)
  }

  /** 根据分类 ID 获取名称 */
  function getCategoryName(catId: string): string {
    return getCategory(catId)?.name ?? ""
  }

  /** 根据分类 ID 获取颜色 */
  function getCategoryColor(catId: string): string {
    const idx = categories.findIndex((c) => c.id === catId)
    return CAT_COLORS[idx % 5] ?? "bg-gray-100 text-gray-700"
  }

  /** 切换置顶 */
  async function handleTogglePin(article: Article) {
    try {
      await api.post("/admin/web-settings/articles/list/detail/edit", {
        article_id: article.id,
        is_pinned: !article.is_pinned,
      })
      toast.success(article.is_pinned ? "已取消置顶" : "已置顶")
      fetchArticles()
    } catch {
      toast.error("操作失败")
    }
  }

  /** 切换发布状态 */
  async function handleTogglePublish(article: Article) {
    const newStatus = article.status === "published" ? "draft" : "published"
    try {
      await api.post("/admin/web-settings/articles/list/detail/edit", {
        article_id: article.id,
        status: newStatus,
      })
      toast.success(newStatus === "published" ? "已发布" : "已转为草稿")
      fetchArticles()
    } catch {
      toast.error("操作失败")
    }
  }

  /** 切换分类 */
  function handleCategoryChange(catId?: string) {
    setActiveCategoryId(catId)
    setCurrentPage(1)
  }

  return (
    <>
      {/* 分类筛选（仅在未指定 categorySlug 时显示） */}
      {!categorySlug && categories.length > 0 && (
        <CategoryTabs
          categories={categories}
          activeCategoryId={activeCategoryId}
          allLabel={t("all")}
          onChange={handleCategoryChange}
        />
      )}

      {/* 文章列表 */}
      {loading ? (
        <div className="mt-4 text-center text-muted-foreground">加载中...</div>
      ) : articles.length > 0 ? (
        <div className="mt-4 space-y-4">
          {articles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              categoryName={getCategoryName(article.category_id)}
              categorySlug={getCategory(article.category_id)?.slug ?? "news"}
              categoryColor={getCategoryColor(article.category_id)}
              readMoreLabel={t("readMore")}
              editable={editable}
              onEdit={onEdit}
              onDelete={editable ? onDelete : undefined}
              onTogglePin={editable ? handleTogglePin : undefined}
              onTogglePublish={editable ? handleTogglePublish : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="mt-8 text-center text-muted-foreground">
          {t("noContent")}
        </div>
      )}

      {/* 分页 */}
      {totalPages > 1 && (
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          prevLabel={pg("prev")}
          nextLabel={pg("next")}
          onPageChange={setCurrentPage}
        />
      )}
    </>
  )
}

/* ─── 子组件 ─── */

/** 分类筛选标签 */
function CategoryTabs({
  categories,
  activeCategoryId,
  allLabel,
  onChange,
}: {
  categories: Category[]
  activeCategoryId?: string
  allLabel: string
  onChange: (catId?: string) => void
}) {
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      <button
        className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
          !activeCategoryId
            ? "bg-primary text-white"
            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
        }`}
        onClick={() => onChange(undefined)}
      >
        {allLabel}
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
            activeCategoryId === cat.id
              ? "bg-primary text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
          onClick={() => onChange(cat.id)}
        >
          {cat.name}
        </button>
      ))}
    </div>
  )
}

/** 文章卡片 */
function ArticleCard({
  article,
  categoryName,
  categorySlug,
  categoryColor,
  readMoreLabel,
  editable,
  onEdit,
  onDelete,
  onTogglePin,
  onTogglePublish,
}: {
  article: Article
  categoryName: string
  categorySlug: string
  categoryColor: string
  readMoreLabel: string
  editable?: boolean
  onEdit?: (article: Article) => void
  onDelete?: (article: Article) => void
  onTogglePin?: (article: Article) => void
  onTogglePublish?: (article: Article) => void
}) {
  const inner = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {article.cover_image && (
        <img
          src={imageVariantUrl(article.cover_image, "thumb")}
          alt={article.title}
          className="hidden h-20 w-32 shrink-0 rounded object-cover sm:block"
          loading="lazy"
          decoding="async"
        />
      )}
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-0.5 text-xs font-medium ${categoryColor}`}
          >
            {categoryName}
          </span>
          <span className="text-xs text-muted-foreground">
            {(article.published_at ?? article.created_at).slice(0, 10)}
          </span>
          {editable && article.is_pinned && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              置顶
            </span>
          )}
          {editable && article.status !== "published" && (
            <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
              草稿
            </span>
          )}
        </div>
        <h4 className="mt-2 font-bold transition-colors group-hover:text-primary">
          {article.title}
        </h4>
        {article.excerpt && (
          <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
            {article.excerpt}
          </p>
        )}
      </div>
      {!editable && (
        <span className="shrink-0 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          {readMoreLabel} &rarr;
        </span>
      )}
    </div>
  )

  const cls =
    "group block rounded-lg border bg-white p-6 transition-all hover:border-primary hover:shadow-sm"

  if (editable) {
    const actionButtons = (
      <>
        {onTogglePin && (
          <button
            className={`pointer-events-auto rounded-full p-1.5 shadow-sm transition-colors ${
              article.is_pinned
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-white text-muted-foreground hover:bg-gray-100 hover:text-primary"
            }`}
            onClick={(e) => { e.stopPropagation(); onTogglePin(article) }}
            title={article.is_pinned ? "取消置顶" : "置顶"}
          >
            {article.is_pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
          </button>
        )}
        {onTogglePublish && (
          <button
            className={`pointer-events-auto rounded-full px-2.5 py-1 text-xs font-medium shadow-sm transition-colors ${
              article.status === "published"
                ? "bg-green-500 text-white hover:bg-green-600"
                : "bg-gray-200 text-gray-600 hover:bg-gray-300"
            }`}
            onClick={(e) => { e.stopPropagation(); onTogglePublish(article) }}
            title={article.status === "published" ? "转为草稿" : "发布"}
          >
            {article.status === "published" ? "已发布" : "草稿"}
          </button>
        )}
      </>
    )

    return (
      <EditableOverlay
        onClick={() => onEdit?.(article)}
        onDelete={onDelete ? () => onDelete(article) : undefined}
        actions={actionButtons}
        label={`编辑文章 ${article.title}`}
      >
        <div className={cls}>{inner}</div>
      </EditableOverlay>
    )
  }

  return (
    <Link href={`/${categorySlug}/detail?id=${article.id}`} className={cls}>
      {inner}
    </Link>
  )
}

/** 分页栏 */
function PaginationBar({
  currentPage,
  totalPages,
  prevLabel,
  nextLabel,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  prevLabel: string
  nextLabel: string
  onPageChange: (page: number) => void
}) {
  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      {currentPage > 1 ? (
        <button
          className="rounded-lg border px-4 py-2 text-sm text-muted-foreground hover:bg-gray-50"
          onClick={() => onPageChange(currentPage - 1)}
        >
          {prevLabel}
        </button>
      ) : (
        <span className="rounded-lg border px-4 py-2 text-sm text-muted-foreground opacity-50">
          {prevLabel}
        </span>
      )}

      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
        <button
          key={pageNum}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            pageNum === currentPage
              ? "bg-primary text-white"
              : "border text-muted-foreground hover:bg-gray-50"
          }`}
          onClick={() => onPageChange(pageNum)}
        >
          {pageNum}
        </button>
      ))}

      {currentPage < totalPages ? (
        <button
          className="rounded-lg border px-4 py-2 text-sm text-muted-foreground hover:bg-gray-50"
          onClick={() => onPageChange(currentPage + 1)}
        >
          {nextLabel}
        </button>
      ) : (
        <span className="rounded-lg border px-4 py-2 text-sm text-muted-foreground opacity-50">
          {nextLabel}
        </span>
      )}
    </div>
  )
}
