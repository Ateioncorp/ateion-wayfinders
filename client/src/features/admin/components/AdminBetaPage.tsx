"use client";

import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { CheckboxField, Field, SelectField, TextareaField } from "@/components/ui/field";
import {
  addBetaMember,
  createAdminBetaSurvey,
  createBetaCohort,
  deleteAdminBetaSurvey,
  deleteBetaCohort,
  removeBetaMember,
  updateAdminBetaSurvey,
  updateBetaCohort,
} from "../api";
import {
  useAdminBetaSurveys,
  useAdminChange,
  useAdminPlans,
  useBetaCohorts,
  useBetaFeedback,
  useBetaMembers,
  useBetaSurveyResults,
} from "../hooks";
import { adminKeys } from "../keys";
import type {
  BetaAdminFeedback,
  BetaAdminMember,
  BetaCohortBody,
  BetaCohortRow,
  BetaSurveyQuestion,
  AdminBetaSurvey,
} from "../types";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const toEndOfDay = (date: string) => new Date(`${date}T23:59:59.999Z`).toISOString();
const dateInput = (iso: string) => iso.slice(0, 10);

const asQuestions = (value: unknown): BetaSurveyQuestion[] => {
  const raw =
    typeof value === "string"
      ? (() => {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return [];
          }
        })()
      : value;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const { label, options } = item as { label?: unknown; options?: unknown };
    if (typeof label !== "string" || !Array.isArray(options)) return [];
    return [{ label, options: options.filter((one): one is string => typeof one === "string") }];
  });
};

const FEEDBACK_KINDS: Record<string, string> = {
  idea: "Idea",
  bug: "Something broken",
  other: "Other",
};

function CohortForm({ cohort, onDone }: { cohort?: BetaCohortRow; onDone: () => void }) {
  const { data: plans = [] } = useAdminPlans();
  const [name, setName] = useState(cohort?.name ?? "");
  const [planId, setPlanId] = useState(cohort?.plan.id ?? "");
  const [accessEndsAt, setAccessEndsAt] = useState(
    cohort ? dateInput(cohort.accessEndsAt) : "",
  );
  const [maxMembers, setMaxMembers] = useState(cohort?.maxMembers?.toString() ?? "");
  const save = useAdminChange(
    (body: BetaCohortBody & { name: string; planId: string; accessEndsAt: string }) =>
      cohort ? updateBetaCohort(cohort.id, body) : createBetaCohort(body),
    adminKeys.betaCohorts(),
  );

  return (
    <form
      className="my-4 max-w-xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(
          {
            name,
            planId,
            accessEndsAt: toEndOfDay(accessEndsAt),
            maxMembers: maxMembers ? Number(maxMembers) : null,
          },
          { onSuccess: onDone },
        );
      }}
    >
      <h3 className="text-xl">{cohort ? "Edit cohort" : "New beta cohort"}</h3>
      <Field
        label="Name"
        required
        minLength={2}
        maxLength={120}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <SelectField
        label="Plan"
        required
        value={planId}
        onChange={(event) => setPlanId(event.target.value)}
      >
        <option value="">Choose a plan</option>
        {plans
          .filter((plan) => plan.isActive)
          .map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
      </SelectField>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Access ends on"
          type="date"
          required
          value={accessEndsAt}
          onChange={(event) => setAccessEndsAt(event.target.value)}
        />
        <Field
          label="Seats (optional)"
          type="number"
          min={1}
          max={100000}
          hint="Leave empty for no limit."
          value={maxMembers}
          onChange={(event) => setMaxMembers(event.target.value)}
        />
      </div>
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save cohort
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function MemberRow({ cohortId, member }: { cohortId: string; member: BetaAdminMember }) {
  const remove = useAdminChange(
    () => removeBetaMember(cohortId, member.user.id),
    adminKeys.betaMembers(cohortId),
  );
  return (
    <li className="flex flex-wrap items-center gap-3 border-b py-2">
      <div className="min-w-40 flex-1">
        <p className="text-sm font-semibold break-words">{member.user.displayName}</p>
        <p className="text-sm break-words text-muted-foreground">
          {member.user.email} · {member.status}
          {member.endsAt && ` · ends ${day.format(new Date(member.endsAt))}`}
        </p>
      </div>
      {member.status === "active" && (
        <Button
          variant="ghost"
          size="sm"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Remove ${member.user.email} from this cohort?`))
              remove.mutate(undefined);
          }}
        >
          Remove
        </Button>
      )}
      <FormError message={remove.error?.message} />
    </li>
  );
}

function MembersPanel({ cohortId }: { cohortId: string }) {
  const { data: members = [], isPending, isError, refetch } = useBetaMembers(cohortId);
  const [email, setEmail] = useState("");
  const add = useAdminChange(
    (value: string) => addBetaMember(cohortId, value),
    adminKeys.betaMembers(cohortId),
  );
  if (isPending) return <p role="status">Loading members</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The members did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <div className="mt-3 space-y-3 rounded-md border bg-background p-4">
      <h4 className="font-semibold">Members</h4>
      {members.length === 0 ? (
        <p className="text-sm text-muted-foreground">No members in this cohort yet.</p>
      ) : (
        <ul className="border-t">
          {members.map((member) => (
            <MemberRow key={member.id} cohortId={cohortId} member={member} />
          ))}
        </ul>
      )}
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate(email, { onSuccess: () => setEmail("") });
        }}
      >
        <Field
          label="Add a member by account email"
          type="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button type="submit" size="sm" variant="outline" disabled={add.isPending}>
          Add member
        </Button>
      </form>
      <FormError message={add.error?.message} />
    </div>
  );
}

function CohortsTab() {
  const { data: cohorts = [], isPending, isError, refetch } = useBetaCohorts();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [members, setMembers] = useState<string>();
  const remove = useAdminChange(deleteBetaCohort, adminKeys.betaCohorts());

  if (isPending) return <p role="status">Loading the beta cohorts</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The beta cohorts did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <div>
      <Button size="sm" onClick={() => setCreating((open) => !open)}>
        Add a cohort
      </Button>
      {creating && <CohortForm onDone={() => setCreating(false)} />}
      {cohorts.length === 0 ? (
        <StateMessage title="No beta cohorts yet" />
      ) : (
        <ul className="mt-6 border-t">
          {cohorts.map((cohort) => (
            <li key={cohort.id} className="border-b py-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">{cohort.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {cohort.plan.name} · {cohort.memberCount}
                    {cohort.maxMembers !== null && ` / ${cohort.maxMembers}`} members · access ends{" "}
                    {day.format(new Date(cohort.accessEndsAt))}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setMembers(members === cohort.id ? undefined : cohort.id)}
                >
                  {members === cohort.id ? "Close members" : "Members"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(editing === cohort.id ? undefined : cohort.id)}
                >
                  {editing === cohort.id ? "Close" : "Edit"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete "${cohort.name}" and end its members' beta access?`,
                      )
                    )
                      remove.mutate(cohort.id);
                  }}
                >
                  Delete
                </Button>
              </div>
              <FormError message={remove.error?.message} />
              {editing === cohort.id && (
                <CohortForm cohort={cohort} onDone={() => setEditing(undefined)} />
              )}
              {members === cohort.id && <MembersPanel cohortId={cohort.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FeedbackTab() {
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState("");
  const query = { page, pageSize: 20, ...(kind && { kind }) };
  const { data, isPending, isError, refetch } = useBetaFeedback(query);

  return (
    <div>
      <div className="max-w-xs">
        <SelectField
          label="Kind"
          value={kind}
          onChange={(event) => {
            setPage(1);
            setKind(event.target.value);
          }}
        >
          <option value="">Any</option>
          {Object.entries(FEEDBACK_KINDS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      {isPending ? (
        <p role="status" className="mt-6">
          Loading feedback
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The feedback did not load"
          action={<Button onClick={() => void refetch()}>Load it again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No beta feedback yet" />
      ) : (
        <>
          <ul className="mt-6 border-t">
            {data.items.map((row: BetaAdminFeedback) => (
              <li key={row.id} className="border-b py-4">
                <p className="text-sm text-muted-foreground">
                  {FEEDBACK_KINDS[row.kind] ?? row.kind}
                  {row.cohort && ` · ${row.cohort.name}`} ·{" "}
                  {day.format(new Date(row.createdAt))}
                </p>
                <p className="mt-1 whitespace-pre-line break-words">{row.message}</p>
              </li>
            ))}
          </ul>
          <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />
        </>
      )}
    </div>
  );
}

interface SurveyDraftQuestion {
  label: string;
  optionsText: string;
}

function SurveyForm({ survey, onDone }: { survey?: AdminBetaSurvey; onDone: () => void }) {
  const [title, setTitle] = useState(survey?.title ?? "");
  const [description, setDescription] = useState(survey?.description ?? "");
  const [closesAt, setClosesAt] = useState(
    survey?.closesAt ? dateInput(survey.closesAt) : "",
  );
  const [isActive, setIsActive] = useState(survey?.isActive ?? true);
  const [questions, setQuestions] = useState<SurveyDraftQuestion[]>(() =>
    survey
      ? asQuestions(survey.questions).map((question) => ({
          label: question.label,
          optionsText: question.options.join("\n"),
        }))
      : [{ label: "", optionsText: "" }],
  );
  const save = useAdminChange(
    (body: {
      title: string;
      description: string | null;
      questions: BetaSurveyQuestion[];
      isActive: boolean;
      closesAt: string | null;
    }) => (survey ? updateAdminBetaSurvey(survey.id, body) : createAdminBetaSurvey(body)),
    adminKeys.betaSurveys(),
  );

  const setQuestion = (index: number, change: Partial<SurveyDraftQuestion>) =>
    setQuestions((now) => now.map((one, at) => (at === index ? { ...one, ...change } : one)));

  return (
    <form
      className="my-4 max-w-2xl space-y-4 rounded-lg border bg-card p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(
          {
            title,
            description: description || null,
            isActive,
            closesAt: closesAt ? toEndOfDay(closesAt) : null,
            questions: questions
              .map((question) => ({
                label: question.label.trim(),
                options: question.optionsText
                  .split("\n")
                  .map((option) => option.trim())
                  .filter(Boolean),
              }))
              .filter((question) => question.label !== "" || question.options.length > 0),
          },
          { onSuccess: onDone },
        );
      }}
    >
      <h3 className="text-xl">{survey ? "Edit survey" : "New beta survey"}</h3>
      <Field
        label="Title"
        required
        minLength={2}
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextareaField
        label="Description"
        rows={2}
        maxLength={1000}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Closes on (optional)"
          type="date"
          value={closesAt}
          onChange={(event) => setClosesAt(event.target.value)}
        />
        <div className="flex items-end pb-3">
          <CheckboxField
            label="Open for answers"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
          />
        </div>
      </div>
      <div className="space-y-4">
        {questions.map((question, index) => (
          <div key={index} className="space-y-3 rounded-md border bg-background p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">Question {index + 1}</p>
              {questions.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuestions((now) => now.filter((_, at) => at !== index))}
                >
                  Remove question
                </Button>
              )}
            </div>
            <Field
              label="Question"
              maxLength={300}
              value={question.label}
              onChange={(event) => setQuestion(index, { label: event.target.value })}
            />
            <TextareaField
              label="Answer options"
              hint="One option per line. At least two."
              rows={3}
              value={question.optionsText}
              onChange={(event) => setQuestion(index, { optionsText: event.target.value })}
            />
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setQuestions((now) => [...now, { label: "", optionsText: "" }])
          }
        >
          Add a question
        </Button>
      </div>
      <FormError message={save.error?.message} />
      <div className="flex gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          Save survey
        </Button>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function SurveyResultsPanel({ surveyId }: { surveyId: string }) {
  const { data, isPending, isError, refetch } = useBetaSurveyResults(surveyId);
  if (isPending) return <p role="status">Loading results</p>;
  if (isError || !data) {
    return (
      <StateMessage
        isError
        title="The results did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <div className="mt-3 space-y-4 rounded-md border bg-background p-4">
      <p className="text-sm font-semibold">
        {data.survey.responseCount === 1
          ? "1 response"
          : `${data.survey.responseCount} responses`}
      </p>
      {data.questions.map((question) => (
        <div key={question.label}>
          <p className="font-semibold">{question.label}</p>
          <ul className="mt-1 max-w-md divide-y">
            {question.options.map((option) => (
              <li key={option.option} className="flex justify-between gap-4 py-1 text-sm">
                <span>{option.option}</span>
                <span className="tabular-nums">{option.count}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function SurveysTab() {
  const { data: surveys = [], isPending, isError, refetch } = useAdminBetaSurveys();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string>();
  const [results, setResults] = useState<string>();
  const remove = useAdminChange(deleteAdminBetaSurvey, adminKeys.betaSurveys());

  if (isPending) return <p role="status">Loading surveys</p>;
  if (isError) {
    return (
      <StateMessage
        isError
        title="The surveys did not load"
        action={<Button onClick={() => void refetch()}>Load them again</Button>}
      />
    );
  }
  return (
    <div>
      <Button size="sm" onClick={() => setCreating((open) => !open)}>
        Add a survey
      </Button>
      {creating && <SurveyForm onDone={() => setCreating(false)} />}
      {surveys.length === 0 ? (
        <StateMessage title="No beta surveys yet" />
      ) : (
        <ul className="mt-6 border-t">
          {surveys.map((survey) => (
            <li key={survey.id} className="border-b py-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-48 flex-1">
                  <p className="font-semibold">
                    {survey.title}
                    {!survey.isActive && " (closed)"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {survey._count.responses === 1
                      ? "1 response"
                      : `${survey._count.responses} responses`}
                    {survey.closesAt && ` · closes ${day.format(new Date(survey.closesAt))}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setResults(results === survey.id ? undefined : survey.id)}
                >
                  {results === survey.id ? "Close results" : "Results"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing(editing === survey.id ? undefined : survey.id)}
                >
                  {editing === survey.id ? "Close" : "Edit"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Delete "${survey.title}" and its answers?`))
                      remove.mutate(survey.id);
                  }}
                >
                  Delete
                </Button>
              </div>
              <FormError message={remove.error?.message} />
              {editing === survey.id && (
                <SurveyForm survey={survey} onDone={() => setEditing(undefined)} />
              )}
              {results === survey.id && <SurveyResultsPanel surveyId={survey.id} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const TABS = [
  { id: "cohorts", label: "Cohorts" },
  { id: "feedback", label: "Feedback" },
  { id: "surveys", label: "Surveys" },
] as const;

export function AdminBetaPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("cohorts");
  return (
    <>
      <PageHeader
        title="Beta"
        intro="Cohorts, members, feedback and surveys for people trying what is still being built."
      />
      <div role="tablist" aria-label="Beta tools" className="mt-8 flex gap-2 border-b pb-2">
        {TABS.map((one) => (
          <Button
            key={one.id}
            role="tab"
            aria-selected={tab === one.id}
            variant={tab === one.id ? "default" : "ghost"}
            size="sm"
            onClick={() => setTab(one.id)}
          >
            {one.label}
          </Button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "cohorts" && <CohortsTab />}
        {tab === "feedback" && <FeedbackTab />}
        {tab === "surveys" && <SurveysTab />}
      </div>
    </>
  );
}
