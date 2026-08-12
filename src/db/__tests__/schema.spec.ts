import * as schema from '../schema';

describe('DB schema', () => {
  const DRIZZLE_NAME = Symbol.for('drizzle:Name');

  it('should define localUser table', () => {
    expect(schema.localUser).toBeDefined();
    expect((schema.localUser as any)[DRIZZLE_NAME]).toBe('local_user');
  });

  it('should define localCategory table', () => {
    expect(schema.localCategory).toBeDefined();
    expect((schema.localCategory as any)[DRIZZLE_NAME]).toBe('local_category');
  });

  it('should define localHabit table', () => {
    expect(schema.localHabit).toBeDefined();
    expect((schema.localHabit as any)[DRIZZLE_NAME]).toBe('local_habit');
  });

  it('should define localCommitment table', () => {
    expect(schema.localCommitment).toBeDefined();
    expect((schema.localCommitment as any)[DRIZZLE_NAME]).toBe('local_commitment');
  });

  it('should define localCompletionLog table', () => {
    expect(schema.localCompletionLog).toBeDefined();
    expect((schema.localCompletionLog as any)[DRIZZLE_NAME]).toBe('local_completion_log');
  });

  it('should define localConversation table', () => {
    expect(schema.localConversation).toBeDefined();
    expect((schema.localConversation as any)[DRIZZLE_NAME]).toBe('local_conversation');
  });

  it('should define localMessage table', () => {
    expect(schema.localMessage).toBeDefined();
    expect((schema.localMessage as any)[DRIZZLE_NAME]).toBe('local_message');
  });

  it('should define localEntryAnalysis table', () => {
    expect(schema.localEntryAnalysis).toBeDefined();
    expect((schema.localEntryAnalysis as any)[DRIZZLE_NAME]).toBe('local_entry_analysis');
  });

  it('should define syncQueue table', () => {
    expect(schema.syncQueue).toBeDefined();
    expect((schema.syncQueue as any)[DRIZZLE_NAME]).toBe('sync_queue');
  });

  it('should define localSession table', () => {
    expect(schema.localSession).toBeDefined();
    expect((schema.localSession as any)[DRIZZLE_NAME]).toBe('local_session');
  });
});