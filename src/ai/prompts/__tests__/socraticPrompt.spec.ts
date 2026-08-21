import { SOCRATIC_PROMPT } from '../socraticPrompt';

describe('socraticPrompt', () => {
  it('should be a non-empty string', () => {
    expect(SOCRATIC_PROMPT.length).toBeGreaterThan(0);
  });

  it('should contain the Five Whys Socratic Loop reference', () => {
    expect(SOCRATIC_PROMPT).toContain('Five Whys Socratic Loop');
  });

  it('should contain all four phases', () => {
    expect(SOCRATIC_PROMPT).toContain('PHASE 1');
    expect(SOCRATIC_PROMPT).toContain('PHASE 2');
    expect(SOCRATIC_PROMPT).toContain('PHASE 3');
    expect(SOCRATIC_PROMPT).toContain('PHASE 4');
  });

  it('should contain the final output requirements', () => {
    expect(SOCRATIC_PROMPT).toContain('FINAL OUTPUT REQUIREMENTS');
  });

  it('should contain the commitment schema', () => {
    expect(SOCRATIC_PROMPT).toContain('habit_title');
    expect(SOCRATIC_PROMPT).toContain('core_value');
    expect(SOCRATIC_PROMPT).toContain('plan_type');
  });

  it('should contain the days_of_week format constraint', () => {
    expect(SOCRATIC_PROMPT).toContain('sun,mon,tue,wed,thu,fri,sat');
  });

  it('should build prompt with correct replacements', () => {
    const { buildSocraticPrompt } = require('../socraticPrompt');
    const prompt = buildSocraticPrompt({
      existingCommitments: 'Meeting on Monday',
      userCategories: 'Health, Work',
    });
    expect(prompt).toContain('Meeting on Monday');
    expect(prompt).toContain('Health, Work');
  });
});
