import type { ReactNode } from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

import { ErrorDialog } from '@/components/ui/ErrorDialog'
import {
  type AppError,
  type AppErrorReport,
  createAppError,
  logAppError,
  logAppWarning,
} from '@/lib/errors'

type ErrorContextValue = {
  reportError: (report: AppErrorReport) => void
  reportWarning: (report: AppErrorReport) => void
}

const ErrorContext = createContext<ErrorContextValue | null>(null)

export const ErrorProvider = ({ children }: { children: ReactNode }) => {
  const [activeError, setActiveError] = useState<AppError | null>(null)

  const dismissError = useCallback(() => {
    if (activeError?.onDismiss) {
      activeError.onDismiss()
    }
    setActiveError(null)
  }, [activeError])

  const reportError = useCallback((report: AppErrorReport) => {
    const nextError = createAppError(report)
    if (nextError.severity === 'warning') {
      logAppWarning(nextError)
      return
    }
    logAppError(nextError)
    setActiveError(nextError)
  }, [])

  const reportWarning = useCallback((report: AppErrorReport) => {
    const nextWarning = createAppError(report)
    if (nextWarning.severity === 'error') {
      logAppError(nextWarning)
      setActiveError(nextWarning)
      return
    }
    logAppWarning(nextWarning)
  }, [])

  const value = useMemo(
    () => ({
      reportError,
      reportWarning,
    }),
    [reportError, reportWarning],
  )

  return (
    <ErrorContext.Provider value={value}>
      {children}
      {activeError ? (
        <ErrorDialog
          visible={true}
          title={activeError.title}
          message={activeError.message}
          actionLabel={activeError.actionLabel}
          onDismiss={dismissError}
        />
      ) : null}
    </ErrorContext.Provider>
  )
}

export const useErrorReporter = () => {
  const context = useContext(ErrorContext)
  if (!context) {
    throw new Error('useErrorReporter must be used within ErrorProvider')
  }
  return context
}
