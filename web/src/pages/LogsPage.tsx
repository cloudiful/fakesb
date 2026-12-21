import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { RefreshCw, Trash2 } from 'lucide-react'
import { Badge, Button, Input, Select } from '@cloudiful/ui/controls'
import { DataTableView } from '@cloudiful/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@cloudiful/ui/feedback'
import { FilterBar } from '@cloudiful/ui/filter'
import { ConfirmDialog } from '@cloudiful/ui/overlay'
import {
  listLogsOptions,
  purgeLogsMutation,
} from '../generated/openapi/@tanstack/react-query.gen'
import type { RuleAction } from '../api/types'
import { useTranslation } from '../i18n'
import { useToast } from '../components/ToastProvider'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import '../api/client'

const PAGE_SIZE = 20

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

export function LogsPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [purgeOpen, setPurgeOpen] = useState(false)
  const [method, setMethod] = useState('')
  const [path, setPath] = useState('')
  const [action, setAction] = useState<'' | RuleAction>('')
  const [statusCodeText, setStatusCodeText] = useState('')
  const purgeMutation = useMutation(purgeLogsMutation())

  const statusCode = statusCodeText ? Number(statusCodeText) : undefined
  const filterQuery = {
    method: method || undefined,
    path: path || undefined,
    action: action || undefined,
    status_code: statusCode,
  }
  const query = useQuery(
    listLogsOptions({
      query: {
        ...filterQuery,
        offset: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      },
    }),
  )
  const rows = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const table = useTable({
    features: {},
    data: rows,
    getRowId: (row) => String(row.id),
    columns: [
      {
        accessorKey: 'id',
        header: t('app.fields.id'),
        cell: ({ row }) => (
          <Link
            to={`/logs/${row.original.id}`}
            className="text-[var(--cfui-accent)] hover:underline"
          >
            {row.original.id}
          </Link>
        ),
      },
      {
        accessorKey: 'occurred_at',
        header: t('app.fields.time'),
        cell: ({ row }) => formatDate(row.original.occurred_at),
      },
      { accessorKey: 'method', header: t('app.fields.method') },
      { accessorKey: 'path', header: t('app.fields.path') },
      {
        accessorKey: 'action',
        header: t('app.fields.action'),
        cell: ({ row }) => (
          <Badge tone="neutral">{row.original.action || '-'}</Badge>
        ),
      },
      {
        accessorKey: 'http_status_code',
        header: t('app.fields.statusCode'),
      },
      {
        accessorKey: 'latency_ms',
        header: t('app.fields.latency'),
        cell: ({ row }) => `${row.original.latency_ms ?? '-'} ms`,
      },
    ],
  })

  function clearFilters() {
    setMethod('')
    setPath('')
    setAction('')
    setStatusCodeText('')
    setPage(1)
  }

  async function purge() {
    try {
      const result = await purgeMutation.mutateAsync({ query: filterQuery })
      setPurgeOpen(false)
      setPage(1)
      await queryClient.invalidateQueries({ queryKey: [{ _id: 'listLogs' }] })
      toast.success(t('app.purged', { count: result.deleted }))
    } catch (cause) {
      toast.error(t('app.error'), String(cause))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('app.logs')}
        actions={
          <>
            <Button
              variant="ghost"
              aria-label={t('app.refresh')}
              onClick={() => void query.refetch()}
            >
              <RefreshCw size={16} aria-hidden />
            </Button>
            <Button variant="destructive" onClick={() => setPurgeOpen(true)}>
              <Trash2 size={16} aria-hidden /> {t('app.purge')}
            </Button>
          </>
        }
      />
      <FilterBar
        label={t('app.logs')}
        actions={
          <Button variant="ghost" onClick={clearFilters}>
            {t('app.clear')}
          </Button>
        }
      >
        <Input
          aria-label={t('app.fields.method')}
          placeholder={t('app.fields.method')}
          value={method}
          onChange={(event) => {
            setMethod(event.target.value)
            setPage(1)
          }}
        />
        <Input
          aria-label={t('app.fields.path')}
          placeholder={t('app.fields.path')}
          value={path}
          onChange={(event) => {
            setPath(event.target.value)
            setPage(1)
          }}
        />
        <Select
          aria-label={t('app.fields.action')}
          value={action}
          onChange={(event) => {
            setAction(event.target.value as '' | RuleAction)
            setPage(1)
          }}
        >
          <option value="">{t('app.actionsAll')}</option>
          <option value="proxy">{t('app.actionProxy')}</option>
          <option value="static">{t('app.actionStatic')}</option>
        </Select>
        <Input
          aria-label={t('app.fields.statusCode')}
          placeholder={t('app.fields.statusCode')}
          type="number"
          value={statusCodeText}
          onChange={(event) => {
            setStatusCodeText(event.target.value)
            setPage(1)
          }}
        />
      </FilterBar>

      {query.isError ? <ErrorState>{t('app.error')}</ErrorState> : null}
      <DataTableView
        table={table}
        label={t('app.logs')}
        busy={query.isPending && rows.length === 0}
        loadingContent={<LoadingState>{t('app.loading')}</LoadingState>}
        emptyContent={<EmptyState>{t('app.noData')}</EmptyState>}
      />
      <div className="flex justify-end">
        <Pagination
          page={page}
          pageCount={pageCount}
          total={total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <ConfirmDialog
        open={purgeOpen}
        onOpenChange={setPurgeOpen}
        title={t('app.purgeConfirm')}
        description={t('app.purgeConfirmDesc')}
        cancelLabel={t('app.cancel')}
        confirmLabel={t('app.purge')}
        destructive
        pending={purgeMutation.isPending}
        onConfirm={() => void purge()}
      />
    </div>
  )
}
