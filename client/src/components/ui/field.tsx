"use client";

import { Check, Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FieldProps extends Omit<ComponentProps<"input">, "id"> {
  label: string;
  hint?: string;
  error?: string;
}

/** A labelled input with its hint and error. Works with React Hook Form's register(). */
export function Field({ label, hint, error, className, type = "text", ...props }: FieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={cn(
            "h-12 w-full rounded-md border border-input bg-card px-3.5 text-base transition-[border-color,box-shadow] duration-150",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-art-sage/40 focus-visible:outline-none",
            "aria-invalid:border-destructive",
            isPassword && "pr-12",
            className,
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-md text-muted-foreground hover:text-foreground"
          >
            {revealed ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      {note && (
        <p
          id={`${id}-note`}
          role={error ? "alert" : undefined}
          className={cn("mt-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {note}
        </p>
      )}
    </div>
  );
}

interface LabelledProps {
  label: string;
  hint?: string;
  error?: string;
}

const control =
  "w-full rounded-md border border-input bg-card px-3.5 text-base transition-[border-color,box-shadow] duration-150 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-art-sage/40 focus-visible:outline-none aria-invalid:border-destructive";

/** The label above a control and the hint or error below it. */
function Labelled({
  id,
  label,
  hint,
  error,
  children,
}: LabelledProps & { id: string; children: ReactNode }) {
  const note = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold">
        {label}
      </label>
      {children}
      {note && (
        <p
          id={`${id}-note`}
          role={error ? "alert" : undefined}
          className={cn("mt-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {note}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, { hint, error }: Pick<LabelledProps, "hint" | "error">) => ({
  id,
  "aria-invalid": error ? (true as const) : undefined,
  "aria-describedby": (error ?? hint) ? `${id}-note` : undefined,
});

type SelectFieldProps = Omit<ComponentProps<"select">, "id"> & LabelledProps;

/** Pass the <option> elements as children. */
export function SelectField({ label, hint, error, className, ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint} error={error}>
      <select
        {...describe(id, { hint, error })}
        className={cn(control, "h-12 cursor-pointer", className)}
        {...props}
      />
    </Labelled>
  );
}

type TextareaFieldProps = Omit<ComponentProps<"textarea">, "id"> & LabelledProps;

export function TextareaField({ label, hint, error, className, ...props }: TextareaFieldProps) {
  const id = useId();
  return (
    <Labelled id={id} label={label} hint={hint} error={error}>
      <textarea
        rows={4}
        {...describe(id, { hint, error })}
        className={cn(control, "py-2.5", className)}
        {...props}
      />
    </Labelled>
  );
}

interface CheckboxFieldProps extends Omit<ComponentProps<"input">, "id" | "type"> {
  label: ReactNode;
  error?: string;
}

export function CheckboxField({ label, error, ...props }: CheckboxFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex cursor-pointer gap-3 text-[0.9375rem]">
        <span className="relative mt-0.5 size-5 shrink-0">
          <input
            id={id}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-note` : undefined}
            className="peer size-5 cursor-pointer appearance-none rounded-sm border border-input bg-card transition-colors checked:border-night checked:bg-night aria-invalid:border-destructive"
            {...props}
          />
          <Check
            aria-hidden
            strokeWidth={3}
            className="pointer-events-none absolute inset-0 m-auto size-3.5 scale-0 text-night-foreground transition-transform duration-200 ease-[cubic-bezier(0.3,1.6,0.5,1)] peer-checked:scale-100"
          />
        </span>
        <span>{label}</span>
      </label>
      {error && (
        <p id={`${id}-note`} role="alert" className="mt-1 ml-8 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
