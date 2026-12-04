type RecordValue = Record<string, unknown>;
export type Offer = { id: string; months: 1 | 12 };
const object = (value: unknown): RecordValue =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {};
const list = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const identifier = (value: unknown): string => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,160}$/.test(value) ? value : '';
const date = (value: unknown): string | null => typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;

export function configuredOffers(raw: string | undefined): Offer[] {
  const values = list(JSON.parse(raw || '[]')).map(object);
  if (values.length < 2 || values.length > 8 || values.some(value => !identifier(value.id) || ![1, 12].includes(Number(value.months))) ||
      new Set(values.map(value => value.id)).size !== values.length || new Set(values.map(value => Number(value.months))).size !== 2) {
    throw new Error('Configure unique Hubla offers with monthly and annual access');
  }
  return values.map(value => ({ id: value.id as string, months: Number(value.months) as 1 | 12 }));
}

export function readEvent(payload: unknown, offers: Offer[], seller: string) {
  const { type, version, event: source } = object(payload);
  const event = object(source);
  const invoice = object(event.invoice);
  const subscription = object(event.subscription);
  const invoiceEvent = ['invoice.payment_succeeded','invoice.refunded','invoice.payment_failed',
    'invoice.expired','invoice.status_updated'].includes(String(type));
  const subscriptionEvent = ['subscription.activated','subscription.deactivated',
    'subscription.renewal_disabled','subscription.renewal_enabled'].includes(String(type));
  if (!invoiceEvent && !subscriptionEvent) return null;
  if (version !== '2.0.0') throw new Error('Expected a Hubla v2 event');

  const entity = invoiceEvent ? invoice : subscription;
  if (entity.sellerId !== seller) return null;
  const offerIds = new Set(list(event.products).flatMap(product =>
    list(object(product).offers).map(offer => identifier(object(offer).id))));
  const matchingOffers = offers.filter(offer => offerIds.has(offer.id));
  if (!matchingOffers.length) return null;
  if (matchingOffers.length !== 1) throw new Error('More than one MEDCREATE offer in the event');
  const months = matchingOffers[0].months;
  const subscriptionId = identifier(invoiceEvent ? invoice.subscriptionId : subscription.id);
  const changedAt = date(entity.modifiedAt);
  if (!subscriptionId || !changedAt || !Number.isSafeInteger(entity.version) || Number(entity.version) < 1) {
    throw new Error('Invalid Hubla entity identifiers, version or date');
  }
  const base = { subscriptionId, changedAt, version: entity.version };
  if (subscriptionEvent) {
    if (subscription.type !== 'recurring') return null;
    if (Number(subscription.billingCycleMonths) !== months || typeof subscription.autoRenew !== 'boolean') {
      throw new Error('Hubla plan does not match the configured cycle');
    }
    return { ...base, autoRenew: subscription.autoRenew,
      deactivatedAt: subscription.status === 'inactive' ? date(subscription.inactivatedAt) || changedAt : null };
  }

  if (!['sell','renewal'].includes(String(invoice.type)) || invoice.currency !== 'BRL' || invoice.parentInvoiceId) return null;
  const invoiceId = identifier(invoice.id);
  const payer = object(invoice.payer);
  const buyer = object(event.user);
  const rawEmail = payer.email ?? (buyer.id === invoice.payerId ? buyer.email : undefined);
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!invoiceId || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Invalid Hubla invoice or buyer email');
  }
  const billing = { ...base, invoiceId, email, months };
  if (type === 'invoice.payment_succeeded') {
    const amount = object(invoice.amount).totalCents;
    if (invoice.status !== 'paid' || !Number.isSafeInteger(amount) || Number(amount) <= 0) return null;
    const paidAt = list(invoice.statusAt).map(object).filter(change => change.status === 'paid')
      .map(change => date(change.when)).filter((value): value is string => !!value).sort().at(-1) ?? date(invoice.saleDate);
    const dueAt = date(invoice.dueDate);
    if (!paidAt || (invoice.type === 'renewal' && !dueAt)) throw new Error('Missing paid period dates');
    const startsAt = invoice.type === 'renewal' && dueAt && dueAt > paidAt ? dueAt : paidAt;
    return { ...billing, status: 'paid', paidAt, startsAt };
  }
  if (type === 'invoice.refunded' && invoice.status === 'refunded') return { ...billing, status: 'refunded' };
  if (invoice.status === 'chargeback' || invoice.status === 'canceled') return { ...billing, status: invoice.status };
  if ((type === 'invoice.expired' || type === 'invoice.payment_failed') && invoice.status === 'overdue') {
    return { ...billing, status: 'overdue' };
  }
  return null;
}
