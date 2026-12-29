"use client";

import { useSyncExternalStore } from "react";
import styles from "../StudyScene.module.css";
import { at, handAngles, secondsOfDay } from "./clockTime";

const subscribe = (tick: () => void) => {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
};
const now = () => secondsOfDay(new Date());
/** The server does not know the reader's time, so the first HTML shows ten past ten. */
const onServer = () => at(10, 10);

/** A working clock. It shows the reader's own time, or `time` (seconds of the day) in the story. */
export function WallClock({ time }: { time?: number }) {
  const live = useSyncExternalStore(subscribe, now, onServer);
  const { hour, minute } = handAngles(time ?? live);
  const { second } = handAngles(live);
  const turn = (degrees: number) => ({ rotate: `${degrees}deg` });

  return (
    <g
      transform="translate(300 160)"
      stroke="var(--art-ink)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <circle r="38" fill="var(--card)" stroke="var(--art-pine)" strokeWidth="6" />
      {Array.from({ length: 12 }, (_, index) => (
        <path
          key={index}
          d={index % 3 ? "M0 -30 V -27" : "M0 -31 V -24"}
          transform={`rotate(${index * 30})`}
          strokeWidth={index % 3 ? 1.5 : 3}
        />
      ))}
      <path
        d="M0 0 V -17"
        strokeWidth="4.5"
        strokeLinecap="round"
        className={styles.clockHand}
        style={turn(hour)}
      />
      <path
        d="M0 0 V -26"
        strokeWidth="3"
        strokeLinecap="round"
        className={styles.clockHand}
        style={turn(minute)}
      />
      <path
        d="M0 5 V -28"
        stroke="var(--art-clay)"
        strokeWidth="1.5"
        className={styles.secondHand}
        style={turn(second)}
      />
      <circle r="4" fill="var(--art-clay)" />
    </g>
  );
}
