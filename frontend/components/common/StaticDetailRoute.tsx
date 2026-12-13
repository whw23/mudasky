"use client"

/** 静态导出详情页的 query 参数边界。 */

import { Suspense, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"

interface StaticDetailRouteProps {
  param?: string
  children: (value: string) => ReactNode
}

function QueryParamContent({ param = "id", children }: StaticDetailRouteProps) {
  const value = useSearchParams().get(param)
  return value ? <>{children(value)}</> : null
}

/** 将 useSearchParams 包在 Suspense 中，兼容 Next.js 静态预渲染。 */
export function StaticDetailRoute(props: StaticDetailRouteProps) {
  return (
    <Suspense fallback={null}>
      <QueryParamContent {...props} />
    </Suspense>
  )
}
