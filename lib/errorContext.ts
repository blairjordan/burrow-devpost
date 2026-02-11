type ErrorContextExtras = Record<string, unknown>

type CreateErrorContextArgs = {
  feature: string
  screen?: string
  action: string
  extras?: ErrorContextExtras
}

export const createErrorContext = ({
  feature,
  screen,
  action,
  extras,
}: CreateErrorContextArgs): Record<string, unknown> => {
  const base: Record<string, unknown> = {
    feature,
    action,
    ...(extras ?? {}),
  }
  if (screen) {
    base.screen = screen
  }
  return base
}
