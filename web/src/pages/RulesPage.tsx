import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { Download, FileUp, FlaskConical, Plus, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Input,
  Select,
  Switch,
  Textarea,
} from '@cloudiful/ui/controls'
import { DataTableView } from '@cloudiful/ui/table'
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
} from '@cloudiful/ui/feedback'
import { FormField } from '@cloudiful/ui/form'
import { ConfirmDialog, Dialog } from '@cloudiful/ui/overlay'
import { useForm } from '@tanstack/react-form'
import {
  createRuleMutation,
  deleteRuleMutation,
  listRulesOptions,
  listTargetsOptions,
  listTemplatesOptions,
  testRuleMutation,
  updateRuleMutation,
} from '../generated/openapi/@tanstack/react-query.gen'
import type {
  Rule,
  RuleAction,
  RuleMatcher,
  RulePayload,
  RuleTestResult,
} from '../api/types'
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

function matcherLabel(matcher: RuleMatcher) {
  return (
    [matcher.method, matcher.path ?? matcher.path_pattern]
      .filter(Boolean)
      .join(' ') || JSON.stringify(matcher)
  )
}

function parseStringMap(text: string): Record<string, string> {
  const parsed = text.trim()
    ? (JSON.parse(text) as Record<string, unknown>)
    : {}
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [
      key,
      Array.isArray(value) ? String(value[0]) : String(value),
    ]),
  )
}

function parseStringArrayMap(text: string): Record<string, string[]> {
  const parsed = text.trim()
    ? (JSON.parse(text) as Record<string, unknown>)
    : {}
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map(String) : [String(value)],
    ]),
  )
}

type RuleFormValues = {
  matcher: string
  target_id: number | undefined
  action: RuleAction
  response_template_id: number | undefined
  priority: number
  delay_ms: number
  sequence_mode: boolean
  sequence_steps: number[]
  enabled: boolean
  note: string
}

function RuleDialog({
  editing,
  targetOptions,
  templateOptions,
  onClose,
}: {
  editing: Rule | null
  targetOptions: { label: string; value: number }[]
  templateOptions: { label: string; value: number }[]
  onClose: () => void
}) {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const createMutation = useMutation(createRuleMutation())
  const updateMutation = useMutation(updateRuleMutation())
  const pending = createMutation.isPending || updateMutation.isPending

  const form = useForm({
    defaultValues: {
      matcher: editing
        ? JSON.stringify(editing.matcher, null, 2)
        : '{\n  "method": "POST",\n  "path": "/example"\n}',
      target_id: editing?.target_id ?? undefined,
      action: editing?.action ?? 'proxy',
      response_template_id: editing?.response_template_id ?? undefined,
      priority: editing?.priority ?? 0,
      delay_ms: editing?.delay_ms ?? 0,
      sequence_mode: editing?.sequence_mode ?? false,
      sequence_steps: (editing?.sequence_steps ?? []).map(
        (step) => step.template_id,
      ),
      enabled: editing?.enabled ?? true,
      note: editing?.note ?? '',
    } satisfies RuleFormValues,
    onSubmit: async ({ value }) => {
      let body: RulePayload
      try {
        body = {
          matcher: JSON.parse(value.matcher) as RuleMatcher,
          target_id: value.target_id,
          action: value.action,
          response_template_id: value.response_template_id,
          priority: value.priority,
          delay_ms: value.delay_ms,
          sequence_mode: value.sequence_mode,
          sequence_steps: value.sequence_steps.map((template_id) => ({
            template_id,
          })),
          enabled: value.enabled,
          note: value.note,
        }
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
          queryKey: [{ _id: 'listRules' }],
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
      className="w-[min(48rem,calc(100vw-24px))]"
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
              focusRowTrigger(
                `${t('app.actions')} · ${matcherLabel(editing.matcher)}`,
              )
            }
          : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <form.Field name="matcher">
          {(field) => (
            <FormField label={t('app.fields.matcher')} htmlFor="rule-matcher">
              <Textarea
                id="rule-matcher"
                required
                rows={12}
                className="font-mono-code"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="action">
            {(field) => (
              <FormField label={t('app.fields.action')} htmlFor="rule-action">
                <Select
                  id="rule-action"
                  value={field.state.value}
                  onChange={(event) =>
                    field.handleChange(event.target.value as RuleAction)
                  }
                  onBlur={field.handleBlur}
                >
                  <option value="proxy">{t('app.actionProxy')}</option>
                  <option value="static">{t('app.actionStatic')}</option>
                </Select>
              </FormField>
            )}
          </form.Field>
          <form.Field name="priority">
            {(field) => (
              <FormField
                label={t('app.fields.priority')}
                htmlFor="rule-priority"
              >
                <Input
                  id="rule-priority"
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
          <form.Field name="delay_ms">
            {(field) => (
              <FormField label={t('app.fields.delay')} htmlFor="rule-delay">
                <Input
                  id="rule-delay"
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
          <form.Field name="target_id">
            {(field) => (
              <FormField label={t('app.fields.target')} htmlFor="rule-target">
                <Select
                  id="rule-target"
                  value={field.state.value ?? ''}
                  onChange={(event) =>
                    field.handleChange(
                      event.target.value
                        ? Number(event.target.value)
                        : undefined,
                    )
                  }
                  onBlur={field.handleBlur}
                >
                  <option value="" />
                  {targetOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </form.Field>
          <form.Field name="response_template_id">
            {(field) => (
              <FormField
                label={t('app.fields.responseTemplate')}
                htmlFor="rule-template"
              >
                <Select
                  id="rule-template"
                  value={field.state.value ?? ''}
                  onChange={(event) =>
                    field.handleChange(
                      event.target.value
                        ? Number(event.target.value)
                        : undefined,
                    )
                  }
                  onBlur={field.handleBlur}
                >
                  <option value="" />
                  {templateOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </form.Field>
        </div>
        <form.Subscribe
          selector={(state) => ({
            action: state.values.action,
            responseTemplateId: state.values.response_template_id,
          })}
        >
          {(values) =>
            values.action === 'proxy' && values.responseTemplateId ? (
              <p className="text-xs text-[var(--cfui-muted)]">
                {t('app.proxyTransformHint')}
              </p>
            ) : null
          }
        </form.Subscribe>
        <form.Field name="note">
          {(field) => (
            <FormField label={t('app.fields.note')} htmlFor="rule-note">
              <Textarea
                id="rule-note"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <form.Field name="enabled">
          {(field) => (
            <FormField label={t('app.fields.status')} htmlFor="rule-enabled">
              <Switch
                id="rule-enabled"
                aria-label={t('app.enabled')}
                checked={field.state.value}
                onChange={(event) => field.handleChange(event.target.checked)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>
        <div className="rounded-lg border border-[var(--cfui-line)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <form.Field name="sequence_mode">
              {(field) => (
                <Switch
                  id="rule-sequence-mode"
                  aria-label={t('app.sequenceMode')}
                  checked={field.state.value}
                  onChange={(event) => field.handleChange(event.target.checked)}
                  onBlur={field.handleBlur}
                />
              )}
            </form.Field>
            <label htmlFor="rule-sequence-mode" className="text-sm font-medium">
              {t('app.sequenceMode')}
            </label>
            <span className="text-xs text-[var(--cfui-muted)]">
              {t('app.sequenceModeHint')}
            </span>
          </div>
          <form.Subscribe
            selector={(state) => ({
              sequenceMode: state.values.sequence_mode,
              steps: state.values.sequence_steps,
            })}
          >
            {({ sequenceMode, steps }) =>
              sequenceMode ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {t('app.sequenceSteps')}
                    </span>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        form.setFieldValue('sequence_steps', [...steps, 0])
                      }
                    >
                      <Plus size={14} aria-hidden /> {t('app.addStep')}
                    </Button>
                  </div>
                  {steps.map((step, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <span className="w-8 text-center text-sm text-[var(--cfui-muted)]">
                        {index + 1}
                      </span>
                      <Select
                        aria-label={`${t('app.sequenceSteps')} ${index + 1}`}
                        value={step === 0 ? '' : step}
                        onChange={(event) => {
                          const next = [...steps]
                          next[index] = event.target.value
                            ? Number(event.target.value)
                            : 0
                          form.setFieldValue('sequence_steps', next)
                        }}
                      >
                        <option value="" />
                        {templateOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                      <Button
                        variant="ghost"
                        aria-label={t('app.delete')}
                        onClick={() =>
                          form.setFieldValue(
                            'sequence_steps',
                            steps.filter((_, i) => i !== index),
                          )
                        }
                      >
                        <Trash2 size={16} aria-hidden />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null
            }
          </form.Subscribe>
        </div>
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

function RuleTestDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const testMutation = useMutation(testRuleMutation())
  const [result, setResult] = useState<RuleTestResult | null>(null)

  const form = useForm({
    defaultValues: {
      method: 'GET',
      path: '/example',
      content_type: '',
      query: '{}',
      headers: '{}',
      body: '',
    },
    onSubmit: async ({ value }) => {
      try {
        const data = await testMutation.mutateAsync({
          body: {
            method: value.method,
            path: value.path,
            query: parseStringArrayMap(value.query),
            headers: parseStringMap(value.headers),
            content_type: value.content_type || undefined,
            body: value.body || undefined,
          },
        })
        setResult(data)
      } catch (cause) {
        toast.error(t('app.error'), String(cause))
      }
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (testMutation.isPending) return
    void form.handleSubmit()
  }

  return (
    <Dialog
      open
      className="w-[min(56rem,calc(100vw-24px))]"
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('app.testRule')}
      closeLabel={t('app.close')}
      pending={testMutation.isPending}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <form.Field name="method">
            {(field) => (
              <FormField label={t('app.fields.method')} htmlFor="test-method">
                <Select
                  id="test-method"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                >
                  {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
          </form.Field>
          <form.Field name="path">
            {(field) => (
              <FormField label={t('app.fields.path')} htmlFor="test-path">
                <Input
                  id="test-path"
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
                htmlFor="test-content-type"
              >
                <Input
                  id="test-content-type"
                  placeholder="application/json"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="query">
            {(field) => (
              <FormField label={t('app.fields.query')} htmlFor="test-query">
                <Textarea
                  id="test-query"
                  rows={3}
                  className="font-mono-code text-xs"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
          <form.Field name="headers">
            {(field) => (
              <FormField label={t('app.fields.headers')} htmlFor="test-headers">
                <Textarea
                  id="test-headers"
                  rows={3}
                  className="font-mono-code text-xs"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                />
              </FormField>
            )}
          </form.Field>
        </div>
        <form.Field name="body">
          {(field) => (
            <FormField label={t('app.fields.request')} htmlFor="test-body">
              <Textarea
                id="test-body"
                rows={6}
                className="font-mono-code text-xs"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
              />
            </FormField>
          )}
        </form.Field>

        {result && !result.matched ? (
          <Alert tone="warning">{t('app.testNoMatch')}</Alert>
        ) : result ? (
          <div className="rounded-lg border border-[var(--cfui-line)] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">#{result.rule_id}</Badge>
              <Badge tone="neutral">{result.action}</Badge>
              <span className="text-sm text-[var(--cfui-muted)]">
                {t('app.fields.priority')}: {result.priority}
              </span>
              {result.target_name ? (
                <span className="text-sm">
                  {t('app.testWillProxy', { name: result.target_name })}
                </span>
              ) : null}
            </div>
            {result.rendered ? (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">
                    {result.rendered.status_code}
                  </span>
                  <span className="text-[var(--cfui-muted)]">
                    {result.rendered.content_type}
                  </span>
                </div>
                <pre className="font-mono-code mt-2 max-h-72 overflow-auto rounded-lg bg-[var(--cfui-active)] p-3 text-xs">
                  {result.rendered.raw_body}
                </pre>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={testMutation.isPending}
          >
            {t('app.cancel')}
          </Button>
          <Button type="submit" loading={testMutation.isPending}>
            <FlaskConical size={16} aria-hidden /> {t('app.runTest')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export function RulesPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { exportConfig, importConfig } = useConfigIO()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [testOpen, setTestOpen] = useState(false)
  const [editing, setEditing] = useState<Rule | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Rule | null>(null)
  const deleteMutation = useMutation(deleteRuleMutation())
  const deleteTriggerLabel = useRef('')

  function askDelete(row: Rule) {
    deleteTriggerLabel.current = `${t('app.actions')} · ${matcherLabel(row.matcher)}`
    setDeleteTarget(row)
  }

  const query = useQuery(
    listRulesOptions({
      query: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
    }),
  )
  const targetsQuery = useQuery(listTargetsOptions({ query: { limit: 100 } }))
  const templatesQuery = useQuery(
    listTemplatesOptions({ query: { limit: 100 } }),
  )
  const rows = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const targetOptions = (targetsQuery.data?.items ?? []).map((item) => ({
    label: item.name,
    value: item.id,
  }))
  const templateOptions = (templatesQuery.data?.items ?? []).map((item) => ({
    label: item.name,
    value: item.id,
  }))

  const table = useTable({
    features: {},
    data: rows,
    getRowId: (row) => String(row.id),
    columns: [
      {
        accessorKey: 'matcher',
        header: t('app.fields.matcher'),
        cell: ({ row }) => (
          <code className="font-mono-code text-xs">
            {matcherLabel(row.original.matcher)}
          </code>
        ),
      },
      {
        accessorKey: 'action',
        header: t('app.fields.action'),
        cell: ({ row }) => <Badge tone="neutral">{row.original.action}</Badge>,
      },
      { accessorKey: 'priority', header: t('app.fields.priority') },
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
            label={`${t('app.actions')} · ${matcherLabel(row.original.matcher)}`}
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
      await queryClient.invalidateQueries({ queryKey: [{ _id: 'listRules' }] })
      toast.success(t('app.deleted'))
    } catch (cause) {
      toast.error(t('app.error'), String(cause))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('app.rules')}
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
            <Button variant="secondary" onClick={() => setTestOpen(true)}>
              <FlaskConical size={16} aria-hidden /> {t('app.testRule')}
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
        label={t('app.rules')}
        busy={query.isPending && rows.length === 0}
        loadingContent={<LoadingState>{t('app.loading')}</LoadingState>}
        emptyContent={<EmptyState>{t('app.noData')}</EmptyState>}
        wrapRow={(row, rowElement) => (
          <RowContextMenu
            triggerLabel={`${t('app.actions')} · ${matcherLabel(row.original.matcher)}`}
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
        <RuleDialog
          key={editing ? `edit-${editing.id}` : 'create'}
          editing={editing}
          targetOptions={targetOptions}
          templateOptions={templateOptions}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}

      {testOpen ? <RuleTestDialog onClose={() => setTestOpen(false)} /> : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        title={t('app.deleteConfirm')}
        description={
          deleteTarget
            ? t('app.deleteRuleConfirm', {
                matcher: matcherLabel(deleteTarget.matcher),
              })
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
