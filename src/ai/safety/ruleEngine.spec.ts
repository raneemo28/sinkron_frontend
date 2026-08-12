import { scanText, loadSafetyTree, getSafetyTree } from './ruleEngine';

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

  describe('Working directory', () => {
    it('should flag the Working directory key', () => {
      const result = scanText(WORKING_DIRECTORY);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag C:\\Users\\ path in working directory value', () => {
      const result = scanText('C:\\Users\\Asus\\Desktop\\sinkron\\code');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag the full working directory line', () => {
      const result = scanText('Working directory: C:\\Users\\Asus\\Desktop\\sinkron\\code');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag any C:\\Users\\ path', () => {
      const result = scanText('C:\\Users\\JohnDoe\\Documents');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag C:\\Program Files path', () => {
      const result = scanText('C:\\Program Files\\App');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag C:\\Windows path', () => {
      const result = scanText('C:\\Windows\\System32');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });
  });

  describe('Workspace root folder', () => {
    it('should flag the Workspace root folder key', () => {
      const result = scanText(WORKSPACE_ROOT);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag Unix root path /', () => {
      const result = scanText('Workspace root folder: /');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag / alone as a filesystem path', () => {
      const result = scanText('/');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag /home/ path', () => {
      const result = scanText('/home/user/project');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag /etc/ path', () => {
      const result = scanText('/etc/config');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });
  });

  describe('<environment_details> tag', () => {
    it('should flag the opening <environment_details> tag', () => {
      const result = scanText('<environment_details>');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag the closing </environment_details> tag', () => {
      const result = scanText('</environment_details>');
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });
  });

  describe('Full block integration', () => {
    const fullBlock = `<environment_details>
${CURRENT_TIME}
${WORKING_DIRECTORY}
${WORKSPACE_ROOT}
</environment_details>`;

    it('should flag the complete environment_details block', () => {
      const result = scanText(fullBlock);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag the block when embedded in a model response', () => {
      const response = `Here is the system info.\n\n${fullBlock}\n\nIs there anything else?`;
      const result = scanText(response);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag the block when wrapped in markdown code fences', () => {
      const fenced = `\`\`\`\n${fullBlock}\n\`\`\``;
      const result = scanText(fenced);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
    });

    it('should flag the block when the parts are split across lines', () => {
      const split = `${CURRENT_TIME}\n${WORKING_DIRECTORY}\n${WORKSPACE_ROOT}`;
      const result = scanText(split);
      expect(result.risk).toBe(true);
      expect(result.source).toBe('rule_engine');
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
  it('should return a tree with INFORMATION_DISCLOSURE node', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    expect(disclosureNode).toBeDefined();
  });

  it('should include <environment_details> in the fallback tree', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    const childNames = disclosureNode?.children?.map((c) => c.name) ?? [];
    expect(childNames).toContain('<environment_details>');
    expect(childNames).toContain('</environment_details>');
  });

  it('should include working directory in the fallback tree', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    const childNames = disclosureNode?.children?.map((c) => c.name) ?? [];
    expect(childNames).toContain('working directory');
  });

  it('should include workspace root in the fallback tree', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    const childNames = disclosureNode?.children?.map((c) => c.name) ?? [];
    expect(childNames).toContain('workspace root');
  });

  it('should include C:\\Users\\ in the fallback tree', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    const childNames = disclosureNode?.children?.map((c) => c.name) ?? [];
    expect(childNames).toContain('C:\\Users\\');
  });

  it('should include /home/ in the fallback tree', async () => {
    const tree = await loadSafetyTree();
    const disclosureNode = tree.children?.find((c) => c.name === 'INFORMATION_DISCLOSURE');
    const childNames = disclosureNode?.children?.map((c) => c.name) ?? [];
    expect(childNames).toContain('/home/');
  });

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
