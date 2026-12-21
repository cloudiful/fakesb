import { Link } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { FileCode2, History, Server, Workflow } from 'lucide-react'
import { ErrorState } from '@cloudiful/ui/feedback'
import { Skeleton } from '@cloudiful/ui/controls'
import {
  listLogsOptions,
  listRulesOptions,
  listTargetsOptions,
  listTemplatesOptions,
} from '../generated/openapi/@tanstack/react-query.gen'
import { useTranslation } from '../i18n'
import { PageHeader } from '../components/PageHeader'
import '../api/client'

export function OverviewPage() {
  const { t } = useTranslation()
  const results = useQueries({
    queries: [
      listTargetsOptions({ query: { limit: 1 } }),
      listRulesOptions({ query: { limit: 1 } }),
      listTemplatesOptions({ query: { limit: 1 } }),
      listLogsOptions({ query: { limit: 1 } }),
    ],
  })
  const pending = results.some((result) => result.isPending)
  const hasError = results.some((result) => result.isError)

  const cards = [
    {
      label: t('app.targets'),
      value: results[0].data?.total ?? 0,
      to: '/targets',
      Icon: Server,
    },
    {
      label: t('app.rules'),
      value: results[1].data?.total ?? 0,
      to: '/rules',
      Icon: Workflow,
    },
    {
      label: t('app.templates'),
      value: results[2].data?.total ?? 0,
      to: '/templates',
      Icon: FileCode2,
    },
    {
      label: t('app.logs'),
      value: results[3].data?.total ?? 0,
      to: '/logs',
      Icon: History,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader title={t('app.dashboard')} />
      {hasError ? (
        <ErrorState>{t('app.error')}</ErrorState>
      ) : pending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-32 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ label, value, to, Icon }) => (
            <Link
              key={to}
              to={to}
              className="rounded-lg border border-[var(--cfui-line)] bg-white p-5 shadow-sm hover:border-[var(--cfui-accent)]"
            >
              <div className="flex items-center gap-2 text-sm text-[var(--cfui-muted)]">
                <Icon size={18} aria-hidden />
                <span>{label}</span>
              </div>
              <div className="mt-3 text-3xl font-semibold">{value}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
