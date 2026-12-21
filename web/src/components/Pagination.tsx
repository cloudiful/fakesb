import { TablePagination } from '@cloudiful/ui/table'
import { useTranslation } from '../i18n'

export function Pagination({
  page,
  pageCount,
  total,
  pageSize,
  onPageChange,
}: {
  page: number
  pageCount: number
  total: number
  pageSize: number
  onPageChange: (page: number) => void
}) {
  const { t } = useTranslation()
  return (
    <TablePagination
      hideSinglePageNavigation
      label={t('app.pageStatus', { page, count: pageCount })}
      pageIndex={page - 1}
      pageCount={pageCount}
      pageSize={pageSize}
      onPageChange={(index) => onPageChange(index + 1)}
      summary={t('app.totalItems', { count: total })}
      labels={{
        previous: t('app.previousPage'),
        next: t('app.nextPage'),
        pageSize: t('app.pageSize'),
        page: (one, count) => t('app.pageStatus', { page: one, count }),
        goToPage: (one) => t('app.goToPage', { page: one }),
      }}
    />
  )
}
