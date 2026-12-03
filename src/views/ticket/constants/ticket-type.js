export const TICKET_TYPE = { BUG: 1, FEATURE: 2, AUDIT: 3 }

export const TICKET_TYPE_META = {
  [TICKET_TYPE.BUG]: { i18nKey: 'view.ticket.type.bug', cssClass: 'type-bug' },
  [TICKET_TYPE.FEATURE]: { i18nKey: 'view.ticket.type.feature', cssClass: 'type-feature' },
  [TICKET_TYPE.AUDIT]: { i18nKey: 'view.ticket.type.audit', cssClass: 'type-audit' }
}

export function getTicketTypeMeta(type) {
  return TICKET_TYPE_META[Number(type)] || null
}

export function getTypeOptions(t, excludeAudit = false) {
  return Object.entries(TICKET_TYPE_META)
    .filter(([value]) => !(excludeAudit && Number(value) === TICKET_TYPE.AUDIT))
    .map(([value, meta]) => ({ value: Number(value), label: t(meta.i18nKey) }))
}
