import type { ReactNode } from "react"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"
import { AuthProvider } from "@/contexts/AuthContext"
import { ConfigProvider } from "@/contexts/ConfigContext"
import { LoginModal } from "@/components/auth/LoginModal"
import { RegisterModal } from "@/components/auth/RegisterModal"
import { Toaster } from "@/components/ui/sonner"
import { FaviconHead } from "@/components/layout/FaviconHead"
import { ScrollToTop } from "@/components/common/ScrollToTop"
import { routing } from "@/i18n/routing"

/** 静态导出所有支持的语言。 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

/** 生成元数据 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: "Metadata" })
  return {
    title: t("title"),
    description: t("description"),
  }
}

/** 语言布局 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const messages = await getMessages()

  return (
    <NextIntlClientProvider messages={messages}>
      <AuthProvider>
        <ConfigProvider>
          <FaviconHead />
          {children}
          <LoginModal />
          <RegisterModal />
          <Toaster />
          <ScrollToTop />
        </ConfigProvider>
      </AuthProvider>
    </NextIntlClientProvider>
  )
}
