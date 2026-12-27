"use client";

import Link from "next/link";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import {
  useCreateGoal,
  useDeleteGoal,
  useGoals,
  useUpdateGoal,
} from "@/features/resources/hooks/useLibrary";
import type { LearningGoal } from "@/features/resources/types";

const STATUS_LABEL: Record<LearningGoal["status"], string> = {
  active: "Active",
  achieved: "Achieved",
  archived: "Archived",
};

function GoalRow({ goal }: { goal: LearningGoal }) {
  const update = useUpdateGoal(goal.id);
  const remove = useDeleteGoal(goal.id);
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 border-b py-4">
      <div className="min-w-0">
        <p className="font-semibold">{goal.title}</p>
        {goal.description && <p className="text-muted-foreground">{goal.description}</p>}
        <p className="text-sm text-muted-foreground">
          {STATUS_LABEL[goal.status]}
          {goal.targetDate && ` · by ${new Date(goal.targetDate).toLocaleDateString("en-IN")}`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {goal.status !== "achieved" && (
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => update.mutate({ status: "achieved" })}
          >
            Mark achieved
          </Button>
        )}
        {goal.status === "active" && (
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => update.mutate({ status: "archived" })}
          >
            Archive
          </Button>
        )}
        {goal.status !== "active" && (
          <Button
            size="sm"
            variant="outline"
            disabled={update.isPending}
            onClick={() => update.mutate({ status: "active" })}
          >
            Make active
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          disabled={remove.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${goal.title}"?`)) remove.mutate(undefined);
          }}
        >
          Delete
        </Button>
      </div>
    </li>
  );
}

export function GoalsPanel() {
  const { data: goals = [], isPending, isError, refetch } = useGoals();
  const create = useCreateGoal();
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("");

  if (isPending) return <p role="status">Loading your goals</p>;
  if (isError) {
    return <Button onClick={() => void refetch()}>Load goals again</Button>;
  }

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
      <div>
        {goals.length === 0 ? (
          <p className="text-lg text-muted-foreground">
            No goals yet. Write one thing you want to learn next.
          </p>
        ) : (
          <ul>
            {goals.map((goal) => (
              <GoalRow key={goal.id} goal={goal} />
            ))}
          </ul>
        )}
      </div>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate(
            { title, targetDate: targetDate ? new Date(targetDate).toISOString() : null },
            { onSuccess: () => { setTitle(""); setTargetDate(""); } },
          );
        }}
      >
        <Field
          label="New goal"
          required
          minLength={2}
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <Field
          label="Target date (optional)"
          type="date"
          value={targetDate}
          onChange={(event) => setTargetDate(event.target.value)}
        />
        <FormError message={create.error?.message} />
        <Button type="submit" disabled={create.isPending}>
          Add goal
        </Button>
      </form>
    </div>
  );
}

export function ResourceGoalLink() {
  return (
    <Link href="/library?tab=goals" className="text-sm font-semibold underline underline-offset-4">
      Set a learning goal
    </Link>
  );
}
