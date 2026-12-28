import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Locale = 'zh-CN' | 'en'

const zhCN = {
  app: {
    title: 'HTTP Mock',
    breadcrumb: '面包屑',
    targets: '目标地址',
    rules: '匹配规则',
    templates: '响应模板',
    logs: '请求日志',
    dashboard: '概览',
    enabled: '启用',
    disabled: '停用',
    save: '保存',
    cancel: '取消',
    clear: '清除',
    edit: '编辑',
    create: '新建',
    refresh: '刷新',
    retry: '重试',
    loading: '加载中',
    noData: '暂无数据',
    error: '请求失败',
    delete: '删除',
    deleted: '已删除',
    deleteConfirm: '确认删除',
    deleteTargetConfirm: '删除目标地址「{name}」？被其引用的规则需先删除。',
    deleteRuleConfirm: '删除规则「{matcher}」？',
    deleteTemplateConfirm: '删除响应模板「{name}」？被其引用的规则需先删除。',
    deleteLogConfirm: '删除这条日志？',
    purge: '清理',
    purgeConfirm: '清理日志',
    purgeConfirmDesc: '将永久删除符合当前筛选条件的所有日志，是否继续？',
    purged: '已清理 {count} 条日志',
    actions: '操作',
    close: '关闭',
    back: '返回',
    previousPage: '上一页',
    nextPage: '下一页',
    pageSize: '每页',
    totalItems: '共 {count} 条',
    pageStatus: '第 {page} / {count} 页',
    goToPage: '转到第 {page} 页',
    fields: {
      name: '名称',
      url: '地址',
      timeout: '超时（毫秒）',
      matcher: '匹配器 JSON',
      action: '动作',
      method: '方法',
      path: '路径',
      priority: '优先级',
      delay: '延迟（毫秒）',
      target: '目标地址',
      responseTemplate: '响应模板',
      note: '备注',
      contentType: '内容类型',
      responseBody: '响应内容',
      responseHeaders: '响应头',
      format: '格式',
      statusCode: '状态码',
      status: '状态',
      id: '编号',
      time: '时间',
      request: '请求',
      bodyFormat: '正文格式',
      query: '查询参数',
      headers: '请求头',
      latency: '耗时',
      errorMessage: '错误信息',
    },
    actionsAll: '全部动作',
    actionProxy: '代理',
    actionStatic: '静态响应',
    testRule: '规则测试',
    runTest: '执行测试',
    testNoMatch: '没有规则命中该请求',
    testWillProxy: '将代理到「{name}」',
    import: '导入',
    export: '导出',
    imported: '已导入 {targets} 个目标、{templates} 个模板、{rules} 条规则',
    warning: '提示',
    sequenceMode: '序列模式',
    sequenceModeHint: '按步骤依次返回，循环往复',
    sequenceSteps: '响应步骤',
    addStep: '添加步骤',
    proxyTransformHint: '将用该模板改写上游响应（可使用 {{ resp.* }} 变量）',
  },
}

export type Messages = typeof zhCN

const en: Messages = {
  app: {
    title: 'HTTP Mocks',
    breadcrumb: 'Breadcrumb',
    targets: 'Targets',
    rules: 'Rules',
    templates: 'Response templates',
    logs: 'Request logs',
    dashboard: 'Overview',
    enabled: 'Enabled',
    disabled: 'Disabled',
    save: 'Save',
    cancel: 'Cancel',
    clear: 'Clear',
    edit: 'Edit',
    create: 'Create',
    refresh: 'Refresh',
    retry: 'Retry',
    loading: 'Loading',
    noData: 'No data',
    error: 'Request failed',
    delete: 'Delete',
    deleted: 'Deleted',
    deleteConfirm: 'Confirm deletion',
    deleteTargetConfirm:
      'Delete target "{name}"? Rules referencing it must be removed first.',
    deleteRuleConfirm: 'Delete rule "{matcher}"?',
    deleteTemplateConfirm:
      'Delete template "{name}"? Rules referencing it must be removed first.',
    deleteLogConfirm: 'Delete this log entry?',
    purge: 'Purge',
    purgeConfirm: 'Purge logs',
    purgeConfirmDesc:
      'All logs matching the current filters will be permanently deleted. Continue?',
    purged: 'Purged {count} log(s)',
    actions: 'Actions',
    close: 'Close',
    back: 'Back',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    pageSize: 'Per page',
    totalItems: '{count} item(s) total',
    pageStatus: 'Page {page} of {count}',
    goToPage: 'Go to page {page}',
    fields: {
      name: 'Name',
      url: 'URL',
      timeout: 'Timeout (ms)',
      matcher: 'Matcher JSON',
      action: 'Action',
      method: 'Method',
      path: 'Path',
      priority: 'Priority',
      delay: 'Delay (ms)',
      target: 'Target',
      responseTemplate: 'Response template',
      note: 'Note',
      contentType: 'Content type',
      responseBody: 'Response body',
      responseHeaders: 'Response headers',
      format: 'Format',
      statusCode: 'Status code',
      status: 'Status',
      id: 'ID',
      time: 'Time',
      request: 'Request',
      bodyFormat: 'Body format',
      query: 'Query',
      headers: 'Headers',
      latency: 'Latency',
      errorMessage: 'Error',
    },
    actionsAll: 'All actions',
    actionProxy: 'Proxy',
    actionStatic: 'Static response',
    testRule: 'Test rule',
    runTest: 'Run test',
    testNoMatch: 'No rule matched this request',
    testWillProxy: 'Would proxy to "{name}"',
    import: 'Import',
    export: 'Export',
    imported:
      'Imported {targets} targets, {templates} templates, {rules} rules',
    warning: 'Warning',
    sequenceMode: 'Sequence mode',
    sequenceModeHint: 'Return each step in turn, then repeat',
    sequenceSteps: 'Response steps',
    addStep: 'Add step',
    proxyTransformHint:
      'The upstream response will be rewritten with this template ({{ resp.* }} variables available)',
  },
}

const messages: Record<Locale, Messages> = { 'zh-CN': zhCN, en }

type Translate = (
  key: string,
  params?: Record<string, string | number>,
) => string

type LocaleContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: Translate
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

function lookup(dict: Messages, key: string) {
  let current: unknown = dict
  for (const part of key.split('.')) {
    if (current === null || typeof current !== 'object') return key
    current = (current as Record<string, unknown>)[part]
  }
  return typeof current === 'string' ? current : key
}

function initialLocale(): Locale {
  try {
    return localStorage.getItem('fakesb.locale') === 'en' ? 'en' : 'zh-CN'
  } catch {
    return 'zh-CN'
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      localStorage.setItem('fakesb.locale', next)
    } catch {
      return
    }
  }, [])

  const t = useCallback<Translate>(
    (key, params) => {
      let text = lookup(messages[locale], key)
      for (const [name, value] of Object.entries(params ?? {})) {
        text = text.replaceAll(`{${name}}`, String(value))
      }
      return text
    },
    [locale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  )

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  )
}

export function useTranslation() {
  const context = useContext(LocaleContext)
  if (!context)
    throw new Error('useTranslation must be used inside LocaleProvider')
  return context
}
