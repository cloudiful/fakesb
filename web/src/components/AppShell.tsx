import { createContext, useContext, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  AppShell as CloudifulShell,
  HeaderPath,
  getActiveItem,
  type HeaderPathItem,
  type NavItem,
} from '@cloudiful/ui'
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

const PageActionsContext = createContext<((actions: ReactNode) => void) | null>(
  null,
)

export function usePageActions() {
  const setActions = useContext(PageActionsContext)
  if (!setActions)
    throw new Error('usePageActions must be used inside AppShell')
  return setActions
}

export function AppShell({ children }: { children: ReactNode }) {
  const [pageActions, setPageActions] = useState<ReactNode>(null)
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

  const activeItem = getActiveItem(items, pathname)
  const detailMatch = pathname.match(/^\/logs\/([^/]+)\/?$/)
  const pathItems: HeaderPathItem[] = detailMatch
    ? [
        {
          key: 'logs',
          label: t('app.logs'),
          href: '/logs',
        },
        {
          key: `log-${detailMatch[1]}`,
          label: `#${detailMatch[1]}`,
        },
      ]
    : activeItem
      ? [{ key: activeItem.key, label: activeItem.label }]
      : []

  return (
    <CloudifulShell
      items={items}
      pathname={pathname}
      brand={t('app.title')}
      brandHref="/"
      locale={locale}
      header={
        <>
          <HeaderPath
            label={t('app.breadcrumb')}
            items={pathItems}
            renderLink={(item, children, props) => (
              <Link {...props} to={item.href}>
                {children}
              </Link>
            )}
          />
          <div className="flex shrink-0 items-center gap-2">
            {pageActions}
            <Button
              variant="ghost"
              aria-label={locale}
              onClick={() => setLocale(locale === 'zh-CN' ? 'en' : 'zh-CN')}
            >
              <Languages size={18} aria-hidden />
            </Button>
          </div>
        </>
      }
      renderLink={(item, children, props) => (
        <Link {...props} to={item.href}>
          {children}
        </Link>
      )}
    >
      <PageActionsContext.Provider value={setPageActions}>
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </PageActionsContext.Provider>
    </CloudifulShell>
  )
}
