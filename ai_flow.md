# Habit Creation Flow — AI-Driven Socratic Onboarding

## Overview

Habit creation in this app is **not** a manual form submission. It is an AI-guided conversation where the user talks to the "Sinkron Habit Architect" through a structured **Four-Phase Socratic Loop**. The LLM extracts the user's core motivation, suggests habits, helps select a plan type, and optionally schedules a weekly commitment. Once the AI produces a structured JSON payload, the conversation is finalized and the habit is created via the backend API.

---

## High-Level Flow

```
User taps "Add Habit"
        │
        ▼
Navigate to SocraticLoopScreen (Journal Stack)
        │
        ▼
ConversationSession starts (localConversation record created)
        │
        ▼
AI guides user through 4 phases (Socratic questioning)
        │
        ▼
AI emits final JSON block with habit details
        │
        ▼
Auto-finalize OR user taps "Create Habit"
        │
        ▼
ConversationFinalizer parses JSON → habitsApi.create()
        │
        ▼
Conversation marked finalized → navigate back to Habits tab
```

---

## Step-by-Step Detailed Flow

### 1. Entry Point — `HabitList.tsx`

**File:** `src/features/habits/HabitList.tsx`

The user is on the **Habits** tab. They tap the **"Add Habit"** button.

```tsx
function handleCreateHabit() {
  navigation.navigate('Journal', {
    screen: 'SocraticLoopScreen',
    params: { type: 'socratic_questioning' }
  });
}
```

**Key detail:** The app does **not** open a manual "New Habit" form. Instead, it navigates to the `Journal` tab's `SocraticLoopScreen` with `type: 'socratic_questioning'`.

---

### 2. Navigation Stack

**Files:**
- `src/navigation/AppTabs.tsx` — Bottom tabs: Home, Habits, Journal, Insights, Profile
- `src/navigation/stacks/JournalStack.tsx` — Journal stack containing `JournalHome`, `ConversationScreen`, `SocraticLoopScreen`
- `src/navigation/RootStackParamList.ts` — Type definitions for all route params

The navigation hierarchy is:

```
RootStack
 └── Main
     └── AppTabs
         └── Journal (tab)
             └── JournalStack
                 └── SocraticLoopScreen  ← user lands here
```

---

### 3. Screen Initialization — `SocraticLoopScreen.tsx`

**File:** `src/features/journal/SocraticLoopScreen.tsx`

The screen renders a chat interface (messages, text input, mic button, skip button, send button).

It uses the `useConversation` hook:

```tsx
const {
  text, setText, messages, loading, risk, setRisk,
  recording, setRecording, send, handleVoicePress,
  handleSkip, handleFinalize, headerTitle, finalizeText,
  showDeviceWarning, dismissDeviceWarning, modelLoadError,
  clearModelLoadError, dismissCrisis,
} = useConversation({
  type: 'socratic_questioning',
  triggerReason,
  onFinalizeSuccess: () => {
    setTimeout(() => {
      navigation.navigate('Habits');
    }, 1500);
  },
});
```

**`onFinalizeSuccess` callback:** After the habit is created, the user is automatically navigated back to the **Habits** tab after a 1.5-second delay.

---

### 4. Conversation Store Initialization — `conversationStore.ts`

**File:** `src/store/conversationStore.ts`

`useConversation` calls `store.initSession()`:

```tsx
store.initSession(userId, type, triggerReason, onFinalizeSuccess)
```

**What `initSession` does:**

1. Resets all conversation state (`text`, `messages`, `loading`, `risk`, `recording`, etc.)
2. Calls `startSession()` from `conversationRepository.ts` to create a new `localConversation` DB record
3. Loads existing messages for the session (if any)
4. Loads the safety rule tree (`loadSafetyTree()`)
5. Checks for crisis blocks (if user was recently blocked for safety)
6. Checks device tier — if device can't handle real models, shows `DeviceCapabilityWarning`
7. Attempts to load AI models (`lifecycle.loadForConversation()`) in the background
8. If model loading fails, surfaces the error via `modelLoadError` state

---

### 5. Database Session Creation — `conversationRepository.ts`

**File:** `src/db/repositories/conversationRepository.ts`

```tsx
export async function startSession(userId: string, type: string, triggerReason?: string) {
  const id = createId();
  await db.insert(localConversation).values({
    id, userId, type, triggerReason, isSynced: false
  });
  await db.insert(syncQueue).values({
    id: createId(),
    entityType: 'local_conversation',
    entityId: id,
    action: 'create',
    payload: JSON.stringify({ updatedAt: Date.now() })
  });
  return { id, userId, type, status: 'active', triggerReason };
}
```

**Key points:**
- A new `localConversation` row is inserted with `type = 'socratic_questioning'`
- A `syncQueue` entry is created so the conversation is synced to the server when connectivity is available
- The `localConversation` table schema (from `src/db/schema.ts`):
  ```ts
  localConversation: {
    id, userId, type, status, triggerReason,
    isSynced, serverId, createdAt
  }
  ```

---

### 6. AI Conversation Loop — `conversationStore.ts` → `Orchestrator`

**Files:**
- `src/store/conversationStore.ts` — `send()` method
- `src/ai/orchestrator.ts` — `Orchestrator.processUserTurn()`

When the user taps **Send**, `store.send()` is called:

```tsx
const result = await orchestratorInstance.processUserTurn(userMsg, conversationId, type);
```

#### Inside `Orchestrator.processUserTurn()`:

**Step A — Safety Check (Rule Engine):**
```tsx
const ruleHit = scanText(text);
if (ruleHit.risk) return { risk: true, source: ruleHit.source };
```
The `scanText` function (from `src/ai/safety/ruleEngine.ts`) checks for prompt injection patterns like `<environment_details>` blocks. If detected, the conversation is blocked immediately.

**Step B — BERT Classifier Inference:**
```tsx
const classification = await this.lifecycle.getClassifier().classify(text);
```
The on-device BERT classifier classifies the user's emotional state. If the label is `'Suicidal'` or the score is below `-0.6`, the conversation is flagged as risk.

**Step C — Store User Message:**
```tsx
await addMessage(conversationId, 'user', text);
```
The user's message is persisted to `localMessage` in SQLite.

**Step D — Build System Prompt:**
```tsx
const systemPrompt = await this.buildSystemPrompt(conversationId, type);
```
For `socratic_questioning`, the `SocraticPromptStrategy` builds the prompt. It fetches:
- Existing commitments (to avoid scheduling conflicts in Phase 4)
- User categories (so the AI can assign a valid `category_id` in the final JSON)

The prompt itself (`src/ai/prompts/socraticPrompt.ts`) instructs the LLM to act as the "Sinkron Habit Architect" and guides it through **4 strict phases**:

1. **Phase 1 — Five Whys Socratic Loop:** Ask "Why?" up to 5 times to extract the user's core emotional driver/value. User can skip at any time.
2. **Phase 2 — Habit Suggestion:** Propose 2-3 actionable habits aligned with the core value.
3. **Phase 3 — Restricted Plan Selection:** User chooses one of three plan types:
   - `Consistent` — steady, balanced frequency
   - `Build` — high-frequency / progressive overload
   - `Challenge` — intense, short-term transformation
4. **Phase 4 — Commitment & Scheduling:** Ask if the user wants to block a time slot. Propose `scheduled_time`, `duration_minutes`, and `days_of_week` that avoid conflicts with existing commitments.

**Step E — LLM Completion:**
```tsx
llmResult = await this.lifecycle.getLlm().completion({
  systemPrompt, history, userTurn: text
});
```
The on-device LLM (Qwen 2.5 1.5B) generates the assistant's reply.

**Step F — Output Safety Retry Loop:**
```tsx
for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
  const outputRuleHit = scanText(llmResult.reply);
  if (outputRuleHit.risk) return { risk: true, source: outputRuleHit.source };

  const outputClassification = await this.lifecycle.getClassifier().classify(llmResult.reply);
  if (outputClassification.label === 'disappointed') {
    // Retry with rephrase instruction
    llmResult = await this.lifecycle.getLlm().completion({
      systemPrompt, history,
      userTurn: `${text}\n\nrephrase your output to be more positive...`
    });
    continue;
  }
  break;
}
```
The LLM's output is checked again for safety. If the classifier labels it `'disappointed'`, the LLM is asked to rephrase (up to 3 retries).

**Step G — Store Assistant Message & Analysis:**
```tsx
const assistantMessageId = await addMessage(conversationId, 'assistant', llmResult.reply);
const cbtTechnique = CbtTechniqueDetector.detect(llmResult.reply);
await saveEntryAnalysis(assistantMessageId, classification.score, classification.label, cbtTechnique);
```

**Step H — Parse Final JSON:**
```tsx
const finalizeData = tryParseFinalJson(llmResult.reply);
```
The orchestrator looks for the **last JSON block** in the LLM's reply. If it contains `habit_title`, the system knows the conversation has reached the final output stage.

**Step I — Return Result:**
```tsx
return {
  risk: false, source: 'none',
  reply: llmResult.reply,
  moodPoint: classification.score,
  toneTag: classification.label,
  finalizeData,  // contains habit_title, plan_type, etc.
};
```

---

### 7. Auto-Finalize Trigger — `conversationStore.ts`

**File:** `src/store/conversationStore.ts` — inside `send()`

```tsx
if (
  type === 'socratic_questioning' &&
  result.finalizeData?.habit_title &&
  !lifecycle.getLlmFallbackUsed()
) {
  setTimeout(() => get().handleFinalize(), 1500);
}
```

When the real LLM (not the mock fallback) produces a `habit_title` in the JSON block, the system **automatically** triggers finalization after 1.5 seconds. The user sees the final confirmation message, then the habit is created without requiring an extra button tap.

**Note:** If the device is in mock/fallback mode, auto-finalize is skipped because the mock LLM cannot produce valid habit JSON.

---

### 8. Manual Finalize — `handleFinalize()`

**File:** `src/store/conversationStore.ts`

The user can also tap the **"Create Habit"** button (the `finalizeText` button in the input row). This calls:

```tsx
handleFinalize: async () => {
  const { conversationId, finalizing, type, onFinalizeSuccess } = get();
  if (!conversationId || finalizing) return;
  setFinalizing(true);
  try {
    if (!orchestratorInstance) orchestratorInstance = new Orchestrator();
    await orchestratorInstance.finalizeConversation(conversationId, type);
    // ... show success alert ...
    if (onFinalizeSuccess) onFinalizeSuccess();
  } catch { ... }
}
```

---

### 9. Conversation Finalization — `ConversationFinalizer`

**File:** `src/ai/finalization/conversationFinalizer.ts`

`Orchestrator.finalizeConversation()` delegates to `ConversationFinalizer.finalize()`:

```tsx
async finalize(conversationId: string, type: string): Promise<void> {
  const conversation = await db.query.localConversation.findFirst({
    where: eq(localConversation.id, conversationId),
  });
  if (!conversation) return;

  if (type === 'socratic_questioning') {
    await this.finalizeSocratic(conversationId);
  }
  if (type === 'reflective_journal') {
    await this.finalizeReflectiveJournal(conversationId);
  }

  await db.update(localConversation)
    .set({ status: 'finalized' })
    .where(eq(localConversation.id, conversationId));
}
```

#### `finalizeSocratic()` — The Habit Creation Logic

```tsx
private async finalizeSocratic(conversationId: string): Promise<void> {
  // 1. Fetch all messages for this conversation
  const messages = await db.query.localMessage.findMany({
    where: eq(localMessage.conversationId, conversationId),
  });

  // 2. Get the LAST assistant message
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  if (!lastAssistant) return;

  // 3. Parse the JSON block from the assistant's final reply
  const parsed = tryParseFinalJson(lastAssistant.content);
  if (!parsed || !parsed.habit_title) return;

  // 4. Resolve category_id
  let categoryId = parsed.category_id;
  if (!categoryId) {
    const cats = await this.getUserCategories();
    if (cats.length === 0) {
      const created = await categoriesApi.create({ name: 'Default' });
      categoryId = created.data.id;
    } else {
      categoryId = cats[0].id;
    }
  }

  // 5. Determine commitment fields
  const hasCommitment = parsed.commitment === true;

  // 6. Create the habit via remote API
  await habitsApi.create({
    categoryId: categoryId!,
    title: parsed.habit_title,
    coreValue: parsed.core_value,
    planType: (parsed.plan_type as "CONSISTENT" | "BUILD" | "CHALLENGE") || "CONSISTENT",
    intensity: hasCommitment ? parsed.commitment_intensity : undefined,
    duration: hasCommitment ? parsed.schedule?.duration_minutes : undefined,
    daysOfWeek: hasCommitment ? (parsed.schedule?.days_of_week || 'MON,TUE,WED,THU,FRI,SAT,SUN') : undefined,
    scheduledTime: hasCommitment ? (to24Hour(parsed.schedule?.scheduled_time) ?? undefined) : undefined,
  });
}
```

**Expected JSON schema from LLM:**
```json
{
  "habit_title": "15-minute morning walk",
  "core_value": "Physical Vitality and Efficiency",
  "plan_type": "Consistent",
  "category_id": "cat-123",
  "commitment": true,
  "commitment_intensity": 3,
  "schedule": {
    "scheduled_time": "7:30 AM",
    "duration_minutes": 15,
    "days_of_week": "mon,tue,wed,thu,fri"
  }
}
```

**Helper — `to24Hour()`:**
Converts 12-hour format (`"7:30 AM"`) to 24-hour format (`"07:30"`) for the API.

**Category fallback:**
If the LLM doesn't provide a `category_id`, the finalizer fetches the user's categories. If none exist, it creates a `"Default"` category via `categoriesApi.create()`.

---

### 10. Habit Creation via API — `habitsApi.create()`

**File:** `src/api/habits.api.ts`

```tsx
create: (payload: {
  categoryId: string,
  title: string,
  coreValue: string,
  planType: "CONSISTENT" | "BUILD" | "CHALLENGE",
  intensity?: number,
  duration?: number,
  daysOfWeek?: string,
  scheduledTime?: string
}) => api.post('/habits', payload),
```

**File:** `src/api/client.ts`

The `api` client is an Axios instance with:
- `baseURL` from `API_BASE_URL` config
- `Accept-Language` header set from i18n
- `Authorization: Bearer <access_token>` from `expo-secure-store`
- 401 auto-refresh using `refresh_token`

The habit is created on the **server**. The app currently does **not** store the server response locally in the finalizer (the local `createHabit` in `habitRepository.ts` is only used in tests).

---

### 11. Post-Creation Navigation

After `handleFinalize()` completes successfully:

```tsx
// In conversationStore.ts
Alert.alert(i18n.t('common.ok', 'OK'), i18n.t('journal.habitCreated', 'Habit created!'));

if (onFinalizeSuccess) {
  onFinalizeSuccess();
}
```

The `onFinalizeSuccess` callback (defined in `SocraticLoopScreen.tsx`) navigates back to the Habits tab:

```tsx
onFinalizeSuccess: () => {
  setTimeout(() => {
    navigation.navigate('Habits');
  }, 1500);
}
```

When the user returns to `HabitList`, `useHabits()` refetches habits from local SQLite via `getHabits()`.

---

### 12. Sync Queue (Background)

**Files:**
- `src/db/repositories/conversationRepository.ts` — enqueues `local_conversation` sync
- `src/ai/orchestrator.ts` — enqueues `local_entry_analysis` sync
- `src/sync/syncQueue.ts` — drains sync queue when network is available
- `src/sync/netListener.ts` — listens for network connectivity and triggers `drainSyncQueue()`

All local changes (conversation, messages, entry analyses) are queued in `syncQueue` and pushed to the server when the device regains connectivity.

---

## Key Files Summary

| File | Role in Habit Creation |
|------|----------------------|
| `src/features/habits/HabitList.tsx` | Entry point; "Add Habit" button navigates to AI chat |
| `src/navigation/stacks/JournalStack.tsx` | Registers `SocraticLoopScreen` |
| `src/features/journal/SocraticLoopScreen.tsx` | Chat UI; wires `useConversation` hook |
| `src/features/journal/hooks/useConversation.ts` | React hook bridging UI to `conversationStore` |
| `src/store/conversationStore.ts` | Zustand store managing conversation state, sending messages, finalizing |
| `src/db/repositories/conversationRepository.ts` | Creates `localConversation` + sync queue entry |
| `src/ai/orchestrator.ts` | Core AI pipeline: safety checks, classifier, LLM, retry logic, JSON parsing |
| `src/ai/prompts/socraticPrompt.ts` | The system prompt defining the 4-phase Socratic flow |
| `src/ai/finalization/conversationFinalizer.ts` | Parses final JSON and calls `habitsApi.create()` |
| `src/api/habits.api.ts` | Axios wrapper for `POST /habits` |
| `src/api/client.ts` | Axios instance with auth interceptors |
| `src/db/schema.ts` | SQLite table definitions (`localHabit`, `localConversation`, `localMessage`, etc.) |
| `src/db/repositories/habitRepository.ts` | Local habit CRUD + streak calculation (used for reading/editing/completing, not AI creation) |
| `src/sync/syncQueue.ts` | Pushes queued local changes to server |
| `src/sync/netListener.ts` | Triggers sync on network reconnect |

---

## Key Functions Call Chain

```
HabitList.handleCreateHabit()
  └── navigation.navigate('Journal', { screen: 'SocraticLoopScreen', params: { type: 'socratic_questioning' } })

SocraticLoopScreen (mount)
  └── useConversation({ type: 'socratic_questioning', onFinalizeSuccess })
      └── store.initSession(userId, type, triggerReason, onFinalizeSuccess)
          └── startSession(userId, type, triggerReason)          [conversationRepository.ts]
              └── db.insert(localConversation)                   [SQLite]
              └── db.insert(syncQueue)                           [SQLite]

User sends message
  └── store.send()
      └── scanText(userMsg)                                     [ruleEngine.ts — safety]
      └── lifecycle.getClassifier().classify(text)              [BERT on-device]
      └── orchestratorInstance.processUserTurn(text, conversationId, type)
          └── scanText(text)                                    [ruleEngine.ts]
          └── lifecycle.getClassifier().classify(text)          [BERT]
          └── addMessage(conversationId, 'user', text)          [orchestrator.ts → SQLite]
          └── buildSystemPrompt(conversationId, type)
              └── SocraticPromptStrategy.buildPrompt()
                  └── getCommitments()                          [habitRepository.ts]
                  └── getUserCategories()
                      └── categoriesApi.list()                   [remote]
                      └── getCategories()                        [local fallback]
          └── lifecycle.getLlm().completion({ systemPrompt, history, userTurn })
          └── [retry loop with scanText + classifier if needed]
          └── addMessage(conversationId, 'assistant', reply)    [orchestrator.ts → SQLite]
          └── saveEntryAnalysis(messageId, score, label, cbt)   [orchestrator.ts → SQLite]
          └── tryParseFinalJson(reply)
          └── return { reply, finalizeData }

Auto-finalize OR handleFinalize()
  └── orchestratorInstance.finalizeConversation(conversationId, type)
      └── ConversationFinalizer.finalize(conversationId, type)
          └── finalizeSocratic(conversationId)
              └── db.query.localMessage.findMany()
              └── tryParseFinalJson(lastAssistant.content)
              └── [resolve categoryId — fetch or create default]
              └── habitsApi.create({ categoryId, title, coreValue, planType, ... })
                  └── api.post('/habits', payload)              [Axios → remote server]
              └── db.update(localConversation).set({ status: 'finalized' })
      └── [show success alert]
      └── onFinalizeSuccess()
          └── navigation.navigate('Habits')                    [after 1.5s delay]
```

---

## Database Tables Involved

| Table | Purpose |
|-------|---------|
| `local_conversation` | One row per AI conversation session |
| `local_message` | Every user and assistant message |
| `local_entry_analysis` | Mood/emotion/CBT analysis per assistant message |
| `sync_queue` | Offline-first queue for pushing local changes to server |
| `local_habit` | Habit records (populated by server response or other CRUD paths) |
| `local_category` | User-defined categories for habits |

---

## Notes & Observations

1. **AI-only creation path:** There is no manual "Create Habit" form in the current UI. All new habits must go through the Socratic AI conversation.
2. **Offline behavior:** The conversation runs fully on-device (LLM + BERT classifier are local models). However, the final habit creation (`habitsApi.create`) is a **remote API call** and requires network connectivity.
3. **Local `createHabit` exists but is unused in the UI flow:** `src/db/repositories/habitRepository.ts` has a `createHabit()` function, but it is only called in tests. The actual production path uses `habitsApi.create()`.
4. **Auto-finalize timing:** When the real LLM produces a `habit_title` JSON block, the system waits 1.5 seconds before auto-finalizing, giving the user time to read the final confirmation message.
5. **Safety layers:** Every user message and every LLM output passes through:
   - Rule engine (`scanText`) — catches prompt injections
   - BERT classifier — catches suicidal ideation and negative sentiment
   - LLM output retry — up to 3 rephrasing attempts if classifier returns `disappointed`
6. **Crisis protocol:** If the user expresses self-harm thoughts, a `CrisisCard` overlay blocks further conversation for 2 days (`CRISIS.BLOCK_MS`).
7. **Streak calculation:** After habit creation, streaks are computed via `computeStreak()` in `src/utils/streakCalculator.ts` and stored in `local_streak` when the habit is completed.
