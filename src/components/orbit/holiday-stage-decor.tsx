"use client";

import { memo, type CSSProperties, type ReactNode } from "react";

const pine = "#34735B";
const jade = "#65A68A";
const mint = "#9AD9BC";
const cream = "#FFF7E4";
const red = "#CF534D";
const coral = "#F58067";
const gold = "#F5C450";
const lemon = "#FFE99E";
const orange = "#F19A45";
const cocoa = "#854D39";
const wood = "#BB845B";
const snow = "#FFFEFB";

type Position = { x: number; y: number; s?: number; turn?: number };

function At({ x, y, s = 1, turn = 0, children }: Position & { children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>{children}</g>;
}

const star = "M0-12 3.6-4 12-3 6 3 7 11 0 7-7 11-6 3-12-3-3.6-4Z";
const heart = "M0 10C-26-6-7-17 0-7C7-17 26-6 0 10Z";
const flake = "M0-10V10M-9-5 9 5M-9 5 9-5M-3-8 0-6 3-8M-3 8 0 6 3 8";

function Smile() {
  return <path d="M-6-2v1M6-2v1M-3 2q3 4 6 0" stroke={cocoa} strokeWidth="2.4" fill="none" />;
}

function Light({ color, i }: { color: string; i: number }) {
  return (
    <g className="oc-fest-light" style={{ animationDelay: `-${(i * 0.73) % 2.8}s` }}>
      <circle r="7" fill={color} opacity=".28" />
      <circle r="4" fill={color} stroke={cream} strokeWidth=".9" />
      <circle cx="-1" cy="-1" r="1.3" fill="white" />
    </g>
  );
}

function Sprig() {
  return (
    <g>
      <path d="M-21 3Q-4-3 20 2" stroke={pine} strokeWidth="3" fill="none" />
      <path d="M-3 0Q-10-13-22-9Q-18 0-3 0M0 0Q8-14 20-10Q18-1 0 0" fill={jade} />
      <path d="M-3 1Q-20-2-24 9Q-8 11-3 1M2 1Q18-2 24 8Q8 12 2 1" fill={pine} />
      <circle cx="-4" cy="-2" r="4" fill={red} />
      <circle cx="4" cy="-2" r="4" fill={coral} />
      <circle cy="4" r="4" fill={red} />
    </g>
  );
}

function Bow({ color = red }: { color?: string }) {
  return (
    <g fill={color}>
      <path d="M0 0C-21-22-27 7 0 0C21-22 27 7 0 0M-3 0L-11 11-6 10-4 14 1 0 7 14 8 10 13 11 3 0Z" />
      <circle r="4" fill={cream} fillOpacity=".48" />
    </g>
  );
}

function Gift({ x, y, s, color, ribbon }: Position & { color: string; ribbon: string }) {
  return (
    <At x={x} y={y} s={s}>
      <rect x="-15" y="-24" width="30" height="25" rx="3" fill={color} />
      <path d="M-15-20h30v5h-30z" fill={cocoa} opacity=".15" />
      <rect x="-17" y="-26" width="34" height="8" rx="2.5" fill={color} />
      <path d="M-3-26h6V0h-6z" fill={ribbon} />
      <At x={0} y={-26} s={0.75}>
        <Bow color={ribbon} />
      </At>
    </At>
  );
}

function Garland({ right }: { right: boolean }) {
  const count = right ? 6 : 12;
  return (
    <g
      data-holiday-slot={right ? 2 : 1}
      transform={right ? "translate(1672 0)" : "translate(4 0)"}
    >
      {Array.from({ length: count / 3 }, (_, j) => (
        <path
          key={j}
          d={`M${j * 123} 0q61.5 21 123 0`}
          stroke={pine}
          strokeWidth={10}
          fill="none"
        />
      ))}
      {Array.from({ length: count }, (_, i) => {
        const y = i % 3 === 1 ? 10 : 6;
        return (
          <At key={i} x={20 + i * 41} y={y}>
            <At x={0} y={3} s={0.89} turn={(1 - (i % 3)) * 9}>
              <Sprig />
            </At>
            <At x={15} y={9}>
              <Light color={[lemon, coral, mint][i % 3]} i={right ? i + 2 : i} />
            </At>
          </At>
        );
      })}
      <At x={right ? 229 : 473} y={0}>
        <path d="M0 0V37" stroke={wood} strokeWidth="1.7" />
        <At x={0} y={37} s={0.84}>
          <Bow />
          <path d={star} fill={gold} transform="translate(0 13) scale(.82)" />
        </At>
      </At>
    </g>
  );
}

function CocoaMug() {
  return (
    <g>
      <path d="M12-9Q34-10 23 3Q20 7 13 6" fill="none" stroke={red} strokeWidth="5" />
      <path d="M-17-12H17Q18 18 6 17H-6Q-18 18-17-12" fill={red} />
      <ellipse cy="-12" rx="17" ry="4.5" fill={cocoa} stroke={cream} strokeWidth="2.5" />
      <path d={heart} fill={cream} transform="translate(0 4) scale(.54)" />
      <path
        className="oc-fest-steam"
        d="M-6-21q-4-4 0-8t0-8M3-21q-4-4 0-9"
        fill="none"
        stroke="#C9B5A2"
        strokeWidth="2.5"
      />
    </g>
  );
}

function ChristmasTreeLandmark() {
  return (
    <>
      <path
        d="M2 156Q16 144 46 149Q67 137 96 148Q124 141 136 157Q134 171 73 171Q1 171 2 156"
        fill="#C7DBDF"
      />
      <path
        d="M2 154Q17 141 46 146Q67 134 96 145Q124 138 136 154Q134 166 73 166Q1 166 2 154"
        fill={snow}
      />
      <rect x="60" y="118" width="18" height="37" rx="5" fill={wood} />
      {[pine, "#418265", "#559675"].map((color, i) => (
        <At key={color} x={69} y={133 - i * 31} s={1 - i * 0.195}>
          <path
            d="M-3-82Q-29-34-57-13Q-65-3-45 0Q-29 7-17 2Q0 12 15 2Q34 10 45 0Q65 0 57-13Q28-37 3-82Q0-86-3-82"
            fill={color}
          />
          <path
            d="M-56-15Q-38-8-28-16Q-7-5 6-13Q25-5 37-14Q46-10 56-15Q68 1 43-2Q29 7 16-1Q0 9-15 0Q-32 6-42-2Q-66 0-56-15"
            fill={snow}
          />
          <path d="M-40-30Q-8-10 42-28" fill="none" stroke={gold} strokeWidth="3.8" />
        </At>
      ))}
      {[
        [51, 54],
        [81, 58],
        [43, 84],
        [68, 89],
        [96, 80],
        [30, 106],
        [54, 113],
        [83, 114],
        [107, 105],
      ].map(([x, y], i) => (
        <At key={x} x={x} y={y}>
          <Light i={i} color={[coral, lemon, "#A3E1FB"][i % 3]} />
        </At>
      ))}
      <At x={69} y={16} s={1.18}>
        <path d={star} className="oc-fest-light" fill={gold} stroke={cream} strokeWidth="2" />
        <path d={star} transform="scale(.5)" fill={lemon} />
      </At>
      <Gift x={32} y={154} color={red} ribbon={lemon} />
      <Gift x={109} y={153} s={1.15} color={gold} ribbon={red} />
      <Gift x={55} y={165} s={0.81} color={mint} ribbon={pine} />
      <Gift x={87} y={164} s={0.72} color={cream} ribbon={coral} />
    </>
  );
}

function Snowman() {
  return (
    <>
      <path d="M-17-28-33-41M17-28 36-44M31-40l1-9" stroke={wood} strokeWidth="3" fill="none" />
      <circle cy="-23" r="25" fill={snow} stroke="#CEDFDF" strokeWidth="2" />
      <circle cy="-57" r="20" fill={snow} stroke="#CEDFDF" strokeWidth="2" />
      <path d="M-16-69Q-11-92 11-83L19-67Z" fill={pine} />
      <circle cx="10" cy="-85" r="6" fill={cream} />
      <path d="M-17-69 18-66" stroke={jade} strokeWidth="7" />
      <At x={-2} y={-56} s={1.18}>
        <Smile />
      </At>
      <path d="M-1-57-12-54-1-53Z" fill={orange} />
      <path d="M-17-43Q0-37 16-43M9-40 17-20" stroke={red} strokeWidth="9" fill="none" />
      <path d="M13-25l6-2M-11-44l-1 6" stroke={cream} strokeWidth="2" />
      <path d="M0-27h.1M0-15h.1" stroke={pine} strokeWidth="5" />
    </>
  );
}

const SNOW_LANES = [
  [25, 226],
  [357, 571],
  [384, 355],
  [609, 392],
  [609, 732],
  [840, 571],
  [1072, 316],
  [1072, 772],
  [1303, 560],
  [1519, 366],
  [1519, 799],
  [238, 279],
  [325, 270],
  [351, 321],
] as const;

const CHRISTMAS_ANIMATION_CSS = `
  .oc-fest-light { transform-box: fill-box; transform-origin: center; animation: ocFestGlow 2.6s ease-in-out infinite; }
  .oc-fest-steam { animation: ocFestSteam 3s ease-out infinite; }
  .oc-fest-shiver, .oc-fest-breath, [data-holiday-flake] { opacity: 0; }
  .oc-fest-shiver, .oc-fest-tremble, .oc-fest-breath {
    animation: ocFestShake 8.5s linear infinite; animation-delay: var(--oc-seat-delay);
  }
  .oc-fest-tremble { animation-name: ocFestTremble; }
  .oc-fest-breath { animation-name: ocFestBreath; }
  .oc-fest-flurry, .oc-fest-fall { animation: ocFestFall linear infinite; }
  .oc-fest-flurry { animation-name: ocFestFlurry; }
  @keyframes ocFestGlow { 0%,100% { opacity:.62; scale:.9; } 50% { opacity:1; scale:1.12; } }
  @keyframes ocFestSteam { 0%,100% { opacity:0; } 30% { opacity:.82; } 100% { transform:translateY(-9px); } }
  @keyframes ocFestTremble {
    0%,11%,100% { transform:none; }
    2%,5%,8% { transform:translateX(-1.8px); } 3.5%,6.5%,9.5% { transform:translateX(1.8px); }
  }
  @keyframes ocFestShake {
    0%,13%,100% { opacity:0; transform:none; }
    2%,5%,8% { opacity:.92; transform:translateX(-2px); }
    3.5%,6.5%,9.5% { opacity:.74; transform:translateX(2px); }
  }
  @keyframes ocFestBreath {
    0%,4%,24%,100% { opacity:0; }
    4% { transform:translate(4px,-46px) scale(.42); }
    11% { opacity:.88; } 24% { transform:translate(14px,-20px); }
  }
  @keyframes ocFestFall {
    0%,100% { opacity:0; } 20%,80% { opacity:.68; }
    50% { transform:translate(5px,88px) rotate(32deg); } 100% { transform:translate(-3px,174px) rotate(-19deg); }
  }
  @keyframes ocFestFlurry {
    0%,100% { opacity:0; } 20%,80% { opacity:.92; } 100% { transform:translate(5px,92px) rotate(80deg); }
  }
  @media (prefers-reduced-motion: reduce) { .oc-fest-particles { display:none; } }
`;

export const ChristmasStudentMotion = memo(function ChristmasStudentMotion({
  index,
  reducedMotion,
}: {
  index: number;
  reducedMotion: boolean;
}) {
  return (
    <g
      aria-hidden="true"
      data-holiday-student="shiver"
      pointerEvents="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ "--oc-seat-delay": `-${((index * 47) % 85) / 10}s` } as CSSProperties}
    >
      {/* Mini hot-cocoa mug + festive bow on desk */}
      <At x={-55} y={-32} s={0.59}>
        <path d="M10-7Q29-10 21 4Q18 8 11 6" fill="none" stroke={red} strokeWidth="5" />
        <rect x="-13" y="-12" width="27" height="26" rx="7" fill={red} />
        <ellipse cy="-10" rx="12" ry="3" fill={cocoa} stroke={cream} strokeWidth="2" />
        <path d={heart} transform="translate(0 3) scale(.56)" fill={lemon} />
      </At>
      <At x={0} y={-54} s={0.83}>
        <g className={reducedMotion ? undefined : "oc-fest-tremble"}>
          <Bow />
        </g>
      </At>
      {!reducedMotion && (
        <>
          <path
            className="oc-fest-shiver"
            d="M-45-75l-6 5 5 5-6 6M-55-78l-6 6 5 5-6 7M45-75l6 5-5 5 6 6M55-78l6 6-5 5 6 7"
            fill="none"
            stroke="#698C9B"
            strokeWidth="3.4"
          />
          <path
            className="oc-fest-breath"
            d="M16-76q13-13 21-3c4-13 22-8 19 1 12 2 7 16-5 14-12 8-23-3-35-12"
            fill="white"
            stroke="#C9E2E5"
            strokeWidth="1.6"
          />
        </>
      )}
    </g>
  );
});

/**
 * Community Edition sample holiday skin: 6-slot Christmas classroom overlay
 * (top pine garlands with twinkling lights, podium hot cocoa + candy cane,
 * blackboard chalk snowman, water-cooler slot replaced with twinkling Christmas tree
 * and gifts, cozy beanbag plaid blanket + snowman + snow cedar, and teacher Santa hat).
 */
export const ChristmasStageDecor = memo(function ChristmasStageDecor({
  askingCount,
  reducedMotion,
}: {
  askingCount: number;
  reducedMotion: boolean;
}) {
  const treeScale = askingCount >= 3 ? 0.48 : askingCount ? 0.68 : 1;

  return (
    <g
      aria-hidden="true"
      data-holiday="christmas"
      pointerEvents="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {!reducedMotion && <style>{CHRISTMAS_ANIMATION_CSS}</style>}

      {/* Slots 1 & 2: Top wall pine garlands + twinkling lights */}
      <Garland right={false} />
      <Garland right />

      {/* Snow drift along top of main blackboard */}
      <path
        d="M516 17Q540 2 592 10T744 9Q818 1 911 11T1123 9Q1209 2 1278 10T1492 8Q1630 4 1683 16V19H516Z"
        fill={snow}
      />

      {/* Slot 3: Podium hot cocoa & candy cane */}
      <g data-holiday-slot="3" transform="translate(535 319) scale(.94)">
        <rect x="-37" y="17" width="74" height="8" rx="4" fill="#CFA077" />
        <path d="M-33 18H33" stroke="#E8C59F" strokeWidth="3" />
        <CocoaMug />
        {["#FFFDF4", red].map((color, i) => (
          <path
            key={color}
            d="M8-13 14-35q3-9 9-6t3 9"
            stroke={color}
            strokeWidth={5}
            strokeDasharray={i ? "4 5" : undefined}
            fill="none"
          />
        ))}
        <At x={-11} y={15} s={0.74}>
          <Sprig />
        </At>
      </g>

      {/* Slot 4: Chalk snowman on blackboard reserve zone */}
      <g
        data-holiday-slot="4"
        transform="translate(1272 193) rotate(-6) scale(.94)"
        opacity=".34"
        stroke={cream}
        fill="none"
        strokeWidth="3.1"
      >
        <path d="M-14-6a18 18 0 1 1 27-1M-14-6Q-42 33 0 34Q42 34 14-6M-18-6q18 8 36 0M7-2l5 17 8-3-5-16M-7-22v1M6-22v1M-5-15q5 5 10 0M-19 5l-15-13M19 5 32-6M-21-31l33-8M-13-33l-2-9 17-4 2 9" />
        <path d={flake} transform="translate(37 -32) scale(.7)" stroke={lemon} />
        <path d="M-45-30v12m-6-6h12M35 29v10m-5-5h10M-39 31h.2" stroke={lemon} strokeWidth="2.5" />
      </g>

      {/* Slot 5: Bookshelf pine + stockings & water-cooler replaced by twinkling Christmas tree */}
      <g data-holiday-slot="5">
        <path d="M45 326Q120 311 211 325" stroke={pine} strokeWidth="7" fill="none" />
        {[65, 106, 147, 188].map((x, i) => (
          <At key={x} x={x} y={i === 1 || i === 2 ? 318 : 322} turn={i * 5 - 8}>
            <Sprig />
          </At>
        ))}
        {[183, 211].map((x, i) => (
          <At key={x} x={x} y={328 + i * 7} turn={i * 8 - 4}>
            <path d="M-7 2H8V26Q8 36-6 36H-13C-27 36-23 20-7 21Z" fill={red} />
            <path d="M-8 5H9" stroke={snow} strokeWidth="9" />
            <path d="M-16 24Q-8 28-12 35" stroke={cream} strokeWidth="5" fill="none" />
            <path d={flake} transform="translate(0 17) scale(.49)" stroke={snow} strokeWidth="3" />
          </At>
        ))}
        <g
          data-holiday-landmark="christmas-tree"
          transform={`translate(226 ${448 - 170 * treeScale}) scale(${treeScale})`}
        >
          <ellipse cx="69" cy="160" rx="66" ry="10" fill="#837569" opacity=".14" />
          <ChristmasTreeLandmark />
        </g>
      </g>

      {/* Slot 6: Bottom-left lounge plaid throw, snowman, gift, snow-dusted cedar */}
      <g data-holiday-slot="6">
        <path d="M77 955Q111 931 162 944L177 996Q125 1006 82 988Z" fill={red} />
        <path
          d="M97 947l6 46M132 941l9 57M153 946l11 51M81 964q35-17 84-7M83 982q38-12 89-4"
          fill="none"
          stroke={cream}
          strokeWidth="5"
          opacity=".8"
        />
        <path
          d="M110 945l7 51M145 945l10 53M81 973q29-14 87-7"
          fill="none"
          stroke={coral}
          strokeWidth="2"
        />
        <path
          d="M85 990q40 16 91 8"
          fill="none"
          stroke={cream}
          strokeWidth="7"
          strokeDasharray="1 7"
          strokeLinecap="butt"
        />
        <At x={226} y={996}>
          <Snowman />
        </At>
        <Gift x={190} y={1001} color={gold} ribbon={red} />
        <path
          d="M301 886 276 922H286L267 945H282L263 961Q302 974 338 961L320 943H334L315 921H325Z"
          fill={pine}
        />
        <path
          d="M282 917q10 5 18-2 8 6 18 1M273 940q16 6 27-2 9 7 26 2M271 959q29 10 61 0"
          fill="none"
          stroke={snow}
          strokeWidth="6"
        />
        <At x={301} y={932} s={0.6}>
          <Sprig />
        </At>
      </g>

      {/* Teacher Owl Santa hat & cozy red scarf */}
      <g data-holiday-teacher="christmas" transform="translate(456 318)">
        <path d="M-37-118Q-20-161 9-146Q36-158 46-116Q29-136 21-129L33-117Z" fill={red} />
        <path d="M-35-118Q-4-129 32-118" fill="none" stroke={snow} strokeWidth="13" />
        <circle cx="45" cy="-116" r="9" fill={snow} />
        <path d="M-25-51Q0-41 25-51M14-48 23-28" fill="none" stroke={red} strokeWidth="11" />
        <path
          d="M-18-51l-2 6M-6-49v7M7-49v6M17-38l5-2M20-31l5-2"
          stroke={cream}
          strokeWidth="2"
        />
        <path d="M-22-51Q0-43 23-51" stroke={coral} strokeWidth="2" fill="none" />
      </g>

      {/* Ambient gentle snow particles across aisles */}
      {!reducedMotion && (
        <g className="oc-fest-particles">
          {SNOW_LANES.map(([x, y], i) => (
            <At x={x} y={y} key={i}>
              <g
                data-holiday-flake="snow"
                className={i >= 11 ? "oc-fest-flurry" : "oc-fest-fall"}
                style={{
                  animationDelay: `-${i * 2.31}s`,
                  animationDuration: `${(i >= 11 ? 5 : 9) + (i % 4)}s`,
                }}
              >
                <path
                  d={flake}
                  stroke="white"
                  strokeWidth="3"
                  fill="none"
                  transform="scale(.67)"
                />
              </g>
            </At>
          ))}
        </g>
      )}
    </g>
  );
});
