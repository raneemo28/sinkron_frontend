import { db } from '../client';
import { localCommitment, syncQueue } from '../schema';
import { eq } from 'drizzle-orm';
import { createId } from '../utils/id';

function computeDuration(startTime: string, endTime: string): number {
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  return (endH * 60 + endM) - (startH * 60 + startM);
}

export async function getCommitments() {
  return db.query.localCommitment.findMany();
}

export async function createCommitment(commitment: { habitId?: string; title: string; startTime: string; endTime: string; daysOfWeek: string; intensity?: number }) {
  const id = createId();
  const duration = computeDuration(commitment.startTime, commitment.endTime);
  const payload = {
    title: commitment.title,
    scheduledTime: commitment.startTime,
    duration,
    daysOfWeek: commitment.daysOfWeek,
    intensity: commitment.intensity ?? 1,
  };
  await db.insert(localCommitment).values({ id, ...commitment, isSynced: false });
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_commitment', entityId: id, action: 'create', payload: JSON.stringify(payload) });
  return { id, ...commitment };
}

export async function deleteCommitment(id: string) {
  await db.delete(localCommitment).where(eq(localCommitment.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_commitment', entityId: id, action: 'delete', payload: JSON.stringify({ updatedAt: Date.now() }) });
}

export async function updateCommitment(id: string, data: { title?: string; startTime?: string; endTime?: string; daysOfWeek?: string; intensity?: number }) {
  const existing = await db.query.localCommitment.findFirst({ where: eq(localCommitment.id, id) });
  if (!existing) return getCommitments();

  const startTime = data.startTime ?? existing.startTime;
  const endTime = data.endTime ?? existing.endTime;
  const duration = computeDuration(startTime, endTime);

  const payload = {
    title: data.title ?? existing.title,
    scheduledTime: startTime,
    duration,
    daysOfWeek: data.daysOfWeek ?? existing.daysOfWeek,
    intensity: data.intensity ?? (existing as any).intensity ?? 1,
    updatedAt: Date.now(),
  };

  await db.update(localCommitment).set({ ...data, isSynced: false }).where(eq(localCommitment.id, id));
  await db.insert(syncQueue).values({ id: createId(), entityType: 'local_commitment', entityId: id, action: 'update', payload: JSON.stringify(payload) });
  const updated = await db.query.localCommitment.findFirst({ where: eq(localCommitment.id, id) });
  return updated ?? getCommitments();
}
export async function upsertCommitmentFromBackend(data: {
  id: string;
  habitId?: string;
  title: string;
  startTime: string;
  endTime: string;
  daysOfWeek: string;
  intensity?: number;
}) {
  const existing = await db.query.localCommitment.findFirst({ where: eq(localCommitment.serverId, data.id) });
  const values = {
    habitId: data.habitId ?? null,
    title: data.title,
    startTime: data.startTime,
    endTime: data.endTime,
    daysOfWeek: data.daysOfWeek,
    intensity: data.intensity ?? 1,
    isSynced: true,
  };
  if (existing) {
    await db.update(localCommitment).set(values).where(eq(localCommitment.id, existing.id));
  } else {
    await db.insert(localCommitment).values({ id: createId(), ...values, createdAt: new Date() });
  }
}
