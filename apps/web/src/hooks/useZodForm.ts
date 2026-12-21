import { useCallback, useState } from 'react';
import type { ZodSchema } from 'zod';

export type FieldErrors<T> = Partial<Record<keyof T & string, string>>;

export function useZodForm<TInput extends Record<string, unknown>, TOutput = TInput>(
  schema: ZodSchema<TOutput>,
  initialValues: TInput
) {
  const [values, setValues] = useState<TInput>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<TInput>>({});

  const setField = useCallback(<K extends keyof TInput & string>(field: K, value: TInput[K]) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      return { ...prev, [field]: undefined };
    });
  }, []);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  const validate = useCallback((): TOutput | null => {
    const parsed = schema.safeParse(values);
    if (parsed.success) {
      setErrors({});
      return parsed.data;
    }

    const nextErrors: FieldErrors<TInput> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && !nextErrors[key as keyof TInput & string]) {
        nextErrors[key as keyof TInput & string] = issue.message;
      }
    }
    setErrors(nextErrors);
    return null;
  }, [schema, values]);

  return {
    values,
    errors,
    setField,
    validate,
    reset,
  };
}
