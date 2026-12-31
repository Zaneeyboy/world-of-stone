import 'server-only';
/**
 * The small part of the browser Firestore API that src/lib/server/adminData.ts
 * uses, implemented on the Admin SDK. It lets the admin data code run on the
 * server unchanged, so admin pages never read or write Firestore from the browser.
 */
import {
  FieldValue,
  Timestamp,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QuerySnapshot,
  type Transaction as AdminTransaction,
  type WhereFilterOp,
} from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';

export { Timestamp };

/** Stand-in for the browser `db` handle; every call below uses the Admin SDK. */
export const db = { __admin: true } as const;
type Db = typeof db;

export type QueryConstraint = (q: Query) => Query;

export function collection(_db: Db, path: string): CollectionReference {
  return adminDb.collection(path);
}

export function doc(first: Db | CollectionReference, path?: string, id?: string): DocumentReference {
  if (first !== db) {
    const col = first as CollectionReference;
    return path ? col.doc(path) : col.doc();
  }
  if (!path) throw new Error('doc() needs a path');
  return id ? adminDb.collection(path).doc(id) : adminDb.doc(path);
}

export function where(field: string, op: WhereFilterOp, value: unknown): QueryConstraint {
  return (q) => q.where(field, op, value);
}

export function orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): QueryConstraint {
  return (q) => q.orderBy(field, direction);
}

export function limit(count: number): QueryConstraint {
  return (q) => q.limit(count);
}

export function query(base: Query, ...constraints: QueryConstraint[]): Query {
  return constraints.reduce((q, apply) => apply(q), base);
}

/** Browser snapshots expose `exists()` as a method; the Admin SDK uses a property. */
export interface CompatDocSnapshot<T = DocumentData> {
  id: string;
  ref: DocumentReference;
  exists(): boolean;
  data(): T | undefined;
  get(field: string): unknown;
}

function wrapDoc(snap: DocumentSnapshot): CompatDocSnapshot {
  return {
    id: snap.id,
    ref: snap.ref,
    exists: () => snap.exists,
    data: () => snap.data(),
    get: (field: string) => snap.get(field),
  };
}

/** A document from a query always exists, so its data() is never undefined. */
export interface CompatQueryDocSnapshot extends CompatDocSnapshot {
  data(): DocumentData;
}

export interface CompatQuerySnapshot {
  docs: CompatQueryDocSnapshot[];
  empty: boolean;
  size: number;
  forEach(callback: (doc: CompatQueryDocSnapshot) => void): void;
}

function wrapQuery(snap: QuerySnapshot): CompatQuerySnapshot {
  const docs = snap.docs.map((d) => ({ ...wrapDoc(d), data: () => d.data() }));
  return { docs, empty: snap.empty, size: snap.size, forEach: (callback) => docs.forEach(callback) };
}

export async function getDoc(ref: DocumentReference): Promise<CompatDocSnapshot> {
  return wrapDoc(await ref.get());
}

export async function getDocs(q: Query): Promise<CompatQuerySnapshot> {
  return wrapQuery(await q.get());
}

export async function addDoc(col: CollectionReference, data: DocumentData): Promise<DocumentReference> {
  return col.add(data);
}

export async function setDoc(ref: DocumentReference, data: DocumentData, options?: { merge?: boolean }): Promise<void> {
  await (options ? ref.set(data, options) : ref.set(data));
}

export async function updateDoc(ref: DocumentReference, data: DocumentData): Promise<void> {
  await ref.update(data);
}

export async function deleteDoc(ref: DocumentReference): Promise<void> {
  await ref.delete();
}

export const serverTimestamp = () => FieldValue.serverTimestamp();
export const increment = (n: number) => FieldValue.increment(n);
export const arrayUnion = (...values: unknown[]) => FieldValue.arrayUnion(...values);
export const deleteField = () => FieldValue.delete();

export interface Transaction {
  get(ref: DocumentReference): Promise<CompatDocSnapshot>;
  set(ref: DocumentReference, data: DocumentData, options?: { merge?: boolean }): Transaction;
  update(ref: DocumentReference, data: DocumentData): Transaction;
  delete(ref: DocumentReference): Transaction;
}

function wrapTransaction(tx: AdminTransaction): Transaction {
  const wrapped: Transaction = {
    get: async (ref) => wrapDoc(await tx.get(ref)),
    set: (ref, data, options) => {
      if (options) tx.set(ref, data, options);
      else tx.set(ref, data);
      return wrapped;
    },
    update: (ref, data) => {
      tx.update(ref, data);
      return wrapped;
    },
    delete: (ref) => {
      tx.delete(ref);
      return wrapped;
    },
  };
  return wrapped;
}

export function runTransaction<T>(_db: Db, run: (tx: Transaction) => Promise<T>): Promise<T> {
  return adminDb.runTransaction((tx) => run(wrapTransaction(tx)));
}
