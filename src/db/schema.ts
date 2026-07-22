import { relations } from 'drizzle-orm';
import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  decimal,
  timestamp,
  date,
  unique,
} from 'drizzle-orm/pg-core';

export const shops = pgTable('shops', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address'),
  gstNumber: varchar('gst_number', { length: 50 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: varchar('firebase_uid', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  role: varchar('role', { length: 50 }).notNull().default('CASHIER'), // SUPER_ADMIN, SHOP_MANAGER, CASHIER, ACCOUNTANT
  shopId: integer('shop_id').references(() => shops.id),
  createdAt: timestamp('created_at').defaultNow(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }).unique(),
  email: varchar('email', { length: 255 }),
  loyaltyPoints: integer('loyalty_points').default(0),
  ledgerBalance: decimal('ledger_balance', { precision: 10, scale: 2 }).default('0.00'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  sku: varchar('sku', { length: 100 }).notNull().unique(),
  category: varchar('category', { length: 100 }),
  basePrice: decimal('base_price', { precision: 10, scale: 2 }).notNull(),
  taxRate: decimal('tax_rate', { precision: 5, scale: 2 }).notNull(),
  reorderPoint: integer('reorder_point').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const inventory = pgTable(
  'inventory',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id)
      .notNull(),
    shopId: integer('shop_id')
      .references(() => shops.id)
      .notNull(),
    quantity: integer('quantity').default(0).notNull(),
    batchNumber: varchar('batch_number', { length: 100 }),
    expiryDate: date('expiry_date'),
  },
  (t) => ({
    unq: unique().on(t.productId, t.shopId, t.batchNumber),
  })
);

export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  invoiceNumber: varchar('invoice_number', { length: 100 }).notNull().unique(),
  shopId: integer('shop_id')
    .references(() => shops.id)
    .notNull(),
  customerId: integer('customer_id').references(() => customers.id),
  cashierId: integer('cashier_id')
    .references(() => users.id)
    .notNull(),
  subtotal: decimal('subtotal', { precision: 10, scale: 2 }).notNull(),
  taxTotal: decimal('tax_total', { precision: 10, scale: 2 }).notNull(),
  discount: decimal('discount', { precision: 10, scale: 2 }).default('0.00'),
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar('payment_method', { length: 50 }),
  status: varchar('status', { length: 50 }).default('COMPLETED'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const invoiceItems = pgTable('invoice_items', {
  id: serial('id').primaryKey(),
  invoiceId: integer('invoice_id')
    .references(() => invoices.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }).notNull(),
  taxAmount: decimal('tax_amount', { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal('total_price', { precision: 10, scale: 2 }).notNull(),
});

export const expenses = pgTable('expenses', {
  id: serial('id').primaryKey(),
  shopId: integer('shop_id')
    .references(() => shops.id)
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id),
  category: varchar('category', { length: 100 }).notNull(), // Rent, Electricity, Maintenance, Raw Materials, Other
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  description: text('description'),
  expenseDate: timestamp('expense_date').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});


// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  shop: one(shops, { fields: [users.shopId], references: [shops.id] }),
  invoices: many(invoices),
  expenses: many(expenses),
}));

export const shopsRelations = relations(shops, ({ many }) => ({
  users: many(users),
  inventory: many(inventory),
  invoices: many(invoices),
  expenses: many(expenses),
}));

export const productsRelations = relations(products, ({ many }) => ({
  inventory: many(inventory),
  invoiceItems: many(invoiceItems),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  product: one(products, { fields: [inventory.productId], references: [products.id] }),
  shop: one(shops, { fields: [inventory.shopId], references: [shops.id] }),
}));

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  shop: one(shops, { fields: [invoices.shopId], references: [shops.id] }),
  customer: one(customers, { fields: [invoices.customerId], references: [customers.id] }),
  cashier: one(users, { fields: [invoices.cashierId], references: [users.id] }),
  items: many(invoiceItems),
}));

export const invoiceItemsRelations = relations(invoiceItems, ({ one }) => ({
  invoice: one(invoices, { fields: [invoiceItems.invoiceId], references: [invoices.id] }),
  product: one(products, { fields: [invoiceItems.productId], references: [products.id] }),
}));
