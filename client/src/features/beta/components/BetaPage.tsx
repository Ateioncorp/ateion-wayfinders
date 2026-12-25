"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader, pageWidth } from "@/components/shared/PageHeader";
import { SignInGate } from "@/components/shared/SignInGate";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { SelectField, TextareaField } from "@/components/ui/field";
import {
  useBetaStatus,
  useBetaSurveys,
  useRespondToSurvey,
  useSubmitBetaFeedback,
} from "../hooks";
import type { BetaFeedbackKind, BetaSurvey } from "../api";

const FEEDBACK_KINDS: Record<BetaFeedbackKind, string> = {
  idea: "An idea",
  bug: "Something broken",
  other: "Something else",
};

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

function FeedbackForm() {
  const save = useSubmitBetaFeedback();
  const [kind, setKind] = useState<BetaFeedbackKind>("idea");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <form
      className="max-w-xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(
          { kind, message },
          {
            onSuccess: () => {
              setMessage("");
              setSent(true);
            },
          },
        );
      }}
    >
      <SelectField
        label="What kind of feedback is it?"
        value={kind}
        onChange={(event) => {
          setSent(false);
          setKind(event.target.value as BetaFeedbackKind);
        }}
      >
        {Object.entries(FEEDBACK_KINDS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <TextareaField
        label="Your message"
        rows={4}
        required
        minLength={5}
        maxLength={2000}
        value={message}
        onChange={(event) => {
          setSent(false);
          setMessage(event.target.value);
        }}
      />
      <FormError message={save.error?.message} />
      {sent && (
        <p role="status" className="font-semibold">
          Thank you. The team reads every note.
        </p>
      )}
      <Button type="submit" disabled={save.isPending}>
        Send feedback
      </Button>
    </form>
  );
}

function SurveyForm({ survey }: { survey: BetaSurvey }) {
  const respond = useRespondToSurvey(survey.id);
  const [answers, setAnswers] = useState<string[]>(() => survey.questions.map(() => ""));
  const complete = answers.every((answer) => answer !== "");
  return (
    <form
      className="space-y-6 rounded-lg border bg-card p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (complete) respond.mutate(answers);
      }}
    >
      <div>
        <h3 className="text-2xl">{survey.title}</h3>
        {survey.description && <p className="mt-2 text-muted-foreground">{survey.description}</p>}
        {survey.closesAt && (
          <p className="mt-1 text-sm text-muted-foreground">
            Closes {day.format(new Date(survey.closesAt))}
          </p>
        )}
      </div>
      {survey.questions.map((question, questionIndex) => (
        <fieldset key={questionIndex}>
          <legend className="mb-2 font-semibold">{question.label}</legend>
          <div className="space-y-2">
            {question.options.map((option) => (
              <label key={option} className="flex cursor-pointer items-center gap-3">
                <input
                  type="radio"
                  name={`${survey.id}-${questionIndex}`}
                  value={option}
                  checked={answers[questionIndex] === option}
                  onChange={() =>
                    setAnswers((now) =>
                      now.map((value, index) => (index === questionIndex ? option : value)),
                    )
                  }
                  className="size-4 accent-primary"
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <FormError message={respond.error?.message} />
      {respond.isSuccess && (
        <p role="status" className="font-semibold">
          Thank you. Your answers were saved.
        </p>
      )}
      <Button type="submit" disabled={!complete || respond.isPending}>
        Submit answers
      </Button>
    </form>
  );
}

export function BetaTools() {
  const status = useBetaStatus();
  const surveys = useBetaSurveys(status.data?.isBeta === true);

  if (status.isPending) return <p role="status">Checking your beta access</p>;
  if (status.isError) {
    return (
      <StateMessage
        isError
        title="Your beta access did not load"
        action={<Button onClick={() => void status.refetch()}>Load it again</Button>}
      />
    );
  }
  if (!status.data?.isBeta) {
    return (
      <StateMessage
        title="Beta tools are for active beta cohorts"
        description="If you were invited to a beta cohort, log in with the email we added. Access ends when the cohort ends."
      />
    );
  }
  return (
    <div className="space-y-14">
      <section aria-labelledby="cohorts">
        <h2 id="cohorts" className="text-2xl sm:text-3xl">
          You are in the beta
        </h2>
        <ul className="mt-4 space-y-2">
          {status.data.cohorts.map((cohort) => (
            <li key={cohort.id} className="rounded-md border bg-card px-4 py-3">
              <span className="font-semibold">{cohort.name}</span> — access ends{" "}
              {day.format(new Date(cohort.accessEndsAt))}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="feedback">
        <h2 id="feedback" className="text-2xl sm:text-3xl">
          Send feedback
        </h2>
        <p className="mt-2 mb-5 max-w-xl text-muted-foreground">
          Tell us what helped, what broke or what you want next.
        </p>
        <FeedbackForm />
      </section>

      <section aria-labelledby="surveys">
        <h2 id="surveys" className="text-2xl sm:text-3xl">
          Surveys
        </h2>
        {surveys.isPending ? (
          <p role="status" className="mt-4">
            Loading surveys
          </p>
        ) : surveys.isError ? (
          <StateMessage
            isError
            title="Surveys did not load"
            action={<Button onClick={() => void surveys.refetch()}>Load them again</Button>}
          />
        ) : surveys.data.length === 0 ? (
          <p className="mt-4 text-muted-foreground">No surveys are open right now.</p>
        ) : (
          <div className="mt-5 space-y-8">
            {surveys.data.map((survey) =>
              survey.answered ? (
                <div key={survey.id} className="rounded-lg border bg-card p-6">
                  <h3 className="text-2xl">{survey.title}</h3>
                  <p className="mt-2 text-muted-foreground">
                    Thank you — you already answered this survey.
                  </p>
                </div>
              ) : (
                <SurveyForm key={survey.id} survey={survey} />
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export function BetaPage() {
  return (
    <SignInGate
      title="Log in to open beta tools"
      description="Feedback and surveys are open to people in an active beta cohort."
    >
      {() => (
        <div className={pageWidth}>
          <PageHeader
            title="Beta"
            intro="Help shape Wayfinders while you try what is still being built."
          />
          <div className="mt-10">
            <BetaTools />
          </div>
        </div>
      )}
    </SignInGate>
  );
}
