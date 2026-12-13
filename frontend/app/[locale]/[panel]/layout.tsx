import { SidebarShell } from "@/components/layout/SidebarShell"
import { AdminSidebar } from "@/components/layout/AdminSidebar"
import { UserSidebar } from "@/components/layout/UserSidebar"
import { PanelGuard } from "@/components/layout/PanelGuard"
import { PanelConfigProvider } from "@/contexts/PanelConfigContext"

/** 静态导出 admin 和 portal 两套面板页面。 */
export function generateStaticParams() {
  return [{ panel: "admin" }, { panel: "portal" }]
}

/** 统一面板布局 */
export default async function PanelLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ panel: string }>
}) {
  const { panel } = await params

  const isAdmin = panel === "admin"

  return (
    <PanelConfigProvider>
      <PanelGuard panel={panel}>
        <SidebarShell
          sidebar={isAdmin ? <AdminSidebar /> : <UserSidebar />}
          sidebarClass={isAdmin ? "bg-gray-900 text-gray-300" : "bg-gray-50"}
        >
          {children}
        </SidebarShell>
      </PanelGuard>
    </PanelConfigProvider>
  )
}
