import type { UseFormRegisterReturn } from "react-hook-form";
import { CheckboxField } from "@/components/ui/field";

interface ConsentFieldsProps {
  adult: UseFormRegisterReturn;
  terms: UseFormRegisterReturn;
  errors: { adultDeclared?: { message?: string }; acceptTerms?: { message?: string } };
}

/** Both are required by the server for every new account, however it is created. */
export function ConsentFields({ adult, terms, errors }: ConsentFieldsProps) {
  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">Before you start</legend>
      <CheckboxField label="I am 18 or older" error={errors.adultDeclared?.message} {...adult} />
      <CheckboxField
        label="I accept the terms of use and privacy policy"
        error={errors.acceptTerms?.message}
        {...terms}
      />
    </fieldset>
  );
}
