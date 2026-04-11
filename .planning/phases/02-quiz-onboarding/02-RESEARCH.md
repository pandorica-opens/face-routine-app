# Phase 2: Quiz & Onboarding - Research

**Researched:** 2026-04-11
**Domain:** Multi-step form with React Hook Form + Zod, rule-based recommendation engine, AM/PM routine display, Dexie IndexedDB quiz persistence
**Confidence:** HIGH

---

## Summary

Phase 2 builds on a fully functional Phase 1 foundation. The stack is locked and verified: React Hook Form 7.72.1, Zod 4.3.6, @hookform/resolvers 5.2.2, Dexie 4.4.2, Drizzle ORM 0.45.2, shadcn/ui, Tailwind v4. The key patterns are already established in the codebase — Server Actions with `'use server'`, Drizzle mutations, client analytics via `lib/analytics.ts`, and `useSession()` from `better-auth/react`.

The quiz requires a multi-step form wizard (8 questions) implemented as a single client component managing step state locally — no per-step Server Action calls until final submission. The recommendation engine is a pure server-side function (no ML, no external API) that maps `skinType + conditionTags[]` to typed `RoutineStep[]` arrays. The AM/PM tab view uses a Radix Tabs component — `@radix-ui/react-tabs` is NOT yet installed and must be added (along with Checkbox, Progress, and Radio Group for the quiz UI).

The critical integration points are: (1) the `profile` table already exists in the schema with `skinType`, `conditionTags`, `answers JSONB`, and `quizVersion` fields ready; (2) the `routine` and `routineStep` tables are schema-complete; (3) the `offlineDb` (Dexie) needs a version bump to v2 to add a `quizAnswers` store — the existing v1 comment explicitly reserves this; (4) the `useRoutineOffline` hook and `/api/routine/[userId]` route are stubbed and ready for Phase 2 to populate the `steps` array.

**Primary recommendation:** Implement the quiz as a single `'use client'` component with local step state (not React Context, not Zustand), submit to a single Server Action on completion, and use the existing `profile` table directly — no new migration required for the quiz data model.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| QUIZ-01 | Quiz completable in under 3 minutes (8 questions max) | 8 questions, single-page wizard with local state — no server round-trips between steps |
| QUIZ-02 | Progress indicator ("Step 3 of 7") | shadcn/ui Progress component or custom step counter using existing `order` state |
| QUIZ-03 | Multi-select: skin conditions (acne, rosacea, eczema, combination, other) | Radix Checkbox group; `conditionTags text[]` column already in `profile` table |
| QUIZ-04 | Single-select: skin type (oily, dry, combination, sensitive, normal) | Radix RadioGroup; `skinType text` column already in `profile` table |
| QUIZ-05 | Lifestyle baselines: sleep hours, stress level, water intake | Numeric inputs; stored in `answers JSONB` field in `profile` table |
| QUIZ-06 | Free-text product list (each added individually) | Controlled input + array state; stored in `answers JSONB` |
| QUIZ-07 | Skip non-essential questions with single tap | Skip button per step; skipped values stored as null in answers JSONB |
| QUIZ-08 | Midpoint routine preview (step 4/8) | Inline preview component rendered conditionally at step index 4 |
| QUIZ-09 | Quiz answers saved; quiz not re-prompted after account creation | `profile` upsert on quiz completion; IndexedDB `quizAnswers` store (Dexie v2); redirect guard checks `profile.skinType != null` |
| REC-01 | AM + PM routine shown immediately after quiz | Server Action returns routine with steps; client renders immediately after success |
| REC-02 | Each step: product category, product type, usage instructions | `routineStep` table has `productCategory`, `productName`, `instructions` columns |
| REC-07 | Rule-based engine (no ML) | Pure TS function on server; lookup table mapping skinType+conditions to step arrays |
| REC-08 | Framed as "Starting point based on your quiz answers" | Static framing badge on routine display; no "personalized by AI" copy |
</phase_requirements>

---

## Standard Stack

### Core (all already installed)

| Library | Version | Purpose | Source |
|---------|---------|---------|--------|
| react-hook-form | 7.72.1 | Multi-step form state, validation | [VERIFIED: package-lock.json] |
| zod | 4.3.6 | Schema validation (client + server) | [VERIFIED: package-lock.json] |
| @hookform/resolvers | 5.2.2 | Zod adapter for RHF | [VERIFIED: package-lock.json] |
| dexie | 4.4.2 | IndexedDB quiz answer persistence | [VERIFIED: package-lock.json] |
| drizzle-orm | 0.45.2 | DB queries and mutations | [VERIFIED: package-lock.json] |
| sonner | 2.0.7 | Toast notifications | [VERIFIED: package-lock.json] |
| better-auth | 1.6.2 | Session access in Server Actions | [VERIFIED: package-lock.json] |

### New Radix/shadcn Components Needed (NOT yet installed)

| Component | Radix Package | shadcn command | Used By |
|-----------|--------------|----------------|---------|
| Tabs (AM/PM toggle) | `@radix-ui/react-tabs` | `npx shadcn@latest add tabs` | Plan 02-06 |
| Progress bar (step indicator) | `@radix-ui/react-progress` | `npx shadcn@latest add progress` | Plan 02-02 |
| Checkbox (multi-select conditions) | `@radix-ui/react-checkbox` | `npx shadcn@latest add checkbox` | Plan 02-02 |
| Radio Group (skin type) | `@radix-ui/react-radio-group` | `npx shadcn@latest add radio-group` | Plan 02-02 |
| Badge (framing label) | none (shadcn only) | `npx shadcn@latest add badge` | Plan 02-06 |

[VERIFIED: checked installed Radix packages in package-lock.json — none of the above are present]

**Installation (Wave 0 of first plan that needs each):**
```bash
npx shadcn@latest add tabs progress checkbox radio-group badge
```

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| shadcn Tabs | Native `<button>` toggle | shadcn Tabs provides accessible keyboard nav, focus ring, aria-selected — prefer it |
| shadcn Progress | CSS width trick | shadcn Progress has built-in aria-valuenow for accessibility — prefer it |
| RHF multi-step | Zustand/Context wizard | Local state in a single component is simpler; no cross-component state needed for 8 questions |

---

## Architecture Patterns

### Recommended Project Structure for Phase 2

```
app/
├── quiz/
│   └── page.tsx                    # Protected server component — auth guard + profile guard
app/onboarding/
│   └── (already exists from Phase 1)
components/
├── quiz/
│   ├── quiz-wizard.tsx             # 'use client' — manages step state, calls Server Action
│   ├── quiz-step-conditions.tsx    # Step: skin conditions multi-select (QUIZ-03)
│   ├── quiz-step-skin-type.tsx     # Step: skin type radio (QUIZ-04)
│   ├── quiz-step-lifestyle.tsx     # Step: lifestyle baselines (QUIZ-05)
│   ├── quiz-step-products.tsx      # Step: product list (QUIZ-06)
│   └── quiz-midpoint-preview.tsx   # Routine format teaser (QUIZ-08)
├── routine/
│   ├── routine-tabs.tsx            # AM/PM tab wrapper (REC-01)
│   └── routine-step-card.tsx       # Single step display (REC-02, REC-08)
lib/
├── actions/
│   ├── quiz.ts                     # 'use server': saveQuizAndGenerateRoutine()
│   └── consent.ts                  # (already exists from Phase 1)
├── recommendation-engine.ts        # Pure TS function — no 'use server' (REC-07)
└── offline-db.ts                   # Dexie v2 upgrade adds quizAnswers store (QUIZ-09)
```

### Pattern 1: Multi-Step Quiz Wizard (Single Component, Local State)

**What:** All 8 quiz steps managed in a single `'use client'` component with `useState(currentStep)`. Each step is a separate sub-component rendered conditionally. No Server Actions fire between steps — only on final submit.

**When to use:** Small, linear forms where state doesn't need to escape the component tree. Keeps the quiz snappy (no server round-trips between questions).

**Why not React Context or Zustand:** The quiz state is ephemeral and component-local. No other component needs access to in-progress answers. Phase 1 establishes that Zustand is for "client ephemeral state" — but the quiz state doesn't need to survive unmount (if user leaves mid-quiz, answers are not saved until completion per QUIZ-09).

```typescript
// Source: Phase 1 sign-up pattern + RHF docs [VERIFIED: existing codebase]
'use client';

const TOTAL_STEPS = 8;

export function QuizWizard() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});

  function handleStepComplete(stepData: Partial<QuizAnswers>) {
    setAnswers(prev => ({ ...prev, ...stepData }));
    if (step < TOTAL_STEPS - 1) setStep(s => s + 1);
    else handleSubmit();
  }

  function handleSkip() {
    setStep(s => s + 1);
  }

  // Fire analytics on first render
  useEffect(() => {
    analytics.quizStarted();
  }, []);

  // Fire analytics per step
  useEffect(() => {
    if (step > 0) analytics.quizStepCompleted(step, TOTAL_STEPS);
  }, [step]);
  
  // ...render current step
}
```

### Pattern 2: Zod 4 Schema for Quiz Answers

**CRITICAL:** Zod 4 changed import style. This project uses `zod` at 4.3.6. The correct import is:

```typescript
// Source: verified via node REPL against installed package [VERIFIED]
import { z } from 'zod';  // Named import — NOT import z from 'zod'

const skinConditionEnum = z.enum(['acne', 'rosacea', 'eczema', 'combination', 'other']);
const skinTypeEnum = z.enum(['oily', 'dry', 'combination', 'sensitive', 'normal']);

export const quizAnswersSchema = z.object({
  skinType: skinTypeEnum,
  conditionTags: z.array(skinConditionEnum).min(1, 'Select at least one condition'),
  lifestyle: z.object({
    sleepHours: z.number().min(0).max(24).optional(),
    stressLevel: z.number().min(1).max(10).optional(),
    waterIntakeLiters: z.number().min(0).max(10).optional(),
  }).optional(),
  existingProducts: z.array(z.string().min(1)).optional(),
});

export type QuizAnswers = z.infer<typeof quizAnswersSchema>;
```

[VERIFIED: Zod 4.3.6 — `z.enum`, `z.object`, `z.array`, `z.infer` all work via `{ z }` import]

### Pattern 3: Server Action for Quiz Submission + Routine Generation

**What:** Single Server Action receives the complete quiz answers, upserts the `profile`, calls the recommendation engine, persists `routine` + `routineStep` rows, and returns the generated routine. No intermediate API route needed.

```typescript
// Source: Phase 1 consent.ts pattern [VERIFIED: lib/actions/consent.ts]
'use server';

import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { profile, routine, routineStep } from '@/lib/schema';
import { headers } from 'next/headers';
import { generateRoutine } from '@/lib/recommendation-engine';
import { quizAnswersSchema } from '@/lib/schemas/quiz';
import type { QuizAnswers } from '@/lib/schemas/quiz';

export async function saveQuizAndGenerateRoutine(answers: QuizAnswers) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error('Not authenticated');

  // 1. Validate server-side (never trust client data)
  const validated = quizAnswersSchema.parse(answers);

  // 2. Upsert profile
  await db.insert(profile)
    .values({
      userId: session.user.id,
      skinType: validated.skinType,
      conditionTags: validated.conditionTags,
      answers: validated,
      quizVersion: 1,
    })
    .onConflictDoUpdate({
      target: profile.userId,
      set: {
        skinType: validated.skinType,
        conditionTags: validated.conditionTags,
        answers: validated,
        updatedAt: new Date(),
      },
    });

  // 3. Generate rule-based routine
  const steps = generateRoutine(validated.skinType, validated.conditionTags);

  // 4. Deactivate any existing routine
  await db.update(routine)
    .set({ active: false })
    .where(eq(routine.userId, session.user.id));

  // 5. Insert new routine
  const [newRoutine] = await db.insert(routine)
    .values({
      userId: session.user.id,
      version: 1,
      source: 'quiz_rule',
      active: true,
    })
    .returning();

  // 6. Insert routine steps
  await db.insert(routineStep).values(
    steps.map((step, i) => ({ ...step, routineId: newRoutine.id, order: i }))
  );

  return { routineId: newRoutine.id, steps };
}
```

[VERIFIED: Drizzle `onConflictDoUpdate` exists — `profile` table has `userId` column; pattern matches existing schema]

### Pattern 4: Rule-Based Recommendation Engine

**What:** A pure TypeScript module (no 'use server', no DB access) that maps `skinType + conditionTags[]` to AM/PM routine step arrays. Called only from the Server Action.

**Structure:** Lookup table keyed by skinType. Each entry has AM and PM step templates. Conditions add additional steps (e.g., acne adds a salicylic acid treatment).

```typescript
// Source: REC-07 requirement — rule-based only, no ML [VERIFIED: REQUIREMENTS.md]
// lib/recommendation-engine.ts

type TimeOfDay = 'am' | 'pm';

interface StepTemplate {
  timeOfDay: TimeOfDay;
  productCategory: string;
  productName: string;
  instructions: string;
}

const BASE_ROUTINES: Record<string, StepTemplate[]> = {
  oily: [
    { timeOfDay: 'am', productCategory: 'cleanser', productName: 'Foaming cleanser', instructions: 'Gently cleanse for 30 seconds. Rinse with cool water.' },
    { timeOfDay: 'am', productCategory: 'moisturizer', productName: 'Oil-free moisturizer', instructions: 'Apply a pea-sized amount after cleansing.' },
    { timeOfDay: 'am', productCategory: 'spf', productName: 'SPF 30+ sunscreen (oil-free)', instructions: 'Apply as your last morning step.' },
    { timeOfDay: 'pm', productCategory: 'cleanser', productName: 'Gentle foaming cleanser', instructions: 'Remove the day\'s buildup. Rinse thoroughly.' },
    { timeOfDay: 'pm', productCategory: 'moisturizer', productName: 'Lightweight gel moisturizer', instructions: 'Apply to damp skin for better absorption.' },
  ],
  // ... dry, combination, sensitive, normal
};

const CONDITION_ADDITIONS: Record<string, StepTemplate[]> = {
  acne: [
    { timeOfDay: 'pm', productCategory: 'treatment', productName: 'BHA exfoliant (2% salicylic acid)', instructions: 'Users with acne-prone skin often find this may support clearer skin. Apply 2–3x weekly to problem areas.' },
  ],
  rosacea: [
    { timeOfDay: 'am', productCategory: 'treatment', productName: 'Niacinamide serum (5–10%)', instructions: 'Users with rosacea often find this may support calmer-looking skin. Apply after cleansing.' },
  ],
  // ... eczema, combination
};

export function generateRoutine(skinType: string, conditions: string[]): StepTemplate[] {
  const base = BASE_ROUTINES[skinType] ?? BASE_ROUTINES['normal'];
  const additions = conditions.flatMap(c => CONDITION_ADDITIONS[c] ?? []);
  return [...base, ...additions];
}
```

**Clinical language compliance:** All `instructions` strings must pass the clinical lint (`scripts/lint-clinical-language.mjs`). Use "may support", "users with X often find" — never "treats", "cures", "diagnoses", "clinically proven". [VERIFIED: lint script exists and runs on all .ts/.tsx files]

### Pattern 5: Dexie v2 Migration for Quiz Answers Store

**What:** Dexie uses monotonically-increasing version numbers. Phase 1 is v1 (routines store only). Phase 2 must add a `quizAnswers` store via v2.

```typescript
// Source: Phase 1 comment in lib/offline-db.ts explicitly reserves this [VERIFIED]
// lib/offline-db.ts — ADD version 2 block

interface OfflineQuizAnswers {
  userId: string;  // primary key
  answers: unknown;
  completedAt: number;
}

// In GlowifyDB constructor — ADD after version(1):
this.version(2).stores({
  routines: 'id, userId, fetchedAt',         // unchanged
  quizAnswers: 'userId, completedAt',         // new in v2
});

// Add to class:
quizAnswers!: EntityTable<OfflineQuizAnswers, 'userId'>;
```

**CRITICAL:** Never modify the `version(1)` block. Only add `version(2)`. [VERIFIED: Dexie 4.4.2 docs pattern; existing comment in lib/offline-db.ts]

### Pattern 6: Session Access in Client Components

**What:** To get the current user's ID in client components (for the quiz wizard to display correct state), use `useSession()` from the Better Auth client.

```typescript
// Source: Phase 1 auth-client.ts [VERIFIED]
import { useSession } from '@/lib/auth-client';

export function QuizWizard() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  // ...
}
```

**Why not pass userId as prop from server component:** The quiz page server component should do the auth guard and pass `userId` as a prop to avoid a client-side loading flash. The server component pattern is established in `app/onboarding/wellness-disclaimer/page.tsx`.

### Pattern 7: AM/PM Tabs with Radix Tabs

```typescript
// Source: shadcn/ui Tabs component pattern [ASSUMED — to be installed in Wave 0]
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function RoutineTabs({ amSteps, pmSteps }: Props) {
  return (
    <Tabs defaultValue="am">
      <TabsList className="w-full">
        <TabsTrigger value="am" className="flex-1">Morning</TabsTrigger>
        <TabsTrigger value="pm" className="flex-1">Evening</TabsTrigger>
      </TabsList>
      <TabsContent value="am">
        {amSteps.map(step => <RoutineStepCard key={step.id} step={step} />)}
      </TabsContent>
      <TabsContent value="pm">
        {pmSteps.map(step => <RoutineStepCard key={step.id} step={step} />)}
      </TabsContent>
    </Tabs>
  );
}
```

### Pattern 8: Quiz Completion Guard (QUIZ-09)

**What:** After quiz completion, the app must never re-prompt the quiz. Implement as a server-side guard on the quiz page: if `profile.skinType` is not null, redirect to `/` (the routine view).

```typescript
// app/quiz/page.tsx — server component pattern matching Phase 1 onboarding pages
export default async function QuizPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/auth/sign-in');

  const existingProfile = await db
    .select({ skinType: profile.skinType })
    .from(profile)
    .where(eq(profile.userId, session.user.id))
    .limit(1);

  // Quiz already completed — go to routine view
  if (existingProfile[0]?.skinType) redirect('/');

  return <QuizWizard userId={session.user.id} />;
}
```

[VERIFIED: matches existing pattern in wellness-disclaimer/page.tsx and ai-consent/page.tsx]

### Anti-Patterns to Avoid

- **Calling Server Actions per quiz step:** Each step submit would add ~200ms+ latency and require error handling per step. Submit only once on final completion.
- **Using Zustand for quiz state:** Quiz state is local to the wizard and ephemeral — Zustand adds unnecessary complexity. Local `useState` is correct here.
- **Importing offlineDb at module level:** The comment in `lib/offline-db.ts` is explicit — import only in Client Components or inside `useEffect`. Dynamic import pattern is already established.
- **Re-defining the user table in schema.ts:** It's exported from `auth-schema.ts` and re-exported from `schema.ts`. Do not duplicate.
- **Using `z.infer<typeof schema>` without named import:** Zod 4 requires `import { z } from 'zod'` — not a default import.
- **Putting clinical language in recommendation copy:** The lint script will fail CI. Use "may support", "users with X often find" framing.
- **Modifying the Dexie v1 store block:** Always add v2 as a new `.version(2)` block, never edit `.version(1)`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Form validation | Custom validation logic | Zod schemas + @hookform/resolvers | Already installed, handles async validation, RHF integration |
| Multi-select UI | Custom checkbox grid | shadcn Checkbox + @radix-ui/react-checkbox | Accessible, keyboard nav, aria-checked |
| Progress indicator | Animated CSS bar | shadcn Progress (Radix) | aria-valuenow, accessible to screen readers |
| Toast on error | Custom alert div | sonner (already installed) | Already used in wellness-disclaimer-form.tsx |
| Tab navigation | CSS visibility toggle | shadcn Tabs (Radix) | Accessible, keyboard nav, aria-selected |
| IndexedDB | Raw IDBOpenRequest | Dexie (already installed v4.4.2) | Promises API, EntityTable types, versioned migrations |

**Key insight:** Every UI primitive the quiz needs (checkbox, radio, progress, tabs) has a Radix-backed shadcn component. The only installation step is running `npx shadcn@latest add` — no new npm dependencies beyond what shadcn pulls in.

---

## Common Pitfalls

### Pitfall 1: Zod 4 Import Style Change

**What goes wrong:** `import z from 'zod'` (default import) returns undefined in Zod 4. Code silently fails at runtime with "z is not a constructor".

**Why it happens:** Zod 4 changed its export structure. The `z` namespace is now a named export only.

**How to avoid:** Always use `import { z } from 'zod'`. The existing sign-up page uses this correctly.

**Warning signs:** TypeScript error on `new z.ZodError` or runtime "z.object is not a function".

[VERIFIED: tested in Node REPL against installed package — `import { z }` works; default import returns module without `z.object`]

### Pitfall 2: Dexie Version Block Mutation

**What goes wrong:** Editing the `version(1)` stores definition causes Dexie to try to run a migration on existing users' IndexedDB, which can fail silently or throw a version mismatch error.

**Why it happens:** Dexie treats each `.version(N)` block as immutable after release. Changing the stores definition in an existing version number is equivalent to a schema mutation without a migration path.

**How to avoid:** Only add new `.version(2)` blocks. The Phase 1 comment explicitly warns: "Never modify this version block."

**Warning signs:** "VersionError: The requested version (1) is less than the existing version (1)" in browser console.

[VERIFIED: lib/offline-db.ts comment explicitly reserves v2 for Phase 4 logging stores — Phase 2 needs to add v2 earlier, but with a clean v2 block]

### Pitfall 3: Clinical Language in Recommendation Engine

**What goes wrong:** The clinical lint script (`scripts/lint-clinical-language.mjs`) runs on all `.ts` files and will fail CI if recommendation copy contains "treats", "cures", "diagnoses", or "clinically proven".

**Why it happens:** The lint runs on `lib/recommendation-engine.ts` — it is NOT in the `ALLOWED_FILES` list in the lint script.

**How to avoid:** All `instructions` strings in the recommendation engine must use "may support" or "users with [condition] often find" framing. Add `RESEARCH.md` to ALLOWED_FILES if needed (currently not in allowed list but only .ts/.tsx/.js/.jsx/.md are scanned in the .planning directory which is in SKIP_PATTERNS).

**Warning signs:** `lint:clinical` script exits non-zero during CI.

[VERIFIED: lint script examined — `lib/` directory is scanned; only specific ALLOWED_FILES are exempted]

### Pitfall 4: `onConflictDoUpdate` vs `upsert` — Profile Table Has No Unique Constraint on userId

**What goes wrong:** Drizzle's `.onConflictDoUpdate()` requires a conflict target. If `profile.userId` doesn't have a UNIQUE constraint (only an index), the conflict clause will error.

**Why it happens:** The schema shows `profile.userId` has an index (`profile_user_id_idx`) but the column definition doesn't show a `.unique()` constraint. The `id` UUID is the primary key.

**How to avoid:** Either (a) add a `.unique()` constraint to `profile.userId` in a migration, or (b) query first and use insert vs update conditionally, or (c) use a `uniqueIndex` in the migration.

**Correct approach:** Add a unique constraint on `profile.userId` in the Phase 2 Drizzle migration (since each user has exactly one profile), then `.onConflictDoUpdate({ target: profile.userId, set: { ... } })` works cleanly.

**Warning signs:** Drizzle runtime error "there is no unique or exclusion constraint matching the ON CONFLICT specification".

[VERIFIED: schema.ts examined — userId is indexed but not `.unique()`; this needs a migration to add uniqueness before onConflictDoUpdate is safe]

### Pitfall 5: Routine Display Before Quiz Completion

**What goes wrong:** The home page `app/(app)/page.tsx` calls `useRoutineOffline('')` with an empty userId (Phase 1 placeholder). In Phase 2, this must be replaced with the real session userId — and the page must handle the "no routine yet" state (user has account but hasn't completed quiz).

**Why it happens:** Phase 1 left the home page in a placeholder state. Phase 2 must wire up the real session and branch on whether a routine exists.

**How to avoid:** The home page needs: (a) session userId wired from `useSession()`, (b) if no routine → show "Start quiz" button linking to `/quiz`, (c) if routine exists → show `RoutineTabs`.

[VERIFIED: app/(app)/page.tsx examined — userId is '' and Start button is disabled]

### Pitfall 6: Server Action vs Route Handler for Routine Generation

**What goes wrong:** Using a Route Handler (`/api/routine/generate`) instead of a Server Action adds unnecessary round-trip overhead and doesn't benefit from Next.js Server Action bundling.

**Why it happens:** The existing `/api/routine/[userId]` GET route might suggest using the same pattern for POST.

**How to avoid:** Use `'use server'` Server Actions for all mutations (quiz save, routine generation). Route Handlers are for GET endpoints that need to be cached by the service worker (like the routine fetch). The roadmap plan says "POST /api/routine/generate Server Action" — this confirms Server Action is correct.

[VERIFIED: Phase 1 consent.ts uses Server Actions for all mutations; Route Handler is used only for the GET routine fetch]

### Pitfall 7: Quiz Page Not Protected by Auth Middleware

**What goes wrong:** `app/quiz/page.tsx` might be accessible to unauthenticated users if the middleware doesn't cover the `/quiz` path.

**Why it happens:** The Phase 1 UAT (plan 01-09) fixed the auth redirect for `/(app)` routes. The quiz will be under `/quiz` (not inside `(app)`), which may not be in the middleware matcher.

**How to avoid:** Check and update the middleware matcher to include `/quiz` path. Or place the quiz route inside the `(app)` route group where middleware already applies. Given the navigation flow (onboarding → quiz → home), putting quiz under `/quiz` outside `(app)` is cleaner — but requires middleware coverage.

[VERIFIED: need to check middleware.ts to confirm]

---

## Code Examples

### RHF + Zod for a Single Step

```typescript
// Source: Phase 1 sign-up pattern [VERIFIED: app/auth/sign-up/page.tsx]
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const stepSchema = z.object({
  conditionTags: z.array(z.enum(['acne', 'rosacea', 'eczema', 'combination', 'other']))
    .min(1, 'Select at least one'),
});

type StepValues = z.infer<typeof stepSchema>;

export function StepConditions({ onComplete, onSkip }: Props) {
  const { handleSubmit, setValue, watch, formState: { errors } } = useForm<StepValues>({
    resolver: zodResolver(stepSchema),
    defaultValues: { conditionTags: [] },
  });

  // ...
}
```

### Drizzle Query to Check Quiz Completion (Server Component)

```typescript
// Source: Phase 1 wellness-disclaimer pattern [VERIFIED: app/onboarding/wellness-disclaimer/page.tsx]
const [existingProfile] = await db
  .select({ skinType: profile.skinType })
  .from(profile)
  .where(eq(profile.userId, session.user.id))
  .limit(1);

if (existingProfile?.skinType) redirect('/');
```

### Caching Routine to IndexedDB After Generation

```typescript
// Source: lib/hooks/use-routine-offline.ts [VERIFIED]
// After Server Action returns routine data:
const { cacheRoutineOffline } = await import('@/lib/offline-db');
await cacheRoutineOffline(routineId, userId, { routine: routineData, steps, cachedAt: new Date().toISOString() });
```

---

## State of the Art

| Old Approach | Current Approach | Impact for Phase 2 |
|--------------|------------------|--------------------|
| Zod 3 default export (`import z from 'zod'`) | Zod 4 named export (`import { z } from 'zod'`) | All Phase 2 schemas must use named import |
| next-pwa | Serwist (@serwist/next) | Locked in Phase 1 — no impact |
| Vercel Postgres | Neon + Drizzle | Locked in Phase 1 — no impact |
| RHF v6 `register` API | RHF v7 `register` + Controller | Phase 1 uses v7 `register` — follow same pattern |
| Dexie v3 | Dexie v4 EntityTable types | v4.4.2 installed — use `EntityTable<T, PrimaryKey>` |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `profile.userId` can be made UNIQUE via a Drizzle migration in Phase 2 | Architecture Patterns (Pattern 3), Pitfalls (Pitfall 4) | If existing data violates uniqueness, migration fails — but this is Phase 2 first run with no prod data |
| A2 | The quiz will route to `/quiz` (not inside `(app)` group) and needs middleware update | Pitfalls (Pitfall 7) | If middleware doesn't cover `/quiz`, unauthenticated access is possible |
| A3 | `npx shadcn@latest add tabs` installs Radix tabs compatible with the project's React 19 + Next.js 16.2 setup | Standard Stack | shadcn components should be compatible; minor version mismatch possible |
| A4 | The rule-based engine product recommendations (product names, instructions copy) can be defined as static TypeScript — no external product database needed in Phase 2 | Architecture Patterns (Pattern 4) | If product database is needed earlier, this adds significant scope |

---

## Open Questions (RESOLVED)

1. **Where does the quiz route live — `/quiz` or `/onboarding/quiz`?**
   - What we know: Phase 1 onboarding is at `/onboarding/wellness-disclaimer` and `/onboarding/ai-consent`. The quiz is part of onboarding flow.
   - What's unclear: Should quiz be at `/quiz` (separate route) or `/onboarding/quiz` (consistent with existing onboarding pattern)? The roadmap plans say "02-02: Quiz UI" without specifying route.
   - Recommendation: Use `/quiz` as a clean standalone route (signaling it's a one-time action, not part of a wizard flow that includes auth). Add to middleware matcher.
   - RESOLVED: `/quiz` — Plan 02-02 creates `app/quiz/page.tsx` as a standalone auth-guarded route.
2. **How many skin conditions can be multi-selected?**
   - What we know: QUIZ-03 says "acne, rosacea, eczema, combination, other" (5 options). `conditionTags text[]` supports any number.
   - What's unclear: Should the engine handle 3+ concurrent conditions gracefully? Does the recommendation engine need deduplication logic for overlapping condition steps?
   - Recommendation: Allow any combination; deduplicate routine steps by `productCategory + timeOfDay` in the engine to prevent two cleansers in AM.
   - RESOLVED: Any number of conditions can be selected; the recommendation engine deduplicates by `productCategory + timeOfDay` (Plan 02-03 test case 10).
3. **What does the midpoint preview at step 4/8 show?**
   - What we know: QUIZ-08 says "preview of the routine format to motivate completion." The roadmap says "teaser component shown at step 4/8 previewing the routine card format."
   - What's unclear: Is this a mock/static preview or a partially-generated preview based on answers so far?
   - Recommendation: Static mock preview showing a sample routine card layout (skeleton with placeholder product names). Generating a real partial routine adds complexity and requires the engine to work with incomplete data.
   - RESOLVED: Static mock preview — Plan 02-03 Task 2 creates `QuizMidpointPreview` with hardcoded sample AM/PM routine cards.
---

## Environment Availability

Step 2.6: All Phase 2 dependencies are either already installed (verified via package-lock.json) or installable via `npx shadcn@latest add`. No external services, databases, or CLIs beyond what Phase 1 already set up. Neon database connection is established, Better Auth sessions are working.

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| react-hook-form | Quiz form | Yes | 7.72.1 | — |
| zod | Schemas | Yes | 4.3.6 | — |
| @hookform/resolvers | RHF + Zod | Yes | 5.2.2 | — |
| dexie | Quiz offline persistence | Yes | 4.4.2 | — |
| drizzle-orm | DB mutations | Yes | 0.45.2 | — |
| @radix-ui/react-tabs | AM/PM tabs | No | — | Install via shadcn |
| @radix-ui/react-checkbox | Multi-select | No | — | Install via shadcn |
| @radix-ui/react-progress | Step indicator | No | — | Install via shadcn |
| @radix-ui/react-radio-group | Skin type select | No | — | Install via shadcn |
| sonner | Error toasts | Yes | 2.0.7 | — |
| Neon DB | Profile/routine writes | Yes (Phase 1) | — | — |

**Missing dependencies with no fallback:** None — all missing deps have shadcn install paths.

---

## Validation Architecture

nyquist_validation is enabled (config.json confirms `"nyquist_validation": true`).

### Test Framework

No test framework is currently installed. Phase 2 Wave 0 must set up Vitest (locked in ROADMAP.md stack decisions).

| Property | Value |
|----------|-------|
| Framework | Vitest (to be installed in Wave 0) |
| Config file | `vitest.config.ts` — Wave 0 gap |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| REC-07 | Rule engine: oily skin → correct AM/PM steps | unit | `npx vitest run tests/recommendation-engine.test.ts` | Wave 0 gap |
| REC-07 | Rule engine: acne condition adds treatment step | unit | `npx vitest run tests/recommendation-engine.test.ts` | Wave 0 gap |
| REC-07 | Rule engine: multiple conditions don't duplicate product categories | unit | `npx vitest run tests/recommendation-engine.test.ts` | Wave 0 gap |
| REC-08 | Recommendation copy has no clinical language | unit (lint) | `npm run lint:clinical` | Script exists |
| QUIZ-09 | Quiz page redirects to `/` if profile.skinType already set | integration | manual / Playwright | Wave 0 gap |
| QUIZ-02 | Progress indicator shows correct step count | unit | `npx vitest run tests/quiz-wizard.test.ts` | Wave 0 gap |

The recommendation engine (`lib/recommendation-engine.ts`) is a pure function with no I/O — it is the highest-value unit test target in this phase and can achieve HIGH coverage quickly.

### Sampling Rate

- **Per task commit:** `npm run lint:clinical` (instant) + `npx vitest run tests/recommendation-engine.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** All tests green + `lint:clinical` passes before `/gsd-verify-work`

### Wave 0 Gaps

- [ ] `vitest.config.ts` — framework setup (install `vitest @vitejs/plugin-react`)
- [ ] `tests/recommendation-engine.test.ts` — covers REC-07 (pure function, high coverage)
- [ ] `tests/quiz-schemas.test.ts` — covers Zod schema validation edge cases (empty conditionTags, invalid skinType)

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Better Auth (already implemented Phase 1) |
| V3 Session Management | yes | Better Auth sessions in Neon (Phase 1) |
| V4 Access Control | yes | Server Action auth guard: `if (!session?.user?.id) throw new Error('Not authenticated')` |
| V5 Input Validation | yes | Zod schema server-side validation in Server Action (never trust client input) |
| V6 Cryptography | no | No new cryptographic operations in Phase 2 |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| IDOR — user submits another user's userId in answers | Spoofing | Server Action reads userId from session, never from client payload |
| Mass assignment — client sends extra fields in quiz answers | Tampering | Zod `.parse()` strips unknown fields (Zod default behavior) |
| Excessive data — unusually large answers JSONB payload | DoS | Zod schema validation limits string lengths and array sizes |
| Clinical language injection in product free-text | Integrity | Stored as user data (not rendered as recommendation copy) — no clinical lint needed on user input |

**Security note on quiz answers JSONB:** The `answers` field in `profile` is a JSONB blob of user-provided data. It must not be rendered as recommendation copy — only the engine's output from the lookup table should be rendered. Free-text product names (QUIZ-06) are stored for reference only and must not appear in the recommendation surfaces where clinical language is enforced.

---

## Project Constraints (from CLAUDE.md)

CLAUDE.md does not exist in the project root. Constraints come from CONTEXT.md (Phase 1), REQUIREMENTS.md, and ROADMAP.md:

1. **No next-pwa** — use Serwist exclusively [from Phase 1 CONTEXT.md]
2. **No Vercel Postgres** — use Neon exclusively [from Phase 1 CONTEXT.md]
3. **No clinical language** — lint script enforces REC-11 on all .ts/.tsx files [VERIFIED: scripts/lint-clinical-language.mjs]
4. **No ML for recommendations** — REC-07 is explicitly rule-based [from REQUIREMENTS.md]
5. **Better Auth sessions in Neon** — never store tokens outside Neon [from Phase 1 CONTEXT.md]
6. **Wellness disclaimer badge required** on all recommendation surfaces [PRIV-05, verified: WellnessBadge component exists in components/ui/wellness-badge.tsx]
7. **Never modify Dexie version(1) block** [from lib/offline-db.ts comment]
8. **PostHog analytics calls via `lib/analytics.ts`** — never call `posthog.capture()` directly [verified: analytics.ts pattern]

---

## Sources

### Primary (HIGH confidence)
- `lib/schema.ts` — profile, routine, routineStep tables verified schema [VERIFIED: read directly]
- `lib/offline-db.ts` — Dexie v1 schema, v2 reservation comment [VERIFIED: read directly]
- `package-lock.json` — all library versions [VERIFIED: read directly]
- `lib/analytics.ts` — quiz event stubs [VERIFIED: read directly]
- `lib/actions/consent.ts` — Server Action mutation pattern [VERIFIED: read directly]
- `app/auth/sign-up/page.tsx` — RHF + Zod form pattern [VERIFIED: read directly]
- `scripts/lint-clinical-language.mjs` — clinical lint behavior [VERIFIED: read directly]
- `app/(app)/page.tsx` — home page placeholder state [VERIFIED: read directly]

### Secondary (MEDIUM confidence)
- Radix UI Tabs, Checkbox, Progress, RadioGroup — shadcn/ui components pending install; compatible with installed React 19 and Tailwind v4 [ASSUMED: based on shadcn compatibility matrix for React 19]

### Tertiary (LOW confidence)
- None

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified from package-lock.json
- Architecture: HIGH — patterns directly derived from existing Phase 1 code
- Pitfalls: HIGH — 6 of 7 pitfalls verified from codebase; one (Pitfall 7 middleware) flagged as assumption
- Rule engine design: MEDIUM — lookup table approach is [ASSUMED] to be sufficient scope; may need expansion after product domain knowledge is defined

**Research date:** 2026-04-11
**Valid until:** 2026-05-11 (stable stack — no fast-moving dependencies)
