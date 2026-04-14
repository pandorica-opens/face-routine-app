'use client';

import { useState, useEffect, useCallback } from 'react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { analytics } from '@/lib/analytics';
import { QuizStepConditions } from './quiz-step-conditions';
import { QuizStepSkinType } from './quiz-step-skin-type';
import { QuizStepLifestyle } from './quiz-step-lifestyle';
import { QuizStepProducts } from './quiz-step-products';
import { QuizMidpointPreview } from './quiz-midpoint-preview';
import { saveQuizAndGenerateRoutine } from '@/lib/actions/quiz';
import { toast } from 'sonner';
import type { QuizAnswers } from '@/lib/schemas/quiz';

// 7 visible interactive screens:
// 0: Welcome/intro
// 1: Skin conditions (multi-select)
// 2: Skin type (single-select)
// 3: Lifestyle (optional inputs)
// 4: Midpoint preview (QuizMidpointPreview component from Plan 03)
// 5: Existing products (free-text list)
// 6: Review & confirm
// Step 7 = submitting/loading (excluded from progress indicator count)
const TOTAL_STEPS = 7;
const DRAFT_KEY = 'glowify-quiz-draft';

interface QuizWizardProps {
  userId: string;
}

export function QuizWizard({ userId }: QuizWizardProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Restore draft from sessionStorage on mount
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(DRAFT_KEY);
      if (draft) {
        const parsed = JSON.parse(draft) as { step?: number; answers?: Partial<QuizAnswers> };
        if (parsed.answers) setAnswers(parsed.answers);
        if (typeof parsed.step === 'number' && parsed.step > 0) setStep(parsed.step);
      }
    } catch {
      // Ignore parse errors — start fresh
    }
    analytics.quizStarted();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save draft to sessionStorage on every step/answers change
  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, answers }));
    } catch {
      // sessionStorage full or unavailable — ignore silently
    }
  }, [step, answers]);

  // Fire analytics on each step advance
  useEffect(() => {
    if (step > 0 && step <= TOTAL_STEPS) {
      analytics.quizStepCompleted(step, TOTAL_STEPS);
    }
  }, [step]);

  const goNext = useCallback(() => setStep(s => Math.min(s + 1, TOTAL_STEPS + 1)), []);
  const goBack = useCallback(() => setStep(s => Math.max(s - 1, 0)), []);

  function mergeAnswers(data: Partial<QuizAnswers>) {
    setAnswers(prev => ({ ...prev, ...data }));
    goNext();
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    try {
      const result = await saveQuizAndGenerateRoutine(answers as QuizAnswers);

      // Handle structured error response from Server Action —
      // display field-level errors via toast instead of a generic message.
      if (!result.success) {
        if (result.fieldErrors) {
          // Show the first field error in a descriptive toast
          const firstField = Object.keys(result.fieldErrors)[0];
          const firstMessage = result.fieldErrors[firstField][0];
          toast.error(`${firstField}: ${firstMessage}`);
        } else {
          toast.error(result.error);
        }
        setIsSubmitting(false);
        return;
      }

      // Cache quiz answers to IndexedDB (QUIZ-09)
      const { saveQuizAnswersOffline, cacheRoutineOffline } = await import('@/lib/offline-db');
      await saveQuizAnswersOffline(userId, answers);

      // Cache routine to IndexedDB for offline reading
      if (result.routineId) {
        await cacheRoutineOffline(result.routineId, userId, {
          routine: { id: result.routineId },
          steps: result.steps,
          cachedAt: new Date().toISOString(),
        });
      }

      analytics.quizCompleted();

      // Clear sessionStorage draft on successful submission
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        // Ignore
      }

      // Redirect to home to see the routine
      window.location.href = '/';
    } catch (error) {
      console.error('Quiz submission failed:', error);
      toast.error('Something went wrong. Please try again.');
      setIsSubmitting(false);
    }
  }

  const progressValue = (step / TOTAL_STEPS) * 100;

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      {/* Progress header — shown on all steps except loading */}
      {step <= TOTAL_STEPS && (
        <div className="space-y-2">
          <Progress
            value={progressValue}
            className="w-full [&>div]:transition-all [&>div]:duration-500 [&>div]:ease-in-out"
            aria-label={`Quiz progress: step ${step + 1} of ${TOTAL_STEPS}`}
          />
          <p className="text-sm text-muted-foreground text-center">
            Step {step + 1} of {TOTAL_STEPS}
          </p>
        </div>
      )}

      {/* Step 0: Welcome */}
      {step === 0 && (
        <div className="space-y-6 text-center">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold">Let&apos;s build your routine</h1>
            <p className="text-muted-foreground">
              Answer a few quick questions so we can create a personalized skincare routine tailored to your skin.
            </p>
            <p className="text-sm text-muted-foreground">
              Takes about 2&ndash;3 minutes &bull; Skip any question you prefer not to answer
            </p>
          </div>
          <Button onClick={goNext} className="w-full min-h-[44px]">
            Start
          </Button>
        </div>
      )}

      {/* Step 1: Skin conditions */}
      {step === 1 && (
        <QuizStepConditions
          onComplete={mergeAnswers}
          onSkip={goNext}
          onBack={goBack}
          defaultValues={answers}
        />
      )}

      {/* Step 2: Skin type */}
      {step === 2 && (
        <QuizStepSkinType
          onComplete={mergeAnswers}
          onSkip={goNext}
          onBack={goBack}
          defaultValues={answers}
        />
      )}

      {/* Step 3: Lifestyle */}
      {step === 3 && (
        <QuizStepLifestyle
          onComplete={mergeAnswers}
          onSkip={goNext}
          onBack={goBack}
          defaultValues={answers}
        />
      )}

      {/* Step 4: Midpoint preview — QuizMidpointPreview component from Plan 03 */}
      {step === 4 && (
        <div className="space-y-6">
          <QuizMidpointPreview />
          <div className="flex gap-3">
            <Button variant="outline" onClick={goBack} className="min-h-[44px]">
              Back
            </Button>
            <Button onClick={goNext} className="flex-1 min-h-[44px]">
              Continue
            </Button>
          </div>
        </div>
      )}

      {/* Step 5: Products */}
      {step === 5 && (
        <QuizStepProducts
          onComplete={mergeAnswers}
          onSkip={goNext}
          onBack={goBack}
          defaultValues={answers}
        />
      )}

      {/* Step 6: Review */}
      {step === 6 && (
        <div className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">Review your answers</h2>
            <p className="text-sm text-muted-foreground">
              Make sure everything looks right before we generate your routine.
            </p>
          </div>

          <div className="space-y-3 rounded-lg border p-4 text-sm">
            <div>
              <span className="font-medium">Skin type: </span>
              <span className="capitalize">{answers.skinType ?? 'Not provided'}</span>
            </div>
            <div>
              <span className="font-medium">Conditions: </span>
              <span>
                {answers.conditionTags && answers.conditionTags.length > 0
                  ? answers.conditionTags.map(c => c.charAt(0).toUpperCase() + c.slice(1)).join(', ')
                  : 'Not provided'}
              </span>
            </div>
            {answers.lifestyle && (
              <div>
                <span className="font-medium">Lifestyle: </span>
                <span>
                  {[
                    answers.lifestyle.sleepHours != null && `Sleep ${answers.lifestyle.sleepHours}h`,
                    answers.lifestyle.stressLevel != null && `Stress ${answers.lifestyle.stressLevel}/10`,
                    answers.lifestyle.waterIntakeLiters != null && `Water ${answers.lifestyle.waterIntakeLiters}L`,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Skipped'}
                </span>
              </div>
            )}
            {answers.existingProducts && answers.existingProducts.length > 0 && (
              <div>
                <span className="font-medium">Current products: </span>
                <span>{answers.existingProducts.length} product(s)</span>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <Button variant="outline" onClick={goBack} disabled={isSubmitting} className="min-h-[44px]">
              Back
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 min-h-[44px]"
            >
              {isSubmitting ? 'Generating...' : 'Generate my routine'}
            </Button>
          </div>
        </div>
      )}

      {/* Step 7: Loading / submitting */}
      {step > TOTAL_STEPS && (
        <div className="flex flex-col items-center justify-center py-16 space-y-4 text-center">
          <div
            className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin"
            role="status"
            aria-label="Generating your routine"
          />
          <p className="text-lg font-medium">Generating your routine&hellip;</p>
          <p className="text-sm text-muted-foreground">This takes just a moment.</p>
        </div>
      )}
    </div>
  );
}
