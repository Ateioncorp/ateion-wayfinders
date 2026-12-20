"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { enableMfa, regenerateRecoveryCodes, startMfaSetup } from "../api";
import { authKeys } from "@/lib/session";
import { CodeForm } from "./CodeForm";
import { RecoveryCodesPanel } from "./RecoveryCodesPanel";
import { TurnOffTwoStep } from "./TurnOffTwoStep";

interface TwoStepSettingsProps {
  isOn: boolean;
  /** Staff need it for the admin tools, so they cannot turn it off. The server enforces this. */
  isStaff: boolean;
}

export function TwoStepSettings({ isOn, isStaff }: TwoStepSettingsProps) {
  const queryClient = useQueryClient();
  const [askingForCode, setAskingForCode] = useState(false);
  const setup = useMutation({ mutationFn: startMfaSetup });
  const confirm = useMutation({ mutationFn: isOn ? regenerateRecoveryCodes : enableMfa });

  const finish = () => {
    setAskingForCode(false);
    setup.reset();
    confirm.reset();
    void queryClient.invalidateQueries({ queryKey: authKeys.me() });
  };

  return (
    <section aria-labelledby="two-step" className="bookplate mt-10 bg-card px-6 py-8 sm:px-10">
      <h2 id="two-step" className="text-2xl">
        Two-step verification {isOn && "is on"}
      </h2>

      {confirm.data ? (
        <RecoveryCodesPanel codes={confirm.data.recoveryCodes} onDone={finish} />
      ) : isOn ? (
        <div className="mt-2 space-y-5">
          <p className="text-muted-foreground">
            We ask for a code from your app when you log in. Lost your recovery codes, or used most
            of them? Make a new set; the old ones stop working.
          </p>
          {askingForCode ? (
            <div className="max-w-sm">
              <CodeForm
                submitLabel="Make new recovery codes"
                isPending={confirm.isPending}
                error={confirm.error}
                onCode={(code) => confirm.mutate(code)}
              />
            </div>
          ) : (
            <Button variant="outline" onClick={() => setAskingForCode(true)}>
              Make new recovery codes
            </Button>
          )}
          {isStaff ? (
            <p className="text-muted-foreground">
              Your account can use admin tools, so this has to stay on.
            </p>
          ) : (
            <TurnOffTwoStep />
          )}
        </div>
      ) : setup.data ? (
        <div className="mt-6 grid gap-8 sm:grid-cols-[auto_1fr]">
          <div>
            {/* Plain white behind the code, so every camera can read it. */}
            <div className="w-fit rounded-md border bg-white p-3">
              <QRCodeSVG value={setup.data.otpauthUrl} size={176} title="QR code for your app" />
            </div>
            <a
              href={setup.data.otpauthUrl}
              className="mt-3 inline-block font-semibold underline underline-offset-4 sm:hidden"
            >
              Open in my app
            </a>
          </div>
          <div className="min-w-0 space-y-5">
            <p>
              Scan this with your authenticator app, then type the code it shows. If you cannot
              scan, enter this key:
              <code className="mt-2 block font-mono text-sm break-all select-all">
                {setup.data.secret.match(/.{1,4}/g)?.join(" ")}
              </code>
            </p>
            <CodeForm
              submitLabel="Turn on"
              isPending={confirm.isPending}
              error={confirm.error}
              onCode={(code) => confirm.mutate(code)}
            />
          </div>
        </div>
      ) : (
        <div className="mt-2 space-y-5">
          <p className="text-muted-foreground">
            {isStaff
              ? "Your account can use admin tools. Turn this on to open them."
              : "Optional. Add a code from your phone to each login, so a stolen password is not enough. You can turn it off again at any time."}
          </p>
          <FormError message={setup.error?.message} />
          <Button disabled={setup.isPending} onClick={() => setup.mutate()}>
            Set it up
          </Button>
        </div>
      )}
    </section>
  );
}
