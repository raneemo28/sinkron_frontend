import { createId } from '../utils/id';

describe('createId', () => {
  it('should return a string starting with local_', () => {
    const id = createId();
    expect(id).toMatch(/^local_\d+_\d+$/);
  });

  it('should return unique ids on subsequent calls', () => {
    const id1 = createId();
    const id2 = createId();
    expect(id1).not.toBe(id2);
  });

  it('should include a timestamp', () => {
    const id = createId();
    const timestamp = parseInt(id.split('_')[1], 10);
    expect(timestamp).toBeGreaterThan(0);
  });

  it('should increment counter for each call', () => {
    const id1 = createId();
    const id2 = createId();
    const counter1 = parseInt(id1.split('_')[2], 10);
    const counter2 = parseInt(id2.split('_')[2], 10);
    expect(counter2).toBe(counter1 + 1);
  });
});