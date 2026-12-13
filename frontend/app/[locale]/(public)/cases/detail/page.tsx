"use client"

import { CaseDetail } from "@/components/public/CaseDetail"
import { StaticDetailRoute } from "@/components/common/StaticDetailRoute"

/** 静态案例详情入口。 */
export default function CaseDetailPage() {
  return <StaticDetailRoute>{(id) => <CaseDetail caseId={id} />}</StaticDetailRoute>
}
