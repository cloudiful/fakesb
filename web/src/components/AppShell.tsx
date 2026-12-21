import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AppShell as CloudifulShell, type NavItem } from '@cloudiful/ui'
import { Button } from '@cloudiful/ui/controls'
import {
  FileCode2,
  History,
  LayoutDashboard,
  Languages,
  Server,
  Workflow,
} from 'lucide-react'
import { useTranslation } from '../i18n'

export function AppShell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale } = useTranslation()
  const { pathname } = useLocation()

  const items: NavItem[] = [
    {
      key: 'dashboard',
      label: t('app.dashboard'),
      href: '/',
      icon: <LayoutDashboard size={18} />,
    },
    {
      key: 'targets',
      label: t('app.targets'),
      href: '/targets',
      icon: <Server size={18} />,
    },
    {
      key: 'rules',
      label: t('app.rules'),
      href: '/rules',
      icon: <Workflow size={18} />,
    },
    {
      key: 'templates',
      label: t('app.templates'),
      href: '/templates',
      icon: <FileCode2 size={18} />,
    },
    {
      key: 'logs',
      label: t('app.logs'),
      href: '/logs',
      icon: <History size={18} />,
      match: 'prefix',
    },
  ]

  return (
    <CloudifulShell
      items={items}
      pathname={pathname}
      brand={t('app.title')}
      brandHref="/"
      locale={locale}
      header={
        <Button
          variant="ghost"
          aria-label={locale}
          onClick={() => setLocale(locale === 'zh-CN' ? 'en' : 'zh-CN')}
        >
          <Languages size={18} aria-hidden />
        </Button>
      }
      renderLink={(item, children, props) => (
        <Link {...props} to={item.href}>
          {children}
        </Link>
      )}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </CloudifulShell>
  )
}
