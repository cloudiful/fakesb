import type { ReactNode } from 'react'

export function PageHeader({
  title,
  actions,
}: {
  title: string
  actions?: ReactNode
}) {
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      {actions ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
      ) : null}
    </>
  )
}
