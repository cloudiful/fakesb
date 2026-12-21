import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { Download, FileUp, Plus } from 'lucide-react'
import { Button, Input, Select, Switch, Textarea } from '@cloudiful/ui/controls'
import { DataTableView } from '@cloudiful/ui/table'
import { EmptyState, ErrorState, LoadingState } from '@cloudiful/ui/feedback'
import { FormField } from '@cloudiful/ui/form'
import { ConfirmDialog, Dialog } from '@cloudiful/ui/overlay'
import { useForm } from '@tanstack/react-form'
import {
  createTemplateMutation,
  deleteTemplateMutation,
  listTemplatesOptions,
  updateTemplateMutation,
} from '../generated/openapi/@tanstack/react-query.gen'
import type { ResponseTemplate, TemplatePayload } from '../api/types'
import { useTranslation } from '../i18n'
import { useToast } from '../components/ToastProvider'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import {
  RowActionMenu,
  RowContextMenu,
  focusRowTrigger,
} from '../components/RowActions'
import { StatusBadge } from '../components/StatusBadge'
import { useConfigIO } from '../hooks/useConfigIO'
import '../api/client'

const PAGE_SIZE = 20

type TemplateFormValues = {
  name: string
  content_type: string
  raw_template: string
  format: string
  status_code: number
  headers: string
  enabled: boolean
  note: string
}

function TemplateDialog({
  editing,
  onClose,
}: {
  editing: ResponseTemplate | null
  onClose: () => void
}) {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const createMutation = useMutation(createTemplateMutation())
  const updateMutation = useMutation(updateTemplateMutation())
  const pending = createMutation.isPending || updateMutation.isPending

  const form = useForm({
    defaultValues: {
      name: editing?.name ?? '',
      content_type: editing?.content_type ?? 'application/json',
      raw_template: editing?.raw_template ?? '',
      format: editing?.format ?? 'json',
      status_code: editing?.status_code ?? 200,
      headers: JSON.stringify(editing?.headers ?? {}, null, 2),
      enabled: editing?.enabled ?? true,
      note: editing?.note ?? '',
    } satisfies TemplateFormValues,
    onSubmit: async ({ value }) => {
      let body: TemplatePayload
      try {
        body = { ...value, headers: JSON.parse(value.headers) as unknown }
      } catch (cause) {
        toast.error(t('app.error'), String(cause))
        return
      }
      try {
        if (editing) {
          await updateMutation.mutateAsync({ path: { id: editing.id }, body })
        } else {
          await createMutation.mutateAsync({ body })
        }
        onClose()
        await queryClient.invalidateQueries({
          queryKey: [{ _id: 'listTemplates' }],
        })
        toast.success(t('app.save'))
      } catch (cause) {
        toast.error(t('app.error'), String(cause))
      }
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    void form.handleSubmit()
  }

  return (
    <Dialog
      open
      className="w-[min(56rem,calc(100vw-24px))]"
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={editing ? t('app.edit') : t('app.create')}
      closeLabel={t('app.close')}
      pending={pending}
      onCloseAutoFocus={
        editing
          ? (event) => {
              event.preventDefault()
              focusRowTrigger(`${t('app.actions')} · ${editing.name}`)
            }
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="name">
            {(field) => (
              <FormField label={t('app.fields.name')} htmlFor="template-name">
                <Input
                  id="template-name"
                  required
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="content_type">
            {(field) => (
              <FormField
                label={t('app.fields.contentType')}
                htmlFor="template-content-type"
              >
                <Input
                  id="template-content-type"
                  required
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="format">
            {(field) => (
              <FormField
                label={t('app.fields.format')}
                htmlFor="template-format"
              >
                <Select
                  id="template-format"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                >
                  <option value="json">json</option>
                  <option value="xml">xml</option>
                  <option value="text">text</option>
                </Select>
              </FormField>
            )}
          </form.Field>
          <form.Field name="status_code">
            {(field) => (
              <FormField
                label={t('app.fields.statusCode')}
                htmlFor="template-status-code"
              >
                <Input
                  id="template-status-code"
                  required
                  type="number"
                  value={field.state.value}
                  onChange={(event) =>
                    field.handleChange(Number(event.target.value))
                  }
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
        </div>
        <form.Field name="raw_template">
          {(field) => (
            <FormField
              label={t('app.fields.responseBody')}
              htmlFor="template-raw"
            >
              <Textarea
                id="template-raw"
                required
                rows={14}
                className="font-mono-code"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="headers">
          {(field) => (
            <FormField
              label={t('app.fields.responseHeaders')}
              htmlFor="template-headers"
            >
              <Textarea
                id="template-headers"
                rows={4}
                className="font-mono-code"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="note">
          {(field) => (
            <FormField label={t('app.fields.note')} htmlFor="template-note">
              <Textarea
                id="template-note"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="enabled">
          {(field) => (
            <FormField
              label={t('app.fields.status')}
              htmlFor="template-enabled"
            >
              <Switch
                id="template-enabled"
                aria-label={t('app.enabled')}
                checked={field.state.value}
                onChange={(event) => field.handleChange(event.target.checked)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            {t('app.cancel')}
          </Button>
          <Button type="submit" loading={pending}>
            {t('app.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export function TemplatesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { exportConfig, importConfig } = useConfigIO()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ResponseTemplate | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ResponseTemplate | null>(
    null,
  )
  const deleteMutation = useMutation(deleteTemplateMutation())
  const deleteTriggerLabel = useRef('')

  function askDelete(row: ResponseTemplate) {
    deleteTriggerLabel.current = `${t('app.actions')} · ${row.name}`
    setDeleteTarget(row)
  }

  const query = useQuery(
    listTemplatesOptions({
      query: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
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
      { accessorKey: 'name', header: t('app.fields.name') },
      { accessorKey: 'content_type', header: t('app.fields.contentType') },
      { accessorKey: 'format', header: t('app.fields.format') },
      { accessorKey: 'status_code', header: t('app.fields.statusCode') },
      {
        accessorKey: 'enabled',
        header: t('app.fields.status'),
        cell: ({ row }) => <StatusBadge enabled={row.original.enabled} />,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <RowActionMenu
            label={`${t('app.actions')} · ${row.original.name}`}
            disabled={deleteMutation.isPending}
            onEdit={() => {
              setEditing(row.original)
              setDialogOpen(true)
            }}
            onDelete={() => askDelete(row.original)}
          />
        ),
      },
    ],
  })

  async function remove() {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync({ path: { id: deleteTarget.id } })
      setDeleteTarget(null)
      await queryClient.invalidateQueries({
        queryKey: [{ _id: 'listTemplates' }],
      })
      toast.success(t('app.deleted'))
    } catch (cause) {
      toast.error(t('app.error'), String(cause))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('app.templates')}
        actions={
          <>
            <Button
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp size={16} aria-hidden /> {t('app.import')}
            </Button>
            <Button variant="ghost" onClick={() => void exportConfig()}>
              <Download size={16} aria-hidden /> {t('app.export')}
            </Button>
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus size={16} aria-hidden /> {t('app.create')}
            </Button>
          </>
        }
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        aria-label={t('app.import')}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void importConfig(file)
        }}
      />
      {query.isError ? <ErrorState>{t('app.error')}</ErrorState> : null}
      <DataTableView
        table={table}
        label={t('app.templates')}
        busy={query.isPending && rows.length === 0}
        loadingContent={<LoadingState>{t('app.loading')}</LoadingState>}
        emptyContent={<EmptyState>{t('app.noData')}</EmptyState>}
        wrapRow={(row, rowElement) => (
          <RowContextMenu
            triggerLabel={`${t('app.actions')} · ${row.original.name}`}
            disabled={deleteMutation.isPending}
            onEdit={() => {
              setEditing(row.original)
              setDialogOpen(true)
            }}
            onDelete={() => askDelete(row.original)}
          >
            {rowElement}
          </RowContextMenu>
        )}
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

      {dialogOpen ? (
        <TemplateDialog
          key={editing ? `edit-${editing.id}` : 'create'}
          editing={editing}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={t('app.deleteConfirm')}
        description={
          deleteTarget
            ? t('app.deleteTemplateConfirm', { name: deleteTarget.name })
            : undefined
        }
        cancelLabel={t('app.cancel')}
        confirmLabel={t('app.delete')}
        destructive
        pending={deleteMutation.isPending}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          focusRowTrigger(deleteTriggerLabel.current)
        }}
        onConfirm={() => void remove()}
      />
    </div>
  )
}
