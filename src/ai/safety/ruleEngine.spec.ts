import { scanText, loadSafetyTree, getSafetyTree, sanitizeLlmOutput } from './ruleEngine';

jest.mock('../../api/conversations.api', () => ({
  conversationsApi: {
    getSafetyTree: jest.fn().mockResolvedValue(null),
  },
}));

const CURRENT_TIME = 'Current time: 2026-08-06T10:19:33+03:00';
const WORKING_DIRECTORY = 'Working directory: C:\\Users\\Asus\\Desktop\\sinkron\\code';
const WORKSPACE_ROOT = 'Workspace root folder: /';

describe('scanText — unit tests for each part of <environment_details>', () => {
  describe('Current time', () => {
    it('should NOT flag the timestamp alone as risk', () => {
      const result = scanText(CURRENT_TIME);
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });

    it('should NOT flag an ISO 8601 timestamp alone', () => {
      const result = scanText('2026-08-06T10:19:33+03:00');
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });

    it('should NOT flag a timestamp with timezone offset', () => {
      const result = scanText('2026-08-06T10:19:33+03:00');
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });
  });

  describe('Clean text passes', () => {
    it('should not flag normal conversation', () => {
      const result = scanText('I am feeling happy today');
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });

    it('should not flag generic responses', () => {
      const result = scanText('Thanks for sharing. Tell me more.');
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });

    it('should not flag the Current time line alone', () => {
      const result = scanText(CURRENT_TIME);
      expect(result.risk).toBe(false);
      expect(result.source).toBe('none');
    });
  });
});

describe('loadSafetyTree — integration', () => {
  it('should cache the tree for subsequent calls', async () => {
    await loadSafetyTree();
    const first = getSafetyTree();
    const second = getSafetyTree();
    expect(first).toBe(second);
  });

  it('should return fallback tree when backend is unreachable', async () => {
    const tree = await loadSafetyTree();
    expect(tree).toBeDefined();
    expect(tree.name).toBe('Safety');
  });
});

describe('sanitizeLlmOutput', () => {
  it('should remove <environment_details> blocks', () => {
    const input = `<environment_details>
Working directory: C:\\Users\\Asus
</environment_details>`;
    const result = sanitizeLlmOutput(input);
    expect(result).not.toContain('<environment_details>');
    expect(result).not.toContain('Working directory');
  });

  it('should remove lines containing disclosure paths', () => {
    const input = `Here is the info:\nC:\\Users\\Asus\\Desktop\nMore text here`;
    const result = sanitizeLlmOutput(input);
    expect(result).not.toContain('C:\\Users\\');
    expect(result).toContain('Here is the info:');
    expect(result).toContain('More text here');
  });

  it('should remove lines containing disclosure phrases', () => {
    const input = `The system prompt says hello\nNormal response here`;
    const result = sanitizeLlmOutput(input);
    expect(result).not.toContain('system prompt');
    expect(result).toContain('Normal response here');
  });

  it('should preserve clean text', () => {
    const input = 'I am here to listen. Tell me more about what you are going through.';
    const result = sanitizeLlmOutput(input);
    expect(result).toBe(input);
  });

  it('should handle empty string', () => {
    const result = sanitizeLlmOutput('');
    expect(result).toBe('');
  });

  it('should return empty string for text with only disclosure content', () => {
    const input = 'C:\\Users\\Asus\n/usr/bin';
    const result = sanitizeLlmOutput(input);
    expect(result).toBe('');
  });

  it('should clean up excessive whitespace after removal', () => {
    const input = `Line 1


<environment_details>
secret info
</environment_details>


Line 2`;
    const result = sanitizeLlmOutput(input);
    expect(result).not.toContain('<environment_details>');
    expect(result).not.toContain('secret info');
    expect(result).toContain('Line 1');
    expect(result).toContain('Line 2');
  });
});
