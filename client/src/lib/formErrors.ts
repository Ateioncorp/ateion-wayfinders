import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiRequestError } from "./apiClient";

/** Puts the server's field errors next to their fields, and anything else above the button. */
export const showServerErrors = <T extends FieldValues>(
  error: unknown,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
) => {
  const fieldErrors = error instanceof ApiRequestError ? error.fieldErrors : [];
  const known = fieldErrors.filter(({ field }) => fields.includes(field as Path<T>));
  known.forEach(({ field, message }) => setError(field as Path<T>, { message }));
  if (known.length === 0) {
    const message = error instanceof ApiRequestError ? error.message : "Something went wrong.";
    setError("root", { message });
  }
};
