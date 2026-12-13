/** 公开内容领域共享类型。 */

export interface Category {
  id: string
  name: string
  slug: string
}

export interface Article {
  id: string
  title: string
  slug: string
  content_type: string
  content: string
  file_id: string | null
  excerpt: string
  category_id: string
  published_at: string | null
  created_at: string
  view_count: number
}

export interface PaginatedArticles {
  items: Article[]
  total: number
  page: number
  page_size: number
  total_pages: number
}
