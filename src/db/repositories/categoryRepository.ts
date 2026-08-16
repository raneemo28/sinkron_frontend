import { db } from '../client';
import { localCategory, syncQueue } from '../schema';
import { eq } from 'drizzle-orm';
import { createId } from '../utils/id';

export async function getCategories() {
  return db.query.localCategory.findMany();
}

export async function createCategory(name: string, serverId?: string) {
  const id = createId();
  await db.insert(localCategory).values({ id, name, serverId, isSynced: false });
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_category', entityId: id, action: 'create', payload: JSON.stringify({ name, serverId }) });
  return { id, name };
}

export async function updateCategory(id: string, name: string) {
  await db.update(localCategory).set({ name }).where(eq(localCategory.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_category', entityId: id, action: 'update', payload: JSON.stringify({ name, updatedAt: Date.now() }) });
}

export async function updateCategoryServerId(id: string, serverId: string) {
  await db.update(localCategory).set({ serverId }).where(eq(localCategory.id, id));
}

export async function deleteCategory(id: string) {
  const existing = await db.query.localCategory.findFirst({ where: eq(localCategory.id, id) });
  await db.delete(localCategory).where(eq(localCategory.id, id));
  await db.insert(syncQueue).values({
    id: createId(),
    entityType: 'local_category',
    entityId: id,
    action: 'delete',
    payload: JSON.stringify({ updatedAt: Date.now(), serverId: existing?.serverId }),
  });
}