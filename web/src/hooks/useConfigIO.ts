import { useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { exportConfig } from '../generated/openapi/sdk.gen'
import { importConfigMutation } from '../generated/openapi/@tanstack/react-query.gen'
import type { ExportBundle } from '../generated/openapi/types.gen'
import { useToast } from '../components/ToastProvider'
import { useTranslation } from '../i18n'
import '../api/client'

export function useConfigIO() {
  const { t } = useTranslation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const importMutation = useMutation(importConfigMutation())

  const exportConfigFile = useCallback(async () => {
    try {
      const { data } = await exportConfig({ throwOnError: true })
      const bundle = data as ExportBundle
      const blob = new Blob([JSON.stringify(bundle, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `fakesb-config-${new Date().toISOString().slice(0, 10)}.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (cause) {
      toast.error(t('app.error'), String(cause))
    }
  }, [t, toast])

  const importConfigFile = useCallback(
    async (file: File) => {
      try {
        const bundle = JSON.parse(await file.text()) as ExportBundle
        const summary = await importMutation.mutateAsync({ body: bundle })
        toast.success(
          t('app.imported', {
            targets: summary.targets_imported,
            templates: summary.templates_imported,
            rules: summary.rules_imported,
          }),
        )
        for (const warning of summary.warnings ?? []) {
          toast.warning(t('app.warning'), warning)
        }
        await queryClient.invalidateQueries()
      } catch (cause) {
        toast.error(t('app.error'), String(cause))
      }
    },
    [importMutation, queryClient, t, toast],
  )

  return { exportConfig: exportConfigFile, importConfig: importConfigFile }
}
