"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/field";

interface RecoveryCodesPanelProps {
  codes: string[];
  onDone: () => void;
}

/** The only time these codes are shown, so leaving needs a clear "saved". */
export function RecoveryCodesPanel({ codes, onDone }: RecoveryCodesPanelProps) {
  const [copied, setCopied] = useState<"yes" | "failed">();
  const [saved, setSaved] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };

  return (
    <div className="mt-2 space-y-5">
      <p>
        Save these recovery codes now; we cannot show them again. If you lose your phone, each one
        logs you in once.
      </p>
      <ul className="grid grid-cols-2 gap-x-8 gap-y-2 rounded-md bg-muted p-5 font-mono sm:max-w-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => void copy()}>
          Copy all codes
        </Button>
        <span role="status" className="text-muted-foreground">
          {copied === "yes" && "Copied"}
          {copied === "failed" && "Copying was blocked. Select the codes and copy them yourself."}
        </span>
      </div>
      <CheckboxField
        label="I have saved my recovery codes"
        checked={saved}
        onChange={(event) => setSaved(event.target.checked)}
      />
      <Button disabled={!saved} onClick={onDone}>
        Done
      </Button>
    </div>
  );
}
