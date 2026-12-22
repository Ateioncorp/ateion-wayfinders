import { cn } from "@/lib/utils";
import styles from "../StudyScene.module.css";

const ink = { stroke: "var(--art-ink)", strokeWidth: 1.6, strokeLinejoin: "round" } as const;

/** A hoodie sleeve: an outline, then the cloth on top. */
const Sleeve = ({ d }: { d: string }) => (
  <>
    <path d={d} fill="none" stroke="var(--art-ink)" strokeWidth="45" strokeLinecap="round" />
    <path d={d} fill="none" stroke="var(--art-clay)" strokeWidth="41" strokeLinecap="round" />
  </>
);
const Fist = ({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`} {...ink}>
    <rect x="-17" y="-15" width="34" height="30" rx="13" fill="var(--art-skin)" />
    <path d="M-8 -14 V -4 M1 -15 V -4 M10 -13 V -4" stroke="var(--art-skin-deep)" strokeWidth="2" />
    <path d="M-17 2 C -24 -2 -24 -12 -14 -12" fill="var(--art-skin)" />
  </g>
);
const Palm = ({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`} {...ink}>
    <path
      d="M-14 16 C -18 0 -16 -14 -12 -22 C -10 -27 -4 -26 -4 -20 L -3 -26 C -2 -32 5 -32 5 -25 L 6 -24 C 7 -30 14 -29 13 -22 C 18 -24 20 -18 17 -10 C 16 0 14 10 12 16 Z"
      fill="var(--art-skin)"
    />
  </g>
);

const CURLS = [
  [350, 252, 30], [366, 216, 28], [396, 196, 28], [432, 194, 28], [466, 206, 28],
  [490, 236, 28], [498, 274, 26], [342, 288, 26], [346, 324, 22], [494, 314, 22],
] as const; // prettier-ignore
const FRINGE = [
  [378, 244, 18],
  [402, 232, 20],
  [432, 232, 20],
  [458, 246, 18],
] as const;

function Eye({ cx, clip }: { cx: number; clip: string }) {
  return (
    <g>
      <g className={styles.openEye}>
        <ellipse cx={cx} cy="310" rx="10.5" ry="11.5" fill="var(--art-snow)" />
        <g className={styles.pupil}>
          <circle cx={cx} cy="311" r="6.4" fill="var(--art-ink)" />
          <circle cx={cx + 2.4} cy="308" r="2.2" fill="var(--art-snow)" />
        </g>
        <ellipse
          cx={cx}
          cy="310"
          rx="11.5"
          ry="12.5"
          fill="var(--art-skin)"
          className={styles.lid}
        />
      </g>
      <path
        d={`M${cx - 10} 312 Q ${cx} 321 ${cx + 10} 312`}
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="3"
        strokeLinecap="round"
        className={styles.closedEye}
      />
      {/* The lens, with a glint that slides across now and then */}
      <circle cx={cx} cy="310" r="21" fill="var(--art-snow)" opacity="0.14" />
      <g clipPath={`url(#${clip})`}>
        <path
          d={`M${cx - 30} 330 L ${cx - 14} 290 H ${cx - 6} L ${cx - 22} 330 Z`}
          fill="var(--art-snow)"
          opacity="0.7"
          className={styles.glint}
        />
      </g>
      <circle cx={cx} cy="310" r="21" fill="none" stroke="var(--art-ink)" strokeWidth="3.6" />
    </g>
  );
}

/** The learner, facing us across the desk. Expression and pose follow the scene's chapter. */
export function Student({ id }: { id: string }) {
  const lens = (cx: number) => `${id}-lens-${cx}`;
  return (
    <g className={styles.student}>
      <defs>
        {[398, 442].map((cx) => (
          <clipPath key={cx} id={lens(cx)}>
            <circle cx={cx} cy="310" r="20" />
          </clipPath>
        ))}
      </defs>

      {/* Leaning back: the hands are hidden behind the head */}
      <g className={cn(styles.pose, styles.relax)}>
        <Sleeve d="M340 468 C 298 430 280 340 306 284 C 320 254 352 238 384 240" />
        <Sleeve d="M500 468 C 542 430 560 340 534 284 C 520 254 488 238 456 240" />
      </g>

      <g className={styles.body}>
        {/* Hood, behind the neck */}
        <path
          d="M356 456 C 344 420 376 404 398 418 L 442 418 C 464 404 496 420 484 456 C 462 474 378 474 356 456 Z"
          fill="var(--art-clay-deep)"
          {...ink}
        />
        <path
          d="M296 600 C 292 520 304 472 350 450 C 372 440 396 436 420 436 C 444 436 468 440 490 450 C 536 472 548 520 544 600 Z"
          fill="var(--art-clay)"
          {...ink}
        />
        <path
          d="M490 450 C 536 472 548 520 544 600 H 512 C 516 532 508 482 490 450 Z"
          fill="var(--art-clay-deep)"
          opacity="0.45"
        />
        <path d="M404 370 V 440 Q 420 452 436 440 V 370 Z" fill="var(--art-skin)" {...ink} />
        <path
          d="M404 384 Q 420 400 436 384 V 404 Q 420 416 404 404 Z"
          fill="var(--art-skin-deep)"
        />
        <path
          d="M372 450 C 388 472 452 472 468 450"
          fill="none"
          stroke="var(--art-clay-deep)"
          strokeWidth="5"
        />
        {/* Drawstrings, swinging a little */}
        <g
          className={styles.strings}
          stroke="var(--art-snow)"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M404 462 C 401 482 398 502 400 522" />
          <path d="M436 462 C 439 482 442 502 440 522" />
          <rect
            x="396"
            y="520"
            width="8"
            height="12"
            rx="3"
            fill="var(--art-gold)"
            stroke="var(--art-ink)"
            strokeWidth="1.2"
          />
          <rect
            x="436"
            y="520"
            width="8"
            height="12"
            rx="3"
            fill="var(--art-gold)"
            stroke="var(--art-ink)"
            strokeWidth="1.2"
          />
        </g>
        <g transform="translate(486 512)" {...ink}>
          <circle r="11" fill="var(--art-pine)" />
          <path
            d="M0 -7 L 2 -2 L 7 0 L 2 2 L 0 7 L -2 2 L -7 0 L -2 -2 Z"
            fill="var(--art-gold)"
            strokeWidth="0.8"
          />
        </g>
        {/* Headphones round the neck */}
        <path
          d="M368 452 C 378 492 462 492 472 452"
          fill="none"
          stroke="var(--art-pine)"
          strokeWidth="7"
        />
        <ellipse cx="366" cy="452" rx="13" ry="17" fill="var(--art-gold)" {...ink} />
        <ellipse cx="474" cy="452" rx="13" ry="17" fill="var(--art-gold)" {...ink} />
      </g>

      <g className={styles.head}>
        <g fill="var(--art-hair)">
          <ellipse cx="420" cy="292" rx="80" ry="86" />
          {CURLS.map(([cx, cy, r]) => (
            <circle key={cx + cy} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <g
          className={styles.curls}
          fill="none"
          stroke="var(--art-hair-light)"
          strokeWidth="3.4"
          strokeLinecap="round"
        >
          <path d="M372 212 q 10 -10 22 -6" />
          <path d="M428 186 q 14 -4 24 6" />
          <path d="M484 226 q 10 6 10 18" />
          <path d="M334 262 q 0 -14 10 -20" />
        </g>
        {[360, 480].map((cx) => (
          <g key={cx} {...ink}>
            <ellipse cx={cx} cy="318" rx="11" ry="17" fill="var(--art-skin)" />
            <path
              d={`M${cx} 310 q ${cx < 420 ? 5 : -5} 8 0 14`}
              fill="none"
              stroke="var(--art-skin-deep)"
              strokeWidth="2.4"
            />
          </g>
        ))}
        <circle cx="481" cy="334" r="3.4" fill="var(--art-gold)" stroke="var(--art-ink)" />

        <path
          d="M362 302 C 362 252 388 228 420 228 C 452 228 478 252 478 302 C 478 348 454 380 420 382 C 386 380 362 348 362 302 Z"
          fill="var(--art-skin)"
          {...ink}
        />
        <path
          d="M452 238 C 470 254 478 278 478 302 C 478 348 454 380 420 382 C 446 368 462 340 462 300 C 462 274 458 254 452 238 Z"
          fill="var(--art-skin-deep)"
          opacity="0.35"
        />
        {/* Light from the screen on the face */}
        <ellipse cx="420" cy="316" rx="56" ry="66" className={styles.screenLight} />

        <g fill="var(--art-hair)">
          <path d="M362 292 C 360 252 386 226 420 224 C 454 226 480 252 478 292 C 470 270 456 260 440 264 C 428 254 410 254 398 264 C 384 260 370 270 362 292 Z" />
          {FRINGE.map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} />
          ))}
        </g>

        <circle cx="381" cy="346" r="11" fill="var(--art-blush)" className={styles.blush} />
        <circle cx="459" cy="346" r="11" fill="var(--art-blush)" className={styles.blush} />
        <path
          d="M422 318 Q 413 334 424 338"
          fill="none"
          stroke="var(--art-skin-deep)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <Eye cx={398} clip={lens(398)} />
        <Eye cx={442} clip={lens(442)} />
        <path
          d="M419 308 Q 420 302 421 308 M377 304 L 362 300 M463 304 L 478 300"
          fill="none"
          stroke="var(--art-ink)"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <g fill="none" stroke="var(--art-hair)" strokeWidth="5" strokeLinecap="round">
          <path d="M384 280 Q 396 274 410 279" className={styles.browL} />
          <path d="M430 279 Q 444 274 456 280" className={styles.browR} />
        </g>

        {/* One mouth at a time */}
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M404 352 Q 420 366 436 352"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="3.6"
            className={cn(styles.mouth, styles.smile)}
          />
          <g className={cn(styles.mouth, styles.grin)}>
            <path
              d="M400 348 Q 420 352 440 348 Q 436 378 420 378 Q 404 378 400 348 Z"
              fill="var(--art-ink)"
            />
            <path
              d="M408 368 Q 420 362 432 368 Q 428 377 420 377 Q 412 377 408 368 Z"
              fill="var(--art-blush)"
            />
            <path d="M404 350 H 436 V 356 H 404 Z" fill="var(--art-snow)" />
          </g>
          <ellipse
            cx="424"
            cy="358"
            rx="6"
            ry="7.5"
            fill="var(--art-ink)"
            className={cn(styles.mouth, styles.oh)}
          />
          <path
            d="M403 362 Q 409 354 415 361 Q 421 368 427 361 Q 433 354 439 362"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="3.4"
            className={cn(styles.mouth, styles.wobble)}
          />
          <path
            d="M408 354 Q 420 362 432 354"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="3.4"
            className={cn(styles.mouth, styles.content)}
          />
        </g>

        {/* Little extras */}
        <path
          d="M486 252 C 479 266 477 274 486 277 C 495 274 493 266 486 252 Z"
          fill="var(--world-day-top)"
          stroke="var(--art-ink)"
          strokeWidth="1.2"
          className={styles.sweat}
        />
        <g
          className={styles.wonder}
          fill="var(--art-clay-deep)"
          fontFamily="var(--font-gloock), serif"
        >
          <text x="500" y="230" fontSize="34">
            ?
          </text>
          <text x="528" y="196" fontSize="24">
            ?
          </text>
          <text x="512" y="166" fontSize="18">
            ?
          </text>
        </g>
      </g>

      {/* Arms in front */}
      <g className={cn(styles.pose, styles.work)}>
        <g className={styles.typeL}>
          <Sleeve d="M340 470 C 314 506 314 550 350 580" />
        </g>
        <g className={styles.typeR}>
          <Sleeve d="M500 470 C 526 506 526 550 490 580" />
        </g>
      </g>
      <g className={cn(styles.pose, styles.think)}>
        <Sleeve d="M500 470 C 526 506 526 550 490 580" />
        <Sleeve d="M342 470 C 316 522 322 572 356 578 C 386 580 398 470 408 410" />
        <Fist x={412} y={394} rotate={-8} />
      </g>
      <g className={cn(styles.pose, styles.despair)}>
        <Sleeve d="M338 468 C 294 448 280 362 316 302 C 324 288 336 278 348 272" />
        <Sleeve d="M502 468 C 546 448 560 362 524 302 C 516 288 504 278 492 272" />
        <Palm x={352} y={262} rotate={-28} />
        <Palm x={488} y={262} rotate={28} />
      </g>
      <g className={cn(styles.pose, styles.cheer)}>
        <g className={styles.cheerL}>
          <Sleeve d="M338 468 C 300 430 288 340 296 246" />
          <Fist x={296} y={228} rotate={-10} />
        </g>
        <g className={styles.cheerR}>
          <Sleeve d="M502 468 C 540 430 552 340 544 246" />
          <Fist x={544} y={228} rotate={10} />
        </g>
      </g>
    </g>
  );
}
