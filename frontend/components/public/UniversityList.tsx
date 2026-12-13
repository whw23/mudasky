"use client"

/**
 * 院校列表组件。
 * 从后端获取院校数据，支持搜索筛选和分页。
 * 支持双栏布局（左侧筛选 + 右侧内容）和 editable 模式。
 */

import { useCallback, useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import {
  MapPin,
  Building2,
  Loader2,
  SearchX,
  Award,
  Star,
} from "lucide-react"
import { toast } from "sonner"
import { Link } from "@/i18n/navigation"
import { Pagination } from "@/components/common/Pagination"
import { UniversitySearch } from "@/components/public/UniversitySearch"
import { EditableOverlay } from "@/components/admin/EditableOverlay"
import api from "@/lib/api"
import { imageUrl } from "@/lib/image"
import type { University, PaginatedResponse } from "@/types"

const PAGE_SIZE = 12

interface UniversityListProps {
  editable?: boolean
  onEdit?: (university: University) => void
  onAdd?: () => void
  onDelete?: (university: University) => void
  onManageDisciplines?: () => void
}

/** 院校列表（含搜索筛选） */
export function UniversityList({ editable = false, onEdit, onAdd, onDelete, onManageDisciplines }: UniversityListProps) {
  const t = useTranslations("Universities")

  const [universities, setUniversities] = useState<University[]>([])
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [countries, setCountries] = useState<string[]>([])

  const [filters, setFilters] = useState({
    search: "",
    country: "",
    province: "",
    city: "",
    disciplineCategoryId: "",
    disciplineId: "",
  })

  /** 获取国家列表 */
  useEffect(() => {
    api
      .get<string[]>("/public/universities/countries")
      .then(({ data }) => setCountries(data))
      .catch(() => setCountries([]))
  }, [])

  /** 获取院校列表 */
  const fetchUniversities = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = {
        page,
        page_size: PAGE_SIZE,
      }
      if (filters.search) params.search = filters.search
      if (filters.country) params.country = filters.country
      if (filters.city) params.city = filters.city
      if (filters.disciplineCategoryId) params.discipline_category_id = filters.disciplineCategoryId
      if (filters.disciplineId) params.discipline_id = filters.disciplineId

      const url = editable
        ? "/admin/web-settings/universities/list"
        : "/public/universities/list"
      const { data } = await api.get<PaginatedResponse<University>>(
        url,
        { params },
      )
      setUniversities(data.items)
      setTotal(data.total)
      setTotalPages(data.total_pages)
    } catch {
      setUniversities([])
      setTotal(0)
      setTotalPages(1)
    } finally {
      setLoading(false)
    }
  }, [page, filters, editable])

  useEffect(() => {
    fetchUniversities()
  }, [fetchUniversities])

  /** 切换精选 */
  async function handleToggleFeatured(uni: University) {
    try {
      await api.post("/admin/web-settings/universities/list/detail/edit", {
        university_id: uni.id,
        is_featured: !uni.is_featured,
      })
      toast.success(uni.is_featured ? "已取消精选" : "已设为精选")
      fetchUniversities()
    } catch {
      toast.error("操作失败")
    }
  }

  /** 筛选变更时重置到第一页 */
  const handleFilterChange = (newFilters: {
    search: string
    country: string
    province: string
    city: string
    disciplineCategoryId: string
    disciplineId: string
  }) => {
    setFilters(newFilters)
    setPage(1)
  }

  return (
    <div className="flex gap-6">
      {/* 左侧筛选栏 */}
      <aside className="hidden md:block w-60 shrink-0">
        <UniversitySearch
          countries={countries}
          onFilterChange={handleFilterChange}
          editable={editable}
          onManageDisciplines={onManageDisciplines}
        />
      </aside>

      {/* 右侧内容区 */}
      <div className="flex-1 space-y-6">
        {/* 总数 */}
        {!loading && total > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("totalCount", { count: total })}
          </p>
        )}

        {/* 加载状态 */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">{t("loading")}</span>
          </div>
        ) : universities.length === 0 && !onAdd ? (
          /* 空状态 */
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <SearchX className="size-12 text-muted-foreground/50" />
            <p className="mt-4 text-lg font-medium text-muted-foreground">
              {t("noResults")}
            </p>
            <p className="mt-1 text-sm text-muted-foreground/70">
              {t("noResultsHint")}
            </p>
          </div>
        ) : (
          /* 院校卡片网格 */
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {universities.map((uni) => {
              const latestRanking = uni.qs_rankings?.sort((a: any, b: any) => b.year - a.year)[0]
              const displayDisciplines = (uni.disciplines || []).slice(0, 3)

              const cardContent = (
                <>
                  {/* Logo */}
                  <div className="flex size-16 items-center justify-center rounded-lg bg-gray-100">
                    {uni.logo_image_id ? (
                      <img
                        src={imageUrl(uni.logo_image_id, "thumb")}
                        alt={uni.name}
                        className="size-12 object-contain"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <Building2 className="size-8 text-gray-400 transition-colors group-hover:text-primary" />
                    )}
                  </div>

                  {/* 院校名称 */}
                  <h4 className="mt-4 text-lg font-bold transition-colors group-hover:text-primary">
                    {uni.name}
                  </h4>
                  {uni.name_en && (
                    <p className="text-xs text-muted-foreground">{uni.name_en}</p>
                  )}

                  {/* 地理位置 */}
                  <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-4" />
                    {uni.city}, {uni.country}
                  </div>

                  {/* QS排名徽章 */}
                  {latestRanking && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                      <Award className="size-3" />
                      QS {latestRanking.year} #{latestRanking.ranking}
                    </div>
                  )}

                  {/* 学科标签 */}
                  {displayDisciplines.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {displayDisciplines.map((d: any) => (
                        <span
                          key={d.id}
                          className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted-foreground"
                        >
                          {d.name}
                        </span>
                      ))}
                      {(uni.disciplines || []).length > 3 && (
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-muted-foreground">
                          +{(uni.disciplines || []).length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* 简介 */}
                  {uni.description && (
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {uni.description.replace(/<[^>]*>/g, "")}
                    </p>
                  )}
                </>
              )

              if (editable && onEdit) {
                const featuredAction = (
                  <button
                    className={`pointer-events-auto rounded-full p-1.5 shadow-sm transition-colors ${
                      uni.is_featured
                        ? "bg-yellow-400 text-white hover:bg-yellow-500"
                        : "bg-white text-muted-foreground hover:bg-gray-100 hover:text-yellow-500"
                    }`}
                    onClick={(e) => { e.stopPropagation(); handleToggleFeatured(uni) }}
                    title={uni.is_featured ? "取消精选" : "设为精选"}
                  >
                    <Star className={`size-3.5 ${uni.is_featured ? "fill-current" : ""}`} />
                  </button>
                )

                return (
                  <EditableOverlay
                    key={uni.id}
                    onClick={() => onEdit(uni)}
                    onDelete={onDelete ? () => onDelete(uni) : undefined}
                    actions={featuredAction}
                    label={`编辑 ${uni.name}`}
                    className="h-full"
                  >
                    <div className="group h-full rounded-lg border bg-white p-6 transition-all hover:-translate-y-1 hover:shadow-md">
                      {cardContent}
                    </div>
                  </EditableOverlay>
                )
              }

              // 普通模式：Link
              return (
                <Link
                  key={uni.id}
                  href={`/universities/detail?id=${uni.id}`}
                  className="group h-full rounded-lg border bg-white p-6 transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  {cardContent}
                </Link>
              )
            })}
            {onAdd && (
              <button onClick={onAdd} className="group rounded-lg border-2 border-dashed border-gray-300 bg-white p-6 opacity-50 transition-all hover:border-primary hover:opacity-80">
                <div className="flex size-16 items-center justify-center rounded-lg bg-gray-100">
                  <Building2 className="size-8 text-gray-400" />
                </div>
                <h4 className="mt-4 text-lg font-bold text-muted-foreground">添加院校</h4>
                <p className="text-xs text-muted-foreground">University Name</p>
                <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="size-4" />
                  城市, 国家
                </div>
              </button>
            )}
          </div>
        )}

        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center">
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>
    </div>
  )
}
