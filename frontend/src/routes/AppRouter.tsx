import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { FoundationPage } from '@/features/foundation/FoundationPage'
import { FoundationLayout } from '@/layouts/FoundationLayout'

export function AppRouter() {
  return (
    <BrowserRouter>
      <FoundationLayout>
        <Routes>
          <Route path="/" element={<FoundationPage />} />
          <Route path="*" element={<FoundationPage />} />
        </Routes>
      </FoundationLayout>
    </BrowserRouter>
  )
}
