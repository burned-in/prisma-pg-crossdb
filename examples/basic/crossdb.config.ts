import { defineCrossDb, env } from '@bunin/prisma-pg-crossdb';

export default defineCrossDb([
  {
    name: 'billing',
    url: env('BILLING_DATABASE_URL'),
    remoteSchema: 'public',
    modelPrefix: 'Billing',
    version: 'v202606081230',
    tables: [
      {
        table: 'Invoice',
        model: 'BillingInvoice',
        columns: [
          { name: 'id', type: 'String', id: true },
          { name: 'userId', type: 'String' },
          { name: 'amount', type: 'Decimal' },
        ],
      },
      {
        table: 'Payment',
        model: 'BillingPayment',
        columns: [
          { name: 'id', type: 'String', id: true },
          { name: 'invoiceId', type: 'String' },
          { name: 'amount', type: 'Decimal' },
        ],
      },
    ],
    relations: [
      {
        name: 'UserBillingInvoices',
        from: 'public.User',
        to: 'billing.Invoice',
        kind: 'hasMany',
        as: 'invoices',
        backAs: 'user',
        fields: {
          id: 'userId',
        },
      },
    ],
  },
]);
