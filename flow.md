# frontend_updated2 — Flow Documentation, Code Review & Requirements Comparison

## Table of Contents
1. [Application Flows & Scenarios](#1-application-flows--scenarios)
2. [Software Engineering Code Review](#2-software-engineering-code-review)
3. [Requirements Comparison](#3-requirements-comparison)
4. [Refactor Changelog](#4-refactor-changelog)

---

## 1. Application Flows & Scenarios

### 1.1 App Launch & Session Restoration

**Scenario: Cold start with existing session**
```
App.tsx -> Providers (font + i18n init) -> RootNavigator
  -> AuthProvider.checkSession()
    -> Read local_session from SQLite
    -> If access_token exists:
      -> GET /users/me (with AbortController timeout 8s)
      -> Validate user.id
      -> Compare with SecureStore user_id
        -> Mismatch: delete consent_given (user switch protection)
        -> Match: load consent status
      -> setUser(), setSessionReady(true)
      -> Background: syncBadgesFromBackend()
    -> If no session or invalid:
      -> setUser(null), setSessionReady(true)
  -> Route decision:
    -> loading || !sessionReady -> SplashScreen
    -> !user -> Auth stack (Login / Register / ForgotPassword / VerifyEmail)
    -> user && !consentGiven -> ConsentScreen
    -> user && consentGiven -> MainScreen (AppTabs)
```

**Scenario: Cold start without session**
```
Same as above but local_session empty
-> setUser(null)
-> Show LoginScreen
```

**Scenario: Session check timeout**
```
checkSessionInner() races with 8s timeout
-> Timeout rejects with 'Session check timed out'
-> Caught in checkSession()
-> setUser(null), setLoading(false), setSessionReady(true)
-> User sees Login
```

**Scenario: 401 on /users/me during session check**
```
checkSessionInner catches error
-> Console error logged
-> User remains null
-> Login shown (no explicit logout cleanup of tokens)
```

### 1.2 Authentication Flows

**Scenario: Email/Password Login (success)**
```
LoginScreen.handleLogin()
  -> Zod validation (email format, non-empty password)
  -> AuthProvider.login()
    -> POST /users/auth/login { email, password, deviceId, platform }
    -> storeSession(data)
      -> SecureStore: access_token, refresh_token
      -> Drizzle ORM: INSERT local_session (with onConflictDoNothing)
      -> SecureStore: user_id
      -> User switch detection + consent reset
      -> loadConsentStatus()
      -> setUser()
      -> setSessionReady(true)
      -> syncBadgesFromBackend()
  -> RootNavigator: user exists + consentGiven -> MainScreen
```

**Scenario: Email/Password Login (failure)**
```
LoginScreen.handleLogin()
  -> Validation fails -> inline field errors
  -> API error -> Alert.alert with translated message
  -> Network error -> extractErrorMessage + translateNetworkError
```

**Scenario: Registration (success)**
```
RegisterScreen.handleRegister()
  -> Zod validation (name, email, password with regex)
  -> AuthProvider.register()
    -> POST /users/auth/register { email, password, timezone, deviceId, platform }
    -> Returns { message, userId }
  -> Alert: "Check your email" -> Navigate to VerifyEmail
```

**Scenario: Registration (failure)**
```
Same error handling as login
```

**Scenario: Email Verification (with token)**
```
VerifyEmailScreen mounts with route.params.token
  -> verifyEmail(token)
    -> POST /users/auth/verify-email { token }
  -> Success: show success UI, navigate to Login
  -> Failure: show error UI
```

**Scenario: Email Verification (no token - deep link fallback)**
```
VerifyEmailScreen mounts without token
  -> Shows informational message
  -> User manually taps verification link in email
```

**Scenario: Forgot Password**
```
ForgotPasswordScreen.handleSubmit()
  -> Zod email validation
  -> POST /users/auth/forgot-password { email }
  -> Alert: "Check your email" -> Navigate to Login
```

**Scenario: Google OAuth Login**
```
LoginScreen Google button (onPress={() => {}}) - NOT IMPLEMENTED
-> No handler attached
```

**Scenario: Consent Flow**
```
ConsentScreen.handleAccept()
  -> giveConsent()
    -> POST /users/consent
    -> SecureStore: consent_given = 'true'
    -> setConsentGiven(true)
  -> navigation.replace('Main')

ConsentScreen.handleDecline()
  -> logout()
    -> SecureStore: delete access_token, refresh_token, consent_given, user_id
    -> Drizzle ORM: DELETE FROM local_session
    -> setUser(null), setConsentGiven(false), setSessionReady(true)
  -> navigation.replace('Login')
```

**Scenario: Logout**
```
Profile -> signOutBtn
  -> logout() (same as above)
  -> Navigate to Login
```

### 1.3 Main App Navigation (Tab-based)

**Scenario: Tab switching**
```
AppTabs renders 5 tabs:
  Home -> HomeStack -> HomeDashboard
  Habits -> HabitsStack -> HabitList
  Journal -> JournalStack -> JournalHome / ConversationScreen / SocraticLoopScreen
  Insights -> InsightsStack -> DashboardRings / Calendar / Badges / EmotionalTrend
  Profile -> ProfileStack -> Profile / AccountSettings / Notifications / Privacy / Appearance
```

### 1.4 Habit Management Flows

**Scenario: View Habits (HomeDashboard)**
```
HomeDashboard mounts
  -> useHabits() -> fetch habits + streaks from SQLite
  -> loadLogs() -> getCompletionLogs for each habit
  -> Filter completed today
  -> Render habit cards with checkboxes
```

**Scenario: Complete Habit (HomeDashboard)**
```
User taps checkbox on habit
  -> handleComplete(habitId)
    -> completeHabitAction(habitId)
      -> completeHabit(habitId, today)
        -> INSERT local_completion_log
        -> recalcLocalStreak(habitId)
          -> computeStreak() from streakCalculator
          -> UPDATE local_streak
        -> If completed today: cancelDaily6PmReminder()
        -> INSERT sync_queue (local_completion_log, create)
  -> setTodayLogs(prev => add habitId)
  -> Optimistic UI update
```

**Scenario: Complete Habit (HabitList)**
```
User taps "Completed" button
  -> handleComplete(habitId)
    -> completeHabitAction(habitId) (same as above)
  -> refetch() from useHabits
```

**Scenario: Create Habit via Socratic Flow**
```
HomeDashboard FAB -> navigation.navigate('Journal', { screen: 'SocraticLoopScreen', params: { type: 'socratic_questioning' } })
  OR
HabitList "Add Habit" -> same navigation

SocraticLoopScreen mounts
  -> useConversation({ type: 'socratic_questioning' })
    -> initSession()
      -> loadForConversation() (loads classifier + LLM)
      -> checkInitialSafety() -> scanText(triggerReason)
      -> startSession(userId, type, triggerReason)
      -> Load message history
  -> User and AI exchange messages
  -> AI finalizes with habit_title in finalizeData
  -> handleFinalize()
    -> orchestrator.finalizeConversation()
    -> Show summary (mood, tone)
    -> Alert: "Habit created"
    -> onFinalizeSuccess -> navigate to Habits tab after 1.5s
```

**Scenario: Skip Socratic Flow**
```
User taps "Skip"
  -> handleSkip() -> send('skip')
  -> AI processes skip, auto-assigns habit from last value
  -> Same finalize flow
```

**Scenario: Stop Socratic Flow (no risk alert)**
```
User goes back
  -> navigation.goBack()
  -> Conversation unmounts
  -> cleanup: unloadForConversation(), Speech.stop()
```

**Scenario: Edit Habit**
```
HabitList -> pencil icon -> EditHabit
  -> load() -> getHabit(habitId) + getCategories()
  -> User edits title, category, frequency, planType
  -> handleSave()
    -> updateHabit(habitId, data)
      -> UPDATE local_habit
      -> INSERT sync_queue (local_habit, update)
    -> Alert: "Saved" -> navigation.goBack()
```

**Scenario: Archive Habit**
```
HabitList -> archive icon
  -> Alert confirmation
  -> archiveHabit(id)
    -> UPDATE local_habit SET isDeleted=true
    -> INSERT sync_queue (local_habit, update)
  -> Habit disappears from main list
```

**Scenario: View Archived Habits**
```
HabitList -> "Archived" filter pill
  -> setShowArchived(true)
  -> Filter shows isDeleted habits
  -> Navigation to ArchivedHabits screen (from edit icon when archived)
```

**Scenario: Restore Archived Habit**
```
ArchivedHabits -> restore icon
  -> unarchiveHabit(id)
    -> UPDATE local_habit SET isDeleted=false
    -> INSERT sync_queue (local_habit, update)
```

**Scenario: Delete Habit Permanently**
```
ArchivedHabits -> trash icon
  -> Alert confirmation
  -> deleteHabit(id)
    -> DELETE FROM local_habit
    -> INSERT sync_queue (local_habit, delete)
```

**Scenario: Create Category**
```
HabitList -> pricetag icon -> CategoryManager modal
  -> Enter name -> createCategory(name)
    -> INSERT local_category
  -> Category appears in filter pills
```

### 1.5 Journal & Conversation Flows

**Scenario: Reflective Journal (AI enabled)**
```
JournalHome -> "New Check-in" -> ConversationScreen { type: 'reflective_journal' }
  -> useConversation({ type: 'reflective_journal' })
    -> initSession()
      -> useSettingsStore -> aiAccessEnabled check
      -> loadForConversation()
      -> checkInitialSafety()
      -> startSession()
      -> Load history
  -> User types message or uses voice
  -> send()
    -> scanText(userMsg) -> risk check
    -> Fallback timer (5s) -> "Processing your inputs"
    -> orchestrator.processUserTurn()
      -> Rule engine scan
      -> Classifier classification
      -> LLM completion with CBT prompt
      -> Output rephrasing loop (max 3 retries if "disappointed")
      -> Save message + entry analysis
    -> Display assistant reply
  -> User continues conversation
```

**Scenario: Reflective Journal (AI disabled)**
```
JournalHome -> "New Check-in"
  -> Alert: "AI disabled, go to settings?"
  -> Or navigate directly to ConversationScreen
    -> useConversation -> initSession()
      -> aiEnabled = false
      -> startSession() without loading AI models
      -> Load history only
    -> User can type but send() returns AI-disabled message
    -> Voice disabled
    -> Input disabled
```

**Scenario: Socratic Questioning (Habit Creation)**
```
Same as Socratic Flow above
  -> type: 'socratic_questioning'
  -> Skip button visible
  -> Finalize button visible
  -> On finalize: habit created, navigate to Habits
```

**Scenario: Voice Input**
```
ConversationScreen -> mic button (onPressIn/onPressOut)
  -> handleVoicePress()
    -> Ensure STT model loaded
    -> Mock transcribe (new Blob(['mock audio']))
    -> setText(result.text)
```

**Scenario: Text-to-Speech**
```
ConversationScreen -> speak button (only in ConversationScreen, not SocraticLoop)
  -> handleSpeak(speakText)
    -> Speech.speak() with onDone/onError
  -> Speaking indicator shown
  -> Stop button available
```

**Scenario: Safety/Crisis Detection**
```
During conversation:
  -> scanText() detects risk keyword
  -> OR classifier returns 'Suicidal' or score < -0.6
  -> OR LLM output contains risk keyword
  -> setRisk(true)
  -> SafetyModal displayed
  -> Chat disabled
  -> Emergency contacts shown
  -> User taps "I am safe / Close" -> setRisk(false)
```

**Scenario: Conversation Finalization**
```
User taps "Save Entry" or "Create Habit"
  -> handleFinalize()
    -> orchestrator.finalizeConversation()
    -> Query last entry analysis
    -> Query all messages
    -> Build summary from last assistant message
    -> Alert with result
    -> onFinalizeSuccess callback
```

### 1.6 Insights & Analytics Flows

**Scenario: View Dashboard Rings**
```
Insights tab -> DashboardRings
  -> loadData()
    -> getHabits() + getCompletionLogs() + getStreak() for each
  -> Calculate progress per habit using getExpectedOccurrences(range, frequency)
  -> Calculate overall completion % (total completed / total expected)
  -> Render RingProgress + stats
```

**Scenario: Switch Time Range**
```
DashboardRings -> Daily/Weekly/Monthly/Quarterly buttons
  -> setRange()
  -> loadData() recalculates based on range
  -> getExpectedOccurrences() adjusts for frequency
```

**Scenario: View Calendar/Commitments**
```
Insights -> Calendar
  -> loadCommitments()
  -> Render grid (Mon-Sun, 7AM-9PM)
  -> Color-coded blocks for commitments
  -> Tap empty slot -> create modal (conflict checked)
  -> Tap existing block -> edit modal (conflict checked)
```

**Scenario: Create Commitment**
```
Calendar -> tap empty cell
  -> setSelectedSlot(day, hour)
  -> CommitmentModal opens
  -> Enter title + duration
  -> handleCreate()
    -> hasTimeConflict() check
    -> If conflict: Alert.alert and return
    -> createCommitment({ title, startTime, endTime, daysOfWeek })
    -> INSERT sync_queue
    -> Refresh calendar
```

**Scenario: View Badges**
```
Insights -> Badges
  -> loadBadges()
    -> getAllBadges() + getUserBadges()
  -> Render badge grid (locked/unlocked states)
  -> "Check" button -> checkAndUnlockBadges()
```

### 1.7 Profile & Settings Flows

**Scenario: Change Language**
```
Profile -> language toggle button
  -> handleLanguageChange()
    -> settings.update({ language: newLang })
    -> setupLanguage(newLang) -> i18n.changeLanguage() + I18nManager.forceRTL()
    -> Alert: "App will reload"
  -> User must restart app for RTL layout to take full effect
```

**Scenario: Toggle Notifications**
```
Profile -> Notifications
  -> loadPermissionStatus()
  -> handleToggle()
    -> If disabling: cancelDaily6PmReminder()
    -> If enabling: requestNotificationPermission()
      -> If granted: registerForPushNotifications() -> scheduleDaily6PmReminder()
      -> If denied: Alert
```

**Scenario: Receive 6PM Reminder**
```
Notification fires at 6PM
  -> Data: { type: 'missed_habit_6pm_notification', triggerReason: 'missed_habit_6pm_notification' }
  -> User taps notification
  -> useNotificationListener pushes to /journal/ConversationScreen
  -> ConversationScreen mounts with type: 'reflective_journal', triggerReason: 'missed_habit_6pm_notification'
```

**Scenario: Update Account Settings**
```
Profile -> AccountSettings
  -> Toggle AI Access / Notifications
  -> handleSave()
    -> settings.update() (local SecureStore via Zustand)
    -> usersApi.updateSettings() (backend PATCH)
    -> Alert: "Settings saved"
```

**Scenario: Clear Local Data**
```
Profile -> Privacy -> Clear Local Cache
  -> clearLocalDataExceptSession()
    -> Keeps local_session, SecureStore tokens
    -> Clears habits, categories, completions, streaks, conversations, messages, analyses, badges, sync_queue
  -> Alert: "Local cache cleared"
```

**Scenario: Delete Account**
```
Profile -> Privacy -> Delete Account
  -> Alert confirmation
  -> usersApi.deleteAccount()
  -> logout()
  -> Alert: "Account deleted"
  -> Navigate to Login
```

### 1.8 Offline & Sync Flows

**Scenario: Offline Habit Creation**
```
User creates habit offline
  -> createHabit() in local SQLite
  -> INSERT sync_queue (local_habit, create) with updatedAt timestamp
  -> UI updates immediately
  -> No network error
```

**Scenario: Network Restored**
```
NetInfo detects isConnected = true
  -> useNetListener() scheduleDrain() (debounced 1.5s)
  -> drainSyncQueue()
    -> Process items in batches of 5 using Promise.allSettled
    -> For each pending item:
      -> checkDuplicate() for creates
      -> Execute handler (API call)
      -> On 2xx: remove from queue, map serverId for creates
      -> On 409 slot_taken: handleSlotConflict()
      -> On 409 conflict: handleVersionConflict() (last-write-wins)
      -> On other error: incrementRetry()
      -> Max retries: 5, exponential backoff (1s -> 30s max)
```

**Scenario: Slot Conflict (Commitment)**
```
Server returns 409 with code: 'slot_taken'
  -> handleSlotConflict()
    -> Update payload with conflictTitle
    -> incrementRetry()
  -> Next retry will have conflict info
```

**Scenario: Version Conflict (Update/Delete)**
```
Server returns 409 with code: 'conflict', serverTimestamp, serverData
  -> handleVersionConflict()
    -> Compare local updatedAt with serverTimestamp
    -> If server newer: overwrite local with serverData
    -> If local newer: keep local change, incrementRetry()
```

**Scenario: Sync Failure**
```
SyncStatusBanner shows "Sync failed — pull to retry"
  -> Profile shows sync banner with retry
  -> clearFailedSyncItems() removes failed items
```

### 1.9 AI Pipeline Flows

**Scenario: On-Device AI Initialization**
```
Conversation starts
  -> ModelLifecycleManager.loadForConversation()
    -> loadModel('classifier')
      -> Try BERT classifier (download from backend -> disk cache -> ONNX load)
      -> Fallback to mock classifier
    -> loadModel('llm')
      -> Try LlmService (download GGUF from backend -> disk cache -> llama.rn load)
      -> Fallback to MockLlmService
  -> Models cached in loadedModels set
```

**Scenario: App Backgrounding**
```
AppState change -> 'background' or 'inactive'
  -> unloadForConversation() -> unloadModel('llm')
  -> Speech.stop()
```

**Scenario: App Foregrounding**
```
AppState change -> 'active'
  -> loadForConversation() -> reload classifier + LLM
```

**Scenario: Voice Input Pipeline**
```
User holds mic
  -> handleVoicePress()
    -> loadForStt() -> loadModel('stt')
    -> Mock transcribe with Blob
    -> setText(result)
   -> User releases -> setRecording(false)
```

---

## 2. Software Engineering Code Review

### 2.1 Architecture & Design Patterns

**Strengths:**
- **Offline-first architecture** with sync queue is well-implemented for a mobile app
- **Separation of concerns**: Features, design-system, api, db, sync are cleanly separated
- **Repository pattern** for database access provides abstraction
- **Custom hooks** (`useHabits`, `useConversation`) encapsulate stateful logic
- **Singleton pattern** for `ModelLifecycleManager` manages AI resources

**Concerns:**

| Issue | Severity | Location | Description |
|-------|----------|----------|-------------|
| `any` type overuse | Low | Throughout | Mostly isolated to error handlers, mock services, and test files |

### 2.2 State Management

**Critique:**
- **Settings**: `useSettingsStore` (Zustand + SecureStore persistence) provides reactive updates across all screens. Language, theme, and AI access changes propagate instantly without manual reload.
- **Conversation**: `useConversationStore` (Zustand) centralizes all conversation state. Proper cleanup on unmount prevents memory leaks.
- **Habits/Auth**: Still component-local; could benefit from Zustand for cross-screen sync (e.g., habit completion in HomeDashboard should reflect in HabitList without manual refetch).
- `AuthContext` uses `createContext` with default values that throw if used outside provider — good pattern.

### 2.3 Data Flow & Sync

**Strengths:**
- `drainSyncQueue` parallelized with `Promise.allSettled` (batch size 5) for independent entities while preserving ordering within batches
- Exponential backoff with jitter would be better, but current implementation is solid
- Duplicate detection for creates prevents double-submission
- Server ID mapping for created entities is correct
- Slot conflict handling preserves data
- Version conflict handling with `updatedAt` timestamps implements last-write-wins for updates/deletes

**Concerns:**
- No sync priority — habits and conversations sync at same speed

### 2.4 Security & Privacy

**Strengths:**
- JWT + refresh token rotation
- SecureStore for sensitive tokens
- Safety modal for crisis detection
- Rule engine screens for information disclosure (system prompt leakage)

**Concerns:**
- No token expiration handling in frontend (relies on backend 401)
- `FALLBACK_SAFETY_TREE` has hardcoded Arabic translations that may become stale
- Safety tree fetched from backend but enriched locally — MITM could inject false rules

### 2.5 Performance

**Strengths:**
- Model lifecycle management (load/unload based on app state)
- Debounced network listener for sync
- Fallback timer for slow LLM responses (5s)
- Performance tracker for inference metrics

**Concerns:**
- `useHabits` fetches streaks for ALL habits on every load — N+1 queries
- `HomeDashboard.loadLogs()` also does N+1 queries for completion logs
- `DashboardRings.loadData()` same pattern
- `ModelLifecycleManager` singleton persists across navigation but reloads models on every conversation start
- `Orchestrator` instantiated per component mount — categories cache is per-instance

### 2.6 UI/UX

**Strengths:**
- Consistent design tokens via `design-system/tokens`
- RTL support with `I18nManager`
- Loading states, empty states, error alerts
- Accessibility: semantic colors, touch targets

**Concerns:**
- No skeleton loaders — just text "Loading..."
- No pull-to-refresh anywhere
- Toast system referenced in comparison but `ToastProvider` missing in `frontend_updated2`

### 2.7 Testing

**Strengths:**
- Unit tests exist for: AuthProvider, QueryClientProvider, I18nProvider, DBProvider, Settings store
- Component tests for: SyncStatusBanner, SafetyModal, RingProgress, PrimaryButton, OfflineBanner, FlameStreak, CrisisCard, ChatBubble, Card, BadgeIcon
- Feature tests for: LoginScreen, HabitList, HomeDashboard

**Gaps:**
- No tests for: `useConversation`, `Orchestrator`, `ModelLifecycleManager`, `syncQueue`, `ruleEngine`
- No integration tests for: login -> habit creation -> completion -> sync
- No E2E tests

### 2.8 Code Quality

**Strengths:**
- Consistent use of `useTranslation` for i18n
- Zod validation on forms
- Proper cleanup in useEffect returns
- AbortController for session check timeout

**Issues:**
- `parsePayload` silently returns `{}` on JSON parse error — could mask data corruption
- `handleSlotConflict` mutates payload in-place with `JSON.stringify({ ...parsePayload(...), conflictTitle })` — could lose fields
- `backArrow` logic duplicated across 5+ screens
- Hardcoded strings in `SafetyModal` instead of translations
- `DEFAULT_SETTINGS.language = 'ar'` — forces Arabic as default; may not match device locale

---

## 3. Requirements Comparison

### 3.1 Functional Requirements Coverage

| Requirement | Status | Implementation | Gaps |
|-------------|--------|----------------|------|
| **Safety & Risk Screening** | ✅ Implemented | `ruleEngine.ts` with bilingual keyword tree; BERT classifier; SafetyModal | Missing: continuous monitoring during conversation (only on input/output) |
| **Analytics Dashboards** | ⚠️ Partial | DashboardRings (ring chart), EmotionalTrend (line chart), Calendar | Time-stacking algorithm is AI/backend concern, not frontend |
| **Reflective Dialogue** | ✅ Implemented | `useConversation` with LLM + CBT prompts + deepening questions | No explicit "deepening" logic beyond prompt engineering |
| **Sentiment & Tone Output** | ✅ Implemented | BERT classifier outputs label + score [-1.0, 1.0]; displayed in summary | Score range not validated/clamped in UI |
| **Streaks** | ✅ Implemented | `streakCalculator.ts` + localStreak table | `computeStreak` implements 3-day grace period; streak resets on 4th missed day |
| **Badges** | ✅ Implemented | Badge repository + Badges screen + unlock logic | "Thinker" badge requires 10 conversations — verified in code |
| **6PM Reminder** | ✅ Implemented | Scheduled notification; cancelled on habit completion; deep link to ConversationScreen implemented | |
| **Create Habit via Socratic** | ✅ Implemented | SocraticLoopScreen with counter (0-5) + habit suggestions + plan selection | Skip/stop correctly defaults to consistency plan |
| **Edit Habit** | ✅ Implemented | EditHabit screen with title, category, frequency, planType | Cannot edit core value, scheduled time, duration |
| **Archive/Delete Habits** | ✅ Implemented | Archive + ArchivedHabits screen + permanent delete | Historical calculations preserved (isDeleted flag) |
| **Mark Habit Complete** | ✅ Implemented | Completion log + streak recalculation + sync | Offline tracking works |
| **Email/Password Auth** | ✅ Implemented | Login, Register, ForgotPassword, ResetPassword screens | |
| **Google OAuth** | ❌ Not Implemented | Button exists but onPress is empty | |
| **AI Model Access Settings** | ✅ Implemented | AccountSettings toggle + ConversationScreen guard | |
| **Delete Account** | ✅ Implemented | Privacy screen -> usersApi.deleteAccount + logout | |
| **Disable Notifications** | ✅ Implemented | Notifications screen with permission management | Cannot request without explicit trigger |
| **Commitments/Calendar** | ✅ Implemented | Calendar with CRUD + slot selection + conflict detection | Time-stacking algorithm is AI/backend concern, not frontend |

### 3.2 Non-Functional Requirements Coverage

| Requirement | Status | Implementation | Gaps |
|-------------|--------|----------------|------|
| **Modern UI/UX** | ✅ Implemented | Design system with tokens, consistent spacing, colors, RTL | |
| **Privacy & Security** | ⚠️ Partial | SecureStore, local AI, safety rules | Backend stores metadata |
| **Bilingual (EN/AR)** | ✅ Implemented | i18next with full translations, RTL layout | |
| **Performance ≤3s** | ⚠️ Partial | Fallback timer at 5s; performance tracker | |
| **Scalability** | N/A | Frontend doesn't affect backend scalability directly | |
| **Offline + Sync** | ✅ Implemented | SQLite + sync queue + network listener | |

### 3.3 Technical Architecture Coverage

| Requirement | Status | Notes |
|-------------|--------|-------|
| **NestJS Backend** | ✅ | Backend exists in sibling directory |
| **React Native Frontend** | ✅ | React Native 0.86 + Expo SDK 57 |
| **On-Device AI Pipeline** | ⚠️ Partial | LLM and classifier attempt real model loading from backend (download → disk cache → memory load) with mock fallback; STT and TTS remain mocks | Real model availability depends on backend serving and device storage |
| **Whisper Small STT** | ❌ Mock Only | `MockSttService` — no real Whisper integration (deferred) | |
| **BERT/AraBERT Classifier** | ⚠️ Partial | `BertClassifierServiceImpl` downloads model from backend and loads via ONNX runtime; falls back to `MockClassifierService` | Falls back gracefully when ONNX runtime unavailable |
| **Qwen2.5 1.5B LLM** | ⚠️ Partial | `LlmService` downloads GGUF model from backend and loads via `llama.rn`; falls back to `MockLlmService` | Falls back gracefully when `llama.rn` or model unavailable |
| **Piper TTS** | ❌ Mock Only | `MockTtsService` — no real Piper integration (deferred) | |
| **PostgreSQL Backend** | ✅ | NestJS + Prisma + PostgreSQL |

### 3.4 Critical Missing Features

1. **Google OAuth**: Button is non-functional.
2. **Password Reset Flow**: `ForgotPasswordScreen` exists but `ResetPasswordScreen` is not wired up.
3. **Toast Notifications**: `ToastProvider` wrapper missing from `frontend_updated2` (exists in `sinkron_frontend`).
4. **Real AI Models**: STT and TTS remain mocks; classifier and LLM now attempt real model loading from backend with fallback to mocks.

### 3.5 Code Quality Summary

| Category | Rating | Notes |
|----------|--------|-------|
| **Architecture** | A | Clean separation; raw SQL helpers removed; Drizzle used consistently; Zustand stores for settings and conversation; ErrorBoundary added; parallel sync queue; conflict resolution implemented |
| **Type Safety** | B+ | Major `any` types replaced with interfaces and proper typing; remaining `any` isolated to error handlers, mock services, and test files |
| **Error Handling** | B+ | Good try/catch coverage; `extractErrorMessage` now accepts `unknown`; `ErrorBoundary` catches React render errors |
| **Testing** | C+ | Unit tests exist but coverage gaps in critical paths |
| **Performance** | C+ | N+1 query patterns; model reloading inefficiency |
| **Security** | B | Good auth practices, but some data exposure risks |
| **Maintainability** | A | Zustand stores centralize state; reduced duplication; typed navigation props; error boundary prevents full app crashes; UUID generation centralized |

---
## 4. Refactor Changelog (2026-08-11)

### Database & Sync
- **Drizzle-only DB access**: Removed `dbGet`, `dbRun`, `dbAll` raw SQL helpers. Migrated `AuthProvider` to use Drizzle ORM for `local_session`.
- **Sync queue data-loss fix**: Removed `DROP TABLE IF EXISTS sync_queue`; now uses `CREATE TABLE IF NOT EXISTS` to preserve pending sync items.
- **Parallel sync queue**: `drainSyncQueue` processes items in batches of 5 using `Promise.allSettled`.
- **Conflict resolution**: Added `updatedAt` timestamps and `handleVersionConflict` for last-write-wins on updates/deletes.
- **Sync payload timestamps**: All update/delete sync queue payloads include `updatedAt` for conflict detection.

### State Management
- **Zustand settings store**: Replaced async-only `getSettings`/`updateSettings` with `useSettingsStore` (Zustand + SecureStore persistence). Reactive updates across all screens.
- **Zustand conversation store**: Replaced `useConversation` hook's 10+ `useState` calls with `useConversationStore`. Centralized state with proper cleanup.
- **Error boundaries**: Added `ErrorBoundary` class component wrapped around app in `Providers`.

### Type Safety
- `syncQueue.ts`: Typed payloads with `CommitmentSyncPayload`, `CategorySyncPayload`, `Record<string, unknown>`.
- `orchestrator.ts`: Added `LocalMessage`, `Category`, `Habit`, `Commitment`, `LlmCompletionResult` interfaces.
- `useConversation.ts`: `ConversationMessage[]` instead of `any[]`.
- Screen files: Typed navigation props (`LoginScreenNavigation`, `ConsentScreenNavigation`, etc.).
- `errorMessages.ts`: `extractErrorMessage` accepts `unknown`.
- `Calendar.tsx`, `DashboardRings.tsx`, `Badges.tsx`: Typed state and render props.
- `useNotificationListener.ts`, `conversationFinalizer.ts`, `InsightsStack.tsx`: Removed `as any` casts.

### UI/UX Fixes
- **JournalHome "See all" button**: Now shows Alert informing users full history is coming soon.
- **Profile avatar privacy**: Removed hardcoded Unsplash URL; shows `Ionicons` person icon when no `avatarUrl` is set.
- **Calendar conflict detection**: `hasTimeConflict()` prevents double-booking time slots; shows localized Alert.
- **Calendar intensity input**: Added user-editable intensity field (1-10) in commitment edit modal. Backed by `intensity` in `UpdateCommitmentDto`.

### API Payload Fixes
- **Register payload**: Removed `name` field; added `timezone` to match backend `RegisterDto`. Frontend validation updated accordingly.
- **Delete account payload**: Added `{ confirm: true }` body to match backend `DeleteAccountDto`.
- **Device token payload**: Renamed `token` to `pushToken` to match backend `UpdateDeviceTokenDto`.
- **Conversation finalize payload**: Mapped `emotionDetected` -> `toneTag` and `cbtTechniqueSuggested` -> `cbtTechnique` to match backend `EntryDto`.
- **Commitment sync payload**: Added `intensity` field mapping to match backend `CreateCommitmentDto` / `UpdateCommitmentDto`.

### Code Splitting
- **Calendar.tsx split**: Extracted `CommitmentModal` to `CommitmentModal.tsx` and utilities to `Calendar.utils.ts`.
- **Constants file**: Added `LLM`, `CLASSIFIER`, `STREAK`, `CALENDAR`, `REMINDER`, `ORCHESTRATOR`, `MOCK_DELAYS` to `src/constants/index.ts`.

### Impact
- **Real LLM integration**: `LlmService` downloads Qwen2.5 GGUF model from backend, caches on disk, loads via `llama.rn`. Falls back to `MockLlmService` on failure.
- **Real classifier integration**: `BertClassifierServiceImpl` downloads BERT/AraBERT ONNX models from backend, loads via `onnxruntime-react-native`. Falls back to `MockClassifierService` on failure.
- **STT/TTS remain mocks**: `SttService` and `TtsService` kept as mocks per requirement.

### Utilities
- **Centralized UUID generation**: `src/utils/uuid.ts` with `generateUuid()` used by both `AuthProvider` and `notifications/index.ts`.

### Impact
- **Data safety**: Pending sync items no longer lost on app restart.
- **Reactivity**: Settings changes propagate instantly to all subscribed screens.
- **Conversation reliability**: Centralized state with cleanup prevents memory leaks.
- **Crash resilience**: Error boundaries catch UI crashes and show recovery UI.
- **Type safety**: Reduced `any` usage; TypeScript catches more errors at compile time.
- **Maintainability**: Explicitly typed navigation and database operations; Zustand stores provide single source of truth.
- **Sync performance**: Parallel batch processing reduces total sync time.
- **Conflict handling**: Deterministic last-write-wins resolution.
- **Streak accuracy**: 3-day grace period correctly implemented.
- **Analytics precision**: Ring progress reflects actual habit frequency and range.
- **Calendar UX**: Users cannot double-book time slots.
- **AI pipeline**: Real models attempted first with graceful degradation.
- **Notification UX**: Tapping 6PM reminder opens reflective journal with proper context.
- **API correctness**: Frontend payloads now match backend DTOs for register, delete account, device tokens, conversation finalize, and commitment sync.
- **Calendar intensity**: Users can set commitment intensity (1-10) when editing.
- **Code maintainability**: Calendar split into focused files; magic numbers centralized in constants.

---

*Generated: 2026-08-11*
*Codebase: frontend_updated2 (React Native / Expo SDK 57)*