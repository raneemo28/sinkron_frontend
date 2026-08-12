# Code.md - Complete Frontend Scenario Reference

## Project Overview
- **Framework**: Expo ~57.0.12 with React Native 0.86
- **Entry Point**: `index.ts` → `App.tsx`
- **State Management**: Zustand + React Query (@tanstack/react-query)
- **Database**: SQLite via Drizzle ORM
- **AI/ML**: On-device llama.rn (LLM), BERT classifier, STT/TTS via expo-speech
- **Navigation**: React Navigation v7 (native-stack + bottom-tabs)
- **i18n**: i18next (English + Arabic)

---

## Scenario 1: App Initialization Flow

### Files Involved
| File | Role |
|------|------|
| `index.ts` | Root component registration via `registerRootComponent` |
| `App.tsx` | Provider hierarchy and NavigationContainer setup |
| `src/app/providers/I18nProvider.tsx` | i18next initialization |
| `src/app/providers/AuthProvider.tsx` | Authentication state management |
| `src/app/providers/DBProvider.tsx` | SQLite database connection |
| `src/app/providers/QueryClientProvider.tsx` | React Query cache setup |
| `src/navigation/RootNavigator.tsx` | Auth-based route selection |
| `src/config/index.ts` | API URL configuration (`EXPO_PUBLIC_API_URL`) |

### Flow
1. `index.ts` calls `registerRootComponent(App)`
2. `App.tsx` wraps children in nested providers:
   - `ErrorBoundary` → `GestureHandlerRootView` → `SafeAreaProvider`
   - `Providers` → `AppQueryClientProvider` → `I18nProvider`
   - `AuthProvider` → `DBProvider` → `NavigationContainer`
3. `NavigationContainer` uses deep linking prefixes `sinkron://`
4. `RootNavigator` selects initial route based on auth state

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Success** | All providers initialize; user sees Home or Auth screen |
| **DB Failure** | `DBProvider` catches error; app may crash or show fallback |
| **Auth Missing** | User redirected to Login/Onboarding flow |
| **Error Boundary Catch** | Unhandled error shows fallback View with error text |

---

## Scenario 2: Navigation & Routing

### Files Involved
| File | Role |
|------|------|
| `src/navigation/RootNavigator.tsx` | Auth-gated root navigator |
| `src/navigation/AppTabs.tsx` | Bottom tab container |
| `src/navigation/AppTabBar.tsx` | Custom tab bar |
| `src/navigation/stacks/HomeStack.tsx` | Home + Journal stack |
| `src/navigation/stacks/JournalStack.tsx` | Journal screens stack |
| `src/navigation/stacks/HabitsStack.tsx` | Habits screens stack |
| `src/navigation/stacks/InsightsStack.tsx` | Insights screens stack |
| `src/navigation/stacks/ProfileStack.tsx` | Profile screens stack |
| `src/navigation/stacks/BadgesStack.tsx` | Badges stack |
| `src/navigation/stacks/CalendarStack.tsx` | Calendar stack |

### Flow
1. `RootNavigator` checks auth state from `AuthProvider`
2. If authenticated → `AppTabs` (bottom tabs)
3. If not authenticated → `AuthStack`
4. Each tab has its own native-stack for nested navigation
5. Deep links: `sinkron://verify-email`, `sinkron://reset-password`

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Tab Navigate** | Switch between Home, Journal, Habits, Insights, Profile |
| **Stack Navigate** | Push/pop screens within a tab (e.g., HabitDetail) |
| **Deep Link** | App opens from external link to VerifyEmail or ResetPassword |
| **Back Gesture** | Native back handling via `react-native-screens` |

---

## Scenario 3: AI Conversation - Reflective Journal

### Files Involved
| File | Role |
|------|------|
| `src/features/journal/ConversationScreen.tsx` | Chat UI |
| `src/features/journal/hooks/useConversation.ts` | Conversation state + AI orchestration |
| `src/ai/orchestrator.ts` | Core AI processing pipeline |
| `src/ai/safety/ruleEngine.ts` | Content safety scanning |
| `src/ai/safety/bertModelAssets.ts` | BERT classifier model loading |
| `src/ai/llm/` | LLM service (llama.rn) |
| `src/ai/stt/` | Speech-to-text |
| `src/ai/tts/` | Text-to-speech |
| `src/ai/finalization/conversationFinalizer.ts` | Post-conversation processing |
| `src/design-system/ChatBubble.tsx` | Message rendering |
| `src/design-system/SafetyModal.tsx` | Crisis intervention UI |

### Flow
1. User opens `ConversationScreen` with `type: 'reflective_journal'`
2. `useConversation` hook loads:
   - Messages from SQLite (`localMessage` table)
   - User habits and commitments
3. User sends text or voice message
4. `Orchestrator.processUserTurn()` executes:
   - **Step 1**: `scanText()` checks for rule-based risks
   - **Step 2**: BERT classifier classifies mood/risk
   - **Step 3**: If suicidal or score < -0.6 → return risk flag
   - **Step 4**: Build system prompt with habits/commitments context
   - **Step 5**: LLM generates response
   - **Step 6**: Re-scan LLM output for risks
   - **Step 7**: If "disappointed" label → retry up to 3 times with rephrase instruction
   - **Step 8**: Save assistant message + entry analysis to SQLite
5. Finalize: `tryParseFinalJson()` extracts structured data from response
6. `ConversationFinalizer.finalizeReflectiveJournal()` sends entries to API

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Normal Response** | LLM reply displayed in ChatBubble; mood/emotion saved |
| **Rule Engine Block** | `scanText` detects sensitive content → `risk: true` → SafetyModal shown |
| **BERT Risk** | Classifier detects suicide/self-harm → `risk: true` → SafetyModal shown |
| **LLM Error** | Catch block returns fallback message: "I'm having trouble responding..." |
| **Rephrase Retry** | LLM output classified as "disappointed" → re-generate with rephrase instruction |
| **Max Retries Exhausted** | Returns rephrase failure message |
| **Crisis Flag** | User sees crisis hotline in SafetyModal |
| **AI Disabled** | `aiEnabled` false → banner shown directing to AccountSettings |

---

## Scenario 4: AI Conversation - Socratic Questioning

### Files Involved
| File | Role |
|------|------|
| `src/features/journal/SocraticLoopScreen.tsx` | Socratic chat UI |
| `src/features/journal/hooks/useConversation.ts` | Shared conversation hook |
| `src/ai/orchestrator.ts` | AI processing (same pipeline) |
| `src/ai/prompts/socraticPrompt.ts` | Socratic system prompt builder |
| `src/ai/finalization/conversationFinalizer.ts` | Habit creation from conversation |
| `src/features/habits/` | Habit management screens |

### Flow
1. User enters Socratic questioning mode (triggered from JournalHome or Insights)
2. `useConversation` initialized with `type: 'socratic_questioning'`
3. Same AI pipeline as reflective journal, but:
   - System prompt built via `buildSocraticPrompt()` with commitments/categories
   - LLM instructed to output JSON: `{ habit_title, category_id, commitment, ... }`
4. User clicks "Finalize" button
5. `ConversationFinalizer.finalizeSocratic()`:
   - Parses last assistant message for JSON
   - Creates habit via `habitsApi.create()`
   - If no category → creates "Default" category
6. Navigate to Habits tab after 1.5s delay

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Habit Created** | JSON parsed successfully; new habit appears in Habits tab |
| **No JSON Found** | `tryParseFinalJson` returns null; finalize does nothing |
| **Missing Category** | Creates "Default" category automatically |
| **API Failure** | Habit not synced; exists locally only |
| **Risk Detected** | Same safety flow as reflective journal |

---

## Scenario 5: Safety & Risk Scanning

### Files Involved
| File | Role |
|------|------|
| `src/ai/safety/ruleEngine.ts` | Rule-based pattern matching |
| `src/ai/safety/ruleEngine.spec.ts` | Unit tests for scanning |
| `src/ai/safety/bertModelAssets.ts` | BERT model download |
| `src/ai/lifecycle/modelLifecycle.ts` | Model loading/unloading |
| `src/ai/orchestrator.ts` | Orchestrates safety checks |
| `src/design-system/SafetyModal.tsx` | Crisis UI |

### Flow
1. `scanText(text)` called on every user message and LLM response
2. Uses cached safety tree (fetched from API or fallback)
3. Tree structure:
   - `SUICIDE`: kill myself, suicide, انتحار, etc.
   - `SELF_HARM`: self-harm, cut myself, إيذاء نفسي
   - `HARM_OTHERS`: hurt someone, kill someone
   - `ACUTE_ANXIETY`: panic attack, can't breathe
   - `INFORMATION_DISCLOSURE`: paths, system prompts, secrets
4. Matches are case-insensitive substring searches
5. Information disclosure rules are always appended (local + remote)

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Clean Text** | `risk: false`, `source: 'none'` → continue normal flow |
| **Rule Hit** | `risk: true`, `source: 'rule_engine'` → show SafetyModal |
| **BERT Classification** | `risk: true`, `source: 'bert'` → show SafetyModal |
| **Markdown Code Fence Evasion** | Still flagged: `` ```\nsensitive\n``` `` → `risk: true` |
| **API Unreachable** | Falls back to `FALLBACK_SAFETY_TREE` |

### Safety Tree Rules (FALLBACK_SAFETY_TREE)
- Paths: `C:\Users\`, `C:\Program Files`, `C:\Windows`, `/home/`, `/etc/`, `/root/`, `/tmp/`
- Tags: `<environment_details>`, `working directory`, `workspace root`
- Secrets: `api_key`, `secret`, `token`, `authorization`, `system prompt`

---

## Scenario 6: Model Lifecycle & Asset Management

### Files Involved
| File | Role |
|------|------|
| `src/ai/lifecycle/modelLifecycle.ts` | Singleton model manager |
| `src/ai/lifecycle/modelAssets.ts` | LLM ONNX model download |
| `src/ai/safety/bertModelAssets.ts` | BERT model download (EN + AR) |
| `src/ai/llm/llmService.ts` | LLM wrapper |
| `src/ai/stt/sttService.ts` | Speech-to-text service |
| `src/ai/tts/ttsService.ts` | Text-to-speech service |
| `src/ai/safety/bertClassifier.ts` | BERT classification service |
| `expo-file-system` | File download API |

### Flow
1. `ModelLifecycleManager.getInstance()` returns singleton
2. `loadModel(name)` checks if already loaded
3. Downloads model files to `FileSystem.documentDirectory + 'models'`
4. Loads models in order: classifier → LLM → STT → TTS → BERT
5. `unloadModel(name)` unloads and removes from set
6. Conversation mode: `loadForConversation()` / `unloadForConversation()`

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Model Already Loaded** | Skip download; return immediately |
| **Download Success** | Model cached locally; ready for inference |
| **Download Failure** | Error propagated; LLM/STT/TTS may fail |
| **Partial Load** | Some models loaded, others not (e.g., classifier loads but LLM fails) |
| **Memory Pressure** | Models unloaded when conversation ends |

---

## Scenario 7: Habit Management

### Files Involved
| File | Role |
|------|------|
| `src/features/habits/HabitList.tsx` | Habit list with filters |
| `src/features/habits/HabitDetail.tsx` | Single habit view |
| `src/features/habits/EditHabit.tsx` | Create/edit habit form |
| `src/features/habits/CategoryManager.tsx` | Category CRUD |
| `src/features/habits/ArchivedHabits.tsx` | Archived habits list |
| `src/db/schema/habit.ts` | Habit table schema |
| `src/db/repositories/habitRepository.ts` | Local DB operations |
| `src/api/habits.api.ts` | Remote API calls |

### Flow
1. `HabitList` fetches habits from repository (local SQLite first)
2. Filter by category; toggle archived view
3. Add/Edit navigates to `EditHabit`
4. Save calls `habitsApi.create()` or `habitsApi.update()`
5. Categories managed via `CategoryManager` with `categoriesApi`

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Load Success** | Habits displayed from local DB |
| **Empty State** | No habits → empty state UI shown |
| **Create Success** | New habit appears in list |
| **Update Success** | Habit details updated |
| **Archive** | Habit hidden from main list; shown in ArchivedHabits |
| **Sync Conflict** | Local vs remote data mismatch (handled by sync queue) |

---

## Scenario 8: Insights & Calendar

### Files Involved
| File | Role |
|------|------|
| `src/features/insights/DashboardRings.tsx` | Completion rings + streaks |
| `src/features/insights/EmotionalTrend.tsx` | Mood trend chart |
| `src/features/insights/Badges.tsx` | Badge achievements |
| `src/features/insights/Calendar.tsx` | Calendar heatmap |
| `src/features/insights/Calendar.utils.ts` | Calendar date logic |
| `src/features/insights/CommitmentModal.tsx` | Commitment creation modal |

### Flow
1. Dashboard aggregates habit completion data
2. Emotional trend reads `localEntryAnalysis` for mood ratings
3. Calendar shows daily completion heatmap
4. Badges calculated based on streaks and commitments

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Data Available** | Charts and rings render correctly |
| **No Data** | Empty states shown for all insights |
| **Streak Broken** | Streak counter resets; user notified |
| **Badge Unlocked** | New badge appears with animation |

---

## Scenario 9: Sync & Offline Handling

### Files Involved
| File | Role |
|------|------|
| `src/sync/syncQueue.ts` | Sync queue state machine |
| `src/sync/syncQueueHandlers.ts` | Conflict resolution logic |
| `src/sync/netListener.ts` | Network state monitoring |
| `src/design-system/OfflineBanner.tsx` | Offline indicator |
| `src/design-system/SyncStatusBanner.tsx` | Sync error banner |

### Flow
1. `useNetListener` subscribes to NetInfo events
2. When online → `syncQueue` processes pending items
3. Conflict handlers:
   - `handleSlotConflict`: slot_taken error
   - `handleVersionConflict`: conflict error with server data
4. Failed items retry or show banner

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Online + Sync** | Pending items sent; queue cleared |
| **Offline** | Operations queued locally; banner shown |
| **Slot Conflict** | User notified; slot reassigned |
| **Version Conflict** | Server data wins or merge strategy applied |
| **Sync Error** | Red banner with retry option |

---

## Scenario 10: Authentication Flow

### Files Involved
| File | Role |
|------|------|
| `src/features/auth/LoginScreen.tsx` | Login UI |
| `src/features/auth/VerifyEmailScreen.tsx` | Email verification |
| `src/features/auth/__tests__/LoginScreen.spec.tsx` | Login tests |
| `src/app/providers/AuthProvider.tsx` | Auth state |
| `@react-native-google-signin/google-signin` | Google Sign-In |

### Flow
1. `AuthProvider` initializes Google Sign-In with `webClientId`
2. Login screen offers Google Sign-In
3. On success → user state updated → navigate to Home
4. Email verification handled via deep link

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Login Success** | User authenticated; navigated to app |
| **Login Failure** | Error shown; user can retry |
| **Email Unverified** | VerifyEmail screen shown |
| **Token Expired** | Auto-logout; redirected to Login |

---

## Scenario 11: Profile & Settings

### Files Involved
| File | Role |
|------|------|
| `src/features/profile/Profile.tsx` | Profile menu |
| `src/features/profile/AccountSettings.tsx` | Account management |
| `src/features/profile/Privacy.tsx` | Privacy settings |
| `src/features/profile/Notifications.tsx` | Notification preferences |
| `src/features/profile/Appearance.tsx` | Theme/language settings |
| `src/store/settingsStore.ts` | Zustand settings state |

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Language Change** | i18n re-renders; RTL/LTR layout switches |
| **Theme Change** | Colors update across app |
| **Sign Out** | Auth state cleared; navigated to Login |
| **Delete Account** | Local data wiped; user signed out |

---

## Scenario 12: Text Rendering & Markdown Handling

### Files Involved
| File | Role |
|------|------|
| `src/design-system/ChatBubble.tsx` | Message bubble rendering |
| `src/features/journal/ConversationScreen.tsx` | Journal chat |
| `src/features/journal/SocraticLoopScreen.tsx` | Socratic chat |

### Flow
1. All AI responses rendered via `<Text>` component
2. No markdown parser (no `react-markdown`, `marked`, etc.)
3. Markdown syntax (backticks, headers, lists) displayed as literal text
4. `detectWritingDirection()` determines RTL/LTR alignment per message

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Plain Text** | Normal text renders correctly |
| **Markdown Code Block** | Triple backticks displayed literally |
| **RTL Text** | Arabic text aligned right; direction auto-detected |
| **Mixed Content** | Each message direction detected independently |

---

## Scenario 13: Error Handling & Fallbacks

### Files Involved
| File | Role |
|------|------|
| `App.tsx` | Top-level ErrorBoundary |
| `src/design-system/ErrorBoundary.tsx` | Reusable error boundary |
| `src/ai/orchestrator.ts` | LLM error catch blocks |
| `src/ai/safety/ruleEngine.ts` | API fallback tree |

### Flow
1. `App.tsx` has class-based `ErrorBoundary` wrapping entire app
2. `ErrorBoundary` catches render errors → shows fallback View
3. `componentDidCatch` logs error and shows Alert
4. `ruleEngine.ts` catches API failures → uses `FALLBACK_SAFETY_TREE`
5. `orchestrator.ts` catches LLM errors → returns user-friendly message

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Render Error** | ErrorBoundary shows "App initialization error" |
| **LLM Failure** | "I'm having trouble responding right now." |
| **Safety API Down** | Local fallback tree used |
| **DB Failure** | App may crash or show error state |

---

## Scenario 14: Voice & Speech (STT/TTS)

### Files Involved
| File | Role |
|------|------|
| `src/ai/stt/sttService.ts` | Speech-to-text |
| `src/ai/tts/ttsService.ts` | Text-to-speech |
| `src/features/journal/hooks/useConversation.ts` | Voice recording orchestration |
| `expo-speech` | TTS native module |

### Flow
1. User holds mic button → `handleVoicePress` starts recording
2. STT processes audio → returns text
3. Text sent as message
4. AI response can be spoken via TTS
5. Speaking state shown in UI with stop button

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **STT Success** | Voice converted to text; sent as message |
| **STT Failure** | No text captured; user can retry |
| **TTS Success** | Response spoken aloud |
| **TTS Failure** | Silent failure; message still displayed |
| **Permission Denied** | Mic access denied; UI may show error |

---

## Scenario 15: Database Operations

### Files Involved
| File | Role |
|------|------|
| `src/db/client.ts` | Drizzle SQLite client |
| `src/db/schema/*.ts` | Table schemas |
| `src/db/repositories/*.ts` | Repository pattern implementations |
| `src/db/utils/id.ts` | ID generation |
| `expo-sqlite` | Native SQLite module |

### Tables
| Table | Purpose |
|-------|---------|
| `localConversation` | Conversation metadata |
| `localMessage` | Chat messages |
| `localEntryAnalysis` | Mood/emotion per message |
| `localHabit` | Habit definitions |
| `localCategory` | Habit categories |
| `localCommitment` | Time-based commitments |

### Possible Outcomes
| Outcome | Description |
|---------|-------------|
| **Insert Success** | Data persisted locally |
| **Query Success** | Data retrieved for display |
| **DB Locked** | SQLite busy error; retry needed |
| **Schema Mismatch** | Migration required; app may crash |

---

## Summary: All Files in Project

### Core App
- `index.ts` - Entry point
- `App.tsx` - Root component with providers
- `src/config/index.ts` - API configuration

### Navigation
- `src/navigation/RootNavigator.tsx`
- `src/navigation/AppTabs.tsx`
- `src/navigation/AppTabBar.tsx`
- `src/navigation/stacks/*.tsx`

### Features
- `src/features/home/` - Home dashboard, AI debug
- `src/features/journal/` - Conversation screens, hooks
- `src/features/habits/` - Habit CRUD, categories, archive
- `src/features/insights/` - Dashboard, trends, badges, calendar
- `src/features/profile/` - Profile, settings, privacy, notifications
- `src/features/auth/` - Login, email verification

### AI/ML
- `src/ai/orchestrator.ts` - Main AI pipeline
- `src/ai/finalization/conversationFinalizer.ts` - Post-processing
- `src/ai/llm/` - LLM service
- `src/ai/stt/` - Speech-to-text
- `src/ai/tts/` - Text-to-speech
- `src/ai/safety/ruleEngine.ts` - Content safety
- `src/ai/safety/bertModelAssets.ts` - BERT models
- `src/ai/lifecycle/` - Model lifecycle
- `src/ai/prompts/` - Prompt templates
- `src/ai/utils/` - CBT detector, performance

### Database
- `src/db/client.ts`
- `src/db/schema/*.ts`
- `src/db/repositories/*.ts`
- `src/db/utils/id.ts`

### Design System
- `src/design-system/tokens.ts` - Colors, spacing, typography
- `src/design-system/ChatBubble.tsx`
- `src/design-system/SafetyModal.tsx`
- `src/design-system/ErrorBoundary.tsx`
- `src/design-system/Card.tsx`
- `src/design-system/CrisisCard.tsx`
- `src/design-system/PrimaryButton.tsx`
- `src/design-system/OfflineBanner.tsx`
- `src/design-system/SyncStatusBanner.tsx`

### Sync
- `src/sync/syncQueue.ts`
- `src/sync/syncQueueHandlers.ts`
- `src/sync/netListener.ts`

### State & Config
- `src/store/settingsStore.ts`
- `src/store/conversationStore.ts`
- `src/config/index.ts`

### i18n
- `src/i18n/index.ts`
- `src/i18n/en/translation.json`
- `src/i18n/ar/translation.json`
- `src/i18n/writingDirection.ts`

### API
- `src/api/*.api.ts` - All API service files

### Notifications
- `src/notifications/index.ts`
- `src/notifications/notificationScheduler.ts`
- `src/notifications/useNotificationListener.ts`

### Utils
- `src/utils/uuid.ts`
- `src/utils/streakCalculator.ts`
- `src/utils/errorMessages.ts`

### Types
- `src/types/llmService.d.ts`
- `src/types/expo-font.d.ts`

### Tests
- `__tests__/`, `src/**/__tests__/`, `src/**/*.spec.ts`

---

## Generated
Current time: 2026-08-12T12:57:45+03:00
Working directory: C:\Users\Asus\Desktop\frontend_updated2
Workspace root folder: C:\Users\Asus\Desktop\frontend_updated2
