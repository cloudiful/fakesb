import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { Button, Skeleton } from '@cloudiful/ui/controls'
import { ErrorState } from '@cloudiful/ui/feedback'
import { ConfirmDialog } from '@cloudiful/ui/overlay'
import {
  deleteLogMutation,
  getLogOptions,
} from '../generated/openapi/@tanstack/react-query.gen'
import { useTranslation } from '../i18n'
import { useToast } from '../components/ToastProvider'
import { PageHeader } from '../components/PageHeader'
import { focusRowTrigger } from '../components/RowActions'
import '../api/client'

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString() : '-'
}

export function LogDetailPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const params = useParams()
  const id = Number(params.id)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deleteMutation = useMutation(deleteLogMutation())

  const query = useQuery(getLogOptions({ path: { id } }))
  const data = query.data

  async function remove() {
    try {
      await deleteMutation.mutateAsync({ path: { id } })
      setDeleteOpen(false)
      await queryClient.invalidateQueries({ queryKey: [{ _id: 'listLogs' }] })
      await navigate('/logs')
      toast.success(t('app.deleted'))
    } catch (cause) {
      toast.error(t('app.error'), String(cause))
    }
  }

  const cards = data
    ? [
        {
          title: t('app.fields.request'),
          description: `${data.method} ${data.path}`,
        },
        {
          title: t('app.fields.action'),
          description: `${data.action ?? '-'} / ${data.http_status_code ?? '-'}`,
        },
        { title: t('app.fields.bodyFormat'), description: data.body_format },
        {
          title: t('app.fields.latency'),
          description: `${data.latency_ms ?? '-'} ms`,
        },
        {
          title: t('app.fields.time'),
          description: formatDate(data.occurred_at),
        },
      ]
    : []

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${t('app.logs')} #${id}`}
        actions={
          <>
            <Button
              variant="ghost"
              aria-label={t('app.back')}
              onClick={() => void navigate('/logs')}
            >
              <ArrowLeft size={16} aria-hidden />
            </Button>
            <Button
              variant="destructive"
              aria-label={t('app.delete')}
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 size={16} aria-hidden />
            </Button>
          </>
        }
      />
      {query.isError ? (
        <ErrorState>{t('app.error')}</ErrorState>
      ) : query.isPending ? (
        <Skeleton className="h-32 w-full" />
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <div
                key={card.title}
                className="rounded-lg border border-[var(--cfui-line)] bg-white p-4 shadow-sm"
              >
                <div className="text-sm text-[var(--cfui-muted)]">
                  {card.title}
                </div>
                <div className="mt-2 font-medium break-all">
                  {card.description}
                </div>
              </div>
            ))}
          </div>
          {data.error_message ? (
            <ErrorState title={t('app.fields.errorMessage')}>
              {data.error_message}
            </ErrorState>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-2">
            {data.snapshots.map((snapshot) => (
              <section
                key={snapshot.id}
                className="overflow-hidden rounded-lg border border-[var(--cfui-line)] bg-white shadow-sm"
              >
                <div className="border-b border-[var(--cfui-line)] px-4 py-3 font-medium">
                  {snapshot.kind}
                </div>
                <pre className="font-mono-code max-h-[36rem] overflow-auto p-4 text-xs">
                  {snapshot.raw_body}
                </pre>
              </section>
            ))}
          </div>
        </>
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t('app.deleteConfirm')}
        description={t('app.deleteLogConfirm')}
        cancelLabel={t('app.cancel')}
        confirmLabel={t('app.delete')}
        destructive
        pending={deleteMutation.isPending}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          focusRowTrigger(t('app.delete'))
        }}
        onConfirm={() => void remove()}
      />
    </div>
  )
}
