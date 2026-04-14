'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { QuizAnswers } from '@/lib/schemas/quiz';

interface StepProps {
  onComplete: (data: Partial<QuizAnswers>) => void;
  onSkip: () => void;
  onBack: () => void;
  defaultValues?: Partial<QuizAnswers>;
}

const MAX_PRODUCTS = 20;

export function QuizStepProducts({ onComplete, onSkip, onBack, defaultValues }: StepProps) {
  const [products, setProducts] = useState<string[]>(
    defaultValues?.existingProducts ?? []
  );
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  function addProduct() {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    if (trimmed.length > 100) {
      setError('Product name must be 100 characters or less.');
      return;
    }
    if (products.length >= MAX_PRODUCTS) {
      setError(`You can add up to ${MAX_PRODUCTS} products.`);
      return;
    }
    setProducts(prev => [...prev, trimmed]);
    setInputValue('');
    setError(null);
  }

  function removeProduct(index: number) {
    setProducts(prev => prev.filter((_, i) => i !== index));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addProduct();
    }
  }

  function handleNext() {
    onComplete({
      existingProducts: products.length > 0 ? products : undefined,
    });
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">What products do you currently use?</h2>
        <p className="text-sm text-muted-foreground">
          Add any skincare products you already use. This helps us avoid duplicates in your routine.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="e.g. CeraVe Moisturizing Cream"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
            maxLength={100}
            className="min-h-[44px]"
            aria-label="Product name"
          />
          <Button
            type="button"
            variant="outline"
            onClick={addProduct}
            disabled={!inputValue.trim() || products.length >= MAX_PRODUCTS}
            className="min-h-[44px] shrink-0"
          >
            Add
          </Button>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        {products.length > 0 && (
          <ul className="space-y-2" aria-label="Added products">
            {products.map((product, index) => (
              <li
                key={index}
                className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
              >
                <span className="flex-1 truncate">{product}</span>
                <button
                  type="button"
                  onClick={() => removeProduct(index)}
                  className="text-muted-foreground hover:text-destructive transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  aria-label={`Remove ${product}`}
                >
                  &times;
                </button>
              </li>
            ))}
          </ul>
        )}

        {products.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {products.length} of {MAX_PRODUCTS} products added
          </p>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={onBack} className="min-h-[44px]">
          Back
        </Button>
        <Button variant="ghost" onClick={onSkip} className="min-h-[44px]">
          Skip
        </Button>
        <Button onClick={handleNext} className="flex-1 min-h-[44px]">
          Next
        </Button>
      </div>
    </div>
  );
}
