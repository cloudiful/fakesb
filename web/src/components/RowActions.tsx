import type { HTMLAttributes, JSX, ReactElement } from 'react'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  MenuTriggerButton,
  RowContextMenuTrigger,
} from '@cloudiful/ui/menu'
import { useTranslation } from '../i18n'

type RowActionHandlers = {
  onEdit?: () => void
  onDelete?: () => void
  disabled?: boolean
}

export function focusRowTrigger(label?: string) {
  if (!label) return
  const escaped = label.replaceAll('"', '\\"')
  document
    .querySelector<HTMLElement>(`button[aria-label="${escaped}"]`)
    ?.focus()
}

export function RowActionMenu({
  label,
  onEdit,
  onDelete,
  disabled,
}: RowActionHandlers & { label: string }) {
  const { t } = useTranslation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <MenuTriggerButton aria-label={label} disabled={disabled} />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent align="end">
          {onEdit ? (
            <DropdownMenuItem
              disabled={disabled}
              onSelect={() => {
                focusRowTrigger(label)
                onEdit()
              }}
            >
              {t('app.edit')}
            </DropdownMenuItem>
          ) : null}
          {onDelete ? (
            <DropdownMenuItem
              disabled={disabled}
              onSelect={() => {
                focusRowTrigger(label)
                onDelete()
              }}
            >
              {t('app.delete')}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenu>
  )
}

export function RowContextMenu({
  children,
  onEdit,
  onDelete,
  disabled,
  triggerLabel,
}: RowActionHandlers & { children: ReactElement; triggerLabel?: string }) {
  const { t } = useTranslation()
  const triggerChild = children as ReactElement<
    HTMLAttributes<HTMLElement>,
    keyof JSX.IntrinsicElements
  >
  return (
    <ContextMenu>
      <RowContextMenuTrigger>{triggerChild}</RowContextMenuTrigger>
      <ContextMenuPortal>
        <ContextMenuContent>
          {onEdit ? (
            <ContextMenuItem
              disabled={disabled}
              onSelect={() => {
                focusRowTrigger(triggerLabel)
                onEdit()
              }}
            >
              {t('app.edit')}
            </ContextMenuItem>
          ) : null}
          {onDelete ? (
            <ContextMenuItem
              disabled={disabled}
              onSelect={() => {
                focusRowTrigger(triggerLabel)
                onDelete()
              }}
            >
              {t('app.delete')}
            </ContextMenuItem>
          ) : null}
        </ContextMenuContent>
      </ContextMenuPortal>
    </ContextMenu>
  )
}
