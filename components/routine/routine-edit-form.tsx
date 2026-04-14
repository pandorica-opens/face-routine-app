'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { editStepSchema, type EditStepInput, productCategoryEnum } from '@/lib/schemas/routine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface RoutineEditFormProps {
  stepId: string;
  defaultValues: {
    productName: string;
    productCategory: string;
    instructions: string;
  };
  onSave: (values: EditStepInput) => void;
  onDiscard: () => void;
  isPending?: boolean;
}

const PRODUCT_CATEGORY_LABELS: Record<string, string> = {
  cleanser: 'Cleanser',
  moisturizer: 'Moisturizer',
  treatment: 'Treatment',
  spf: 'SPF',
  serum: 'Serum',
  toner: 'Toner',
  exfoliant: 'Exfoliant',
  mask: 'Mask',
  eye_cream: 'Eye Cream',
  lip_care: 'Lip Care',
  other: 'Other',
};

export function RoutineEditForm({
  stepId,
  defaultValues,
  onSave,
  onDiscard,
  isPending,
}: RoutineEditFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditStepInput>({
    resolver: zodResolver(editStepSchema),
    defaultValues: {
      stepId,
      productName: defaultValues.productName,
      productCategory: defaultValues.productCategory as EditStepInput['productCategory'],
      instructions: defaultValues.instructions ?? '',
    },
  });

  function onSubmit(values: EditStepInput) {
    onSave(values);
  }

  const categoryOptions = productCategoryEnum.options;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-3">
      <input type="hidden" {...register('stepId')} />

      <div className="space-y-1">
        <Label htmlFor="edit-productName" className="text-sm font-normal">
          Product name
        </Label>
        <Input
          id="edit-productName"
          {...register('productName')}
          placeholder="e.g. CeraVe Foaming Cleanser"
          disabled={isPending}
          className="text-sm"
        />
        {errors.productName && (
          <p className="text-xs text-destructive">{errors.productName.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="edit-productCategory" className="text-sm font-normal">
          Category
        </Label>
        <select
          id="edit-productCategory"
          {...register('productCategory')}
          disabled={isPending}
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {categoryOptions.map((cat: string) => (
            <option key={cat} value={cat}>
              {PRODUCT_CATEGORY_LABELS[cat] ?? cat}
            </option>
          ))}
        </select>
        {errors.productCategory && (
          <p className="text-xs text-destructive">{errors.productCategory.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <Label htmlFor="edit-instructions" className="text-sm font-normal">
          Instructions (optional)
        </Label>
        <Input
          id="edit-instructions"
          {...register('instructions')}
          placeholder="e.g. Apply to damp skin, let absorb"
          disabled={isPending}
          className="text-sm"
        />
        {errors.instructions && (
          <p className="text-xs text-destructive">{errors.instructions.message}</p>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <Button
          type="submit"
          variant="default"
          size="sm"
          disabled={isPending}
          className="text-sm"
        >
          {isPending ? 'Saving...' : 'Save changes'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDiscard}
          disabled={isPending}
          className="text-sm"
        >
          Discard changes
        </Button>
      </div>
    </form>
  );
}
