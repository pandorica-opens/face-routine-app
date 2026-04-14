'use client';

import { useState } from 'react';
import { Drawer } from 'vaul';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { addStepSchema, type AddStepInput, productCategoryEnum } from '@/lib/schemas/routine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';

interface RoutineAddSheetProps {
  timeOfDay: 'am' | 'pm';
  onAdd: (values: AddStepInput) => void;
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

export function RoutineAddSheet({ timeOfDay, onAdd, isPending }: RoutineAddSheetProps) {
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddStepInput>({
    resolver: zodResolver(addStepSchema),
    defaultValues: {
      productName: '',
      productCategory: 'cleanser',
      timeOfDay,
      instructions: '',
    },
  });

  function onSubmit(values: AddStepInput) {
    onAdd(values);
    reset();
    setOpen(false);
  }

  const categoryOptions = productCategoryEnum.options;
  const sheetHeading = timeOfDay === 'am' ? 'Add morning step' : 'Add evening step';

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <Button
          variant="outline"
          className="w-full text-sm"
          disabled={isPending}
        >
          <Plus className="h-4 w-4 mr-1" />
          Add step
        </Button>
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Drawer.Content
          className="fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-[10px] bg-background pb-[env(safe-area-inset-bottom)]"
          aria-label={sheetHeading}
        >
          {/* Drag handle */}
          <div className="mx-auto mt-4 h-1.5 w-12 shrink-0 rounded-full bg-muted" />

          <div className="px-4 pb-6 pt-4">
            <Drawer.Title className="text-xl font-semibold mb-4">
              {sheetHeading}
            </Drawer.Title>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* timeOfDay hidden field */}
              <input type="hidden" {...register('timeOfDay')} value={timeOfDay} />

              <div className="space-y-1">
                <Label htmlFor="add-productName" className="text-sm font-normal">
                  Product name
                </Label>
                <Input
                  id="add-productName"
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
                <Label htmlFor="add-productCategory" className="text-sm font-normal">
                  Category
                </Label>
                <select
                  id="add-productCategory"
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
                <Label htmlFor="add-instructions" className="text-sm font-normal">
                  Instructions (optional)
                </Label>
                <Input
                  id="add-instructions"
                  {...register('instructions')}
                  placeholder="e.g. Apply to damp skin, let absorb"
                  disabled={isPending}
                  className="text-sm"
                />
                {errors.instructions && (
                  <p className="text-xs text-destructive">{errors.instructions.message}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="default"
                className="w-full text-sm"
                disabled={isPending}
              >
                {isPending ? 'Adding...' : 'Add step'}
              </Button>
            </form>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
