/** ArticleDetailPage 客户端数据加载与渲染测试。 */

import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}))

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: any) => (
    <a href={href} className={className}>{children}</a>
  ),
}))

vi.mock("@/components/layout/Banner", () => ({
  Banner: ({ title, subtitle }: any) => (
    <div data-testid="banner" data-title={title} data-subtitle={subtitle} />
  ),
}))

vi.mock("@/components/content/ArticleContent", () => ({
  ArticleContent: ({ contentType, content }: any) => (
    <div data-testid="article-content" data-type={contentType}>{content}</div>
  ),
}))

const mockGet = vi.fn()
vi.mock("@/lib/api", () => ({
  default: { get: (...args: any[]) => mockGet(...args) },
}))

import { ArticleDetailPage } from "@/components/content/ArticleDetailPage"

const baseArticle = {
  id: "art-1",
  title: "留学申请攻略",
  content_type: "html",
  content: "<p>文章正文</p>",
  file_id: null,
  excerpt: "这是摘要",
  category_id: "cat-1",
  published_at: "2024-06-15T10:00:00",
  created_at: "2024-06-10T08:00:00",
}

const baseCategories = [
  { id: "cat-1", name: "新闻" },
  { id: "cat-2", name: "留学" },
]

const baseProps = {
  articleId: "art-1",
  backPath: "/news",
  bannerTitle: "新闻中心",
  bannerSubtitle: "News Center",
}

function mockApi(article: any = baseArticle) {
  mockGet.mockImplementation((url: string) => {
    if (url.startsWith("/public/content/article/")) {
      return Promise.resolve({ data: article })
    }
    return Promise.resolve({ data: baseCategories })
  })
}

describe("ArticleDetailPage", () => {
  beforeEach(() => {
    mockGet.mockReset()
    mockApi()
  })

  it("渲染 Banner 标题和副标题", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    await screen.findByText("留学申请攻略")
    const banner = screen.getByTestId("banner")
    expect(banner).toHaveAttribute("data-title", "新闻中心")
    expect(banner).toHaveAttribute("data-subtitle", "News Center")
  })

  it("渲染返回链接", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    await screen.findByText("留学申请攻略")
    const backLinks = screen.getAllByText("backToList")
    expect(backLinks).toHaveLength(2)
    expect(backLinks[0].closest("a")).toHaveAttribute("href", "/news")
  })

  it("渲染文章标题", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("留学申请攻略")).toBeInTheDocument()
  })

  it("渲染分类标签", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("新闻")).toBeInTheDocument()
  })

  it("优先显示 published_at 日期", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("2024-06-15")).toBeInTheDocument()
  })

  it("无 published_at 时显示 created_at 日期", async () => {
    mockApi({ ...baseArticle, published_at: null })
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("2024-06-10")).toBeInTheDocument()
  })

  it("渲染摘要", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("这是摘要")).toBeInTheDocument()
  })

  it("无摘要时不渲染摘要段落", async () => {
    mockApi({ ...baseArticle, excerpt: "" })
    render(<ArticleDetailPage {...baseProps} />)
    await screen.findByText("留学申请攻略")
    expect(screen.queryByText("这是摘要")).not.toBeInTheDocument()
  })

  it("渲染 ArticleContent 组件", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    const content = await screen.findByTestId("article-content")
    expect(content).toHaveAttribute("data-type", "html")
  })

  it("文章不存在时显示空状态", async () => {
    mockGet.mockRejectedValue(new Error("not found"))
    render(<ArticleDetailPage {...baseProps} />)
    expect(await screen.findByText("noContent")).toBeInTheDocument()
  })

  it("分类不匹配时不渲染分类标签", async () => {
    mockApi({ ...baseArticle, category_id: "cat-unknown" })
    render(<ArticleDetailPage {...baseProps} />)
    await screen.findByText("留学申请攻略")
    expect(screen.queryByText("新闻")).not.toBeInTheDocument()
    expect(screen.queryByText("留学")).not.toBeInTheDocument()
  })

  it("底部也渲染返回链接", async () => {
    render(<ArticleDetailPage {...baseProps} />)
    await screen.findByText("留学申请攻略")
    const backLinks = screen.getAllByText("backToList")
    expect(backLinks[1].closest("a")).toHaveAttribute("href", "/news")
  })
})
