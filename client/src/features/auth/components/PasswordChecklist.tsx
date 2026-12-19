import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_MIN, isCommonPassword, isPersonalPassword } from "@/lib/passwordRules";

interface PasswordChecklistProps {
  password: string;
  /** The person's name and email, when the form has them. */
  details?: string[];
}

/** Each rule ticks off while typing. The server checks the same rules. */
export function PasswordChecklist({ password, details }: PasswordChecklistProps) {
  const longEnough = password.length >= PASSWORD_MIN;
  const rules = [
    { text: `At least ${PASSWORD_MIN} characters`, met: longEnough },
    {
      text: "Not a common word, pattern or repeat",
      met: longEnough && !isCommonPassword(password),
    },
    ...(details
      ? [
          {
            text: "Not your name or email",
            met: longEnough && !isPersonalPassword(password, details),
          },
        ]
      : []),
  ];
  return (
    <ul aria-label="Password rules" className="mt-2.5 space-y-1 text-[0.9375rem]">
      {rules.map(({ text, met }) => (
        <li
          key={text}
          className={cn(
            "flex items-center gap-2 transition-colors",
            met ? "font-medium text-ring" : "text-muted-foreground",
          )}
        >
          {met ? (
            <Check aria-hidden strokeWidth={3} className="size-4" />
          ) : (
            <Circle aria-hidden className="size-4" />
          )}
          {text}
          <span className="sr-only">{met ? "(done)" : "(not yet)"}</span>
        </li>
      ))}
    </ul>
  );
}
