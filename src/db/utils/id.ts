let counter = 0;
export function createId(): string {
  return `local_${Date.now()}_${++counter}`;
}