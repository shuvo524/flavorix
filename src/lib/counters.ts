/**
 * Atomic counters — one document per counter in the `counters`
 * collection, incremented with findOneAndUpdate ($inc) so two
 * concurrent requests can never get the same value.
 *
 * Used for order numbers: the old implementation derived the
 * sequence from countDocuments(), which races under concurrent
 * checkouts (two orders, one number). The unique index on
 * orders.orderNumber (see src/lib/indexes.ts) is the backstop, and
 * ensureIndexes() seeds the counter from existing orders so a
 * store that already has orders never reuses a number.
 */
import { getCollection, COLLECTIONS } from "./db";

interface CounterDoc {
  _id: string;
  seq: number;
}

/** Allocate the next value of a named counter (creates it at 1 on first use). */
export async function nextSequence(name: string): Promise<number> {
  const col = await getCollection<CounterDoc>(COLLECTIONS.counters);
  const doc = await col.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  if (!doc) throw new Error(`Could not allocate a sequence for counter "${name}".`);
  return doc.seq;
}
