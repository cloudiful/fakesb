import { Badge } from '@cloudiful/ui/controls'
import { useTranslation } from '../i18n'

export function StatusBadge({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge tone={enabled ? 'success' : 'neutral'}>
      {enabled ? t('app.enabled') : t('app.disabled')}
    </Badge>
  )
}
