import { buildReflectivePrompt, REFLECTIVE_PROMPT_TEMPLATE } from '../reflectivePrompt';

describe('reflectivePrompt', () => {
  it('should include trigger reason in the prompt', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: 'missed_habit_6pm_notification',
      activeHabits: ['Exercise'],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('The user tapped the 6pm reminder notification');
  });

  it('should include active habits in the prompt', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: null,
      activeHabits: ['Exercise', 'Meditation'],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('Exercise; Meditation');
  });

  it('should include upcoming commitments in the prompt', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: null,
      activeHabits: [],
      upcomingCommitments: ['Team meeting on Monday at 9am-10am'],
    });
    expect(prompt).toContain('Team meeting on Monday at 9am-10am');
  });

  it('should handle no trigger reason', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: null,
      activeHabits: [],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('The user opened the reflective journal on their own');
  });

  it('should handle no active habits', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: null,
      activeHabits: [],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('No active habits recorded yet');
  });

  it('should handle no upcoming commitments', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: null,
      activeHabits: [],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('No upcoming commitments recorded');
  });

  it('should handle custom trigger reason', () => {
    const prompt = buildReflectivePrompt({
      triggerReason: 'custom_reason',
      activeHabits: [],
      upcomingCommitments: [],
    });
    expect(prompt).toContain('Session trigger reason: custom_reason.');
  });
});
