import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { OverviewPage } from './pages/OverviewPage'
import { TargetsPage } from './pages/TargetsPage'
import { RulesPage } from './pages/RulesPage'
import { TemplatesPage } from './pages/TemplatesPage'
import { LogsPage } from './pages/LogsPage'
import { LogDetailPage } from './pages/LogDetailPage'

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/targets" element={<TargetsPage />} />
        <Route path="/rules" element={<RulesPage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/logs" element={<LogsPage />} />
        <Route path="/logs/:id" element={<LogDetailPage />} />
      </Routes>
    </AppShell>
  )
}
