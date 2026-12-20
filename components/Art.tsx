import { brand } from "@/lib/brand";
import { routePrefetch } from "@/lib/prefetch";
import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  const [first, ...rest] = brand.split(" ");
  return (
    <Link
      href={href}
      prefetch={routePrefetch}
      aria-label={href === "/" ? brand + " home" : brand}
      className="brand"
      dir="ltr"
      lang="en"
    >
      <svg
        aria-hidden="true"
        width="37"
        height="37"
        viewBox="0 0 37 37"
        fill="currentColor"
      >
        {Array.from({ length: 9 }, (_, i) => (
          <rect
            key={i}
            x={(i % 3) * 12.75}
            y={Math.floor(i / 3) * 12.75}
            width={11}
            height={11}
            rx="2.1"
            fill={
              i === 2
                ? "#ffc736"
                : i === 4 || i === 7
                  ? "transparent"
                  : "currentColor"
            }
            stroke={i === 4 || i === 7 ? "currentColor" : undefined}
            strokeWidth={i === 4 || i === 7 ? 2 : 0}
            transform={
              i === 4
                ? "translate(1.8 1.8) scale(.90)"
                : i === 7
                  ? "translate(1.8 3) scale(.9)"
                  : undefined
            }
          />
        ))}
      </svg>
      <span className="brand-name">
        <span>{first}</span> {rest.join(" ")}
      </span>
    </Link>
  );
}

export function Rays() {
  return (
    <svg
      aria-hidden="true"
      className="rays"
      width="37"
      height="34"
      viewBox="0 0 37 34"
      stroke="#ffc43d"
      strokeWidth="4.6"
      fill="none"
      strokeLinecap="round"
    >
      <path d="M5 14 9 3m5 18L27 9m-8 20 13-1" />
    </svg>
  );
}

function Spark({
  x,
  y,
  size = 1,
  colour = "#ffc438",
}: {
  x: number;
  y: number;
  size?: number;
  colour?: string;
}) {
  return (
    <path
      fill={colour}
      stroke="none"
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0-12Q1-2 10 0Q1 1 0 12Q-1 1-10 0Q-1-2 0-12"
    />
  );
}

function Grid() {
  return (
    <g stroke="#31205b" strokeWidth="2" strokeLinejoin="round">
      <rect x="3" y="4" width="80" height="80" rx="4" fill="#9271e4" />
      <rect width="80" height="80" rx="4" fill="#fffef9" />
      <path
        strokeWidth="1.4"
        d="M0 16h80M0 32h80M0 48h80M0 64h80M16 0v80M32 0v80M48 0v80M64 0v80"
      />
      <path
        fill="#4a279a"
        strokeWidth="1.4"
        d="M16 0h16v16H16zM48 16h16v16H48zM0 32h16v16H0zM64 32h16v16H64zM16 48h16v16H16zM48 64h16v16H48z"
      />
      <g
        fontFamily="Arial,sans-serif"
        fontSize="5.5"
        fontWeight="bold"
        stroke="none"
        fill="#31205b"
      >
        <text x="2" y="6">
          1
        </text>
        <text x="34" y="6">
          2
        </text>
        <text x="2" y="22">
          3
        </text>
        <text x="18" y="38">
          4
        </text>
        <text x="34" y="54">
          5
        </text>
        <text x="2" y="70">
          6
        </text>
      </g>
    </g>
  );
}
export function DailyArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 158 132"
      width="100%"
      height="100%"
      fill="none"
    >
      <path
        d="M15 107c-16 17 26 20 15 4-5-7-16 4 6 9 9 2 22-2 33-9"
        stroke="#754dd0"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 5"
      />
      <g transform="translate(22 29) rotate(-12 40 40)">
        <Grid />
      </g>
      <g
        transform="translate(76 115) rotate(35)"
        stroke="#2a1a50"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <path d="M-8-100q0-4 4-4h8q4 0 4 4v84L0 0l-8-16Z" fill="#ffcb38" />
        <path d="M-7-88V-18L-3-19V-88" fill="#ffe985" stroke="none" />
        <path d="M3-88V-19L7-18V-88" fill="#f39e20" stroke="none" />
        <path fill="#ff9988" d="M-8-94v-6q0-4 4-4h8q4 0 4 4v6Z" />
        <path fill="#eee7ff" d="M-8-94H8v7H-8z" />
        <path d="M-8-16l5-3 3 3 3-3 5 3L0 0Z" fill="#ffdfa5" />
        <path d="M-3-6h6L0 0Z" fill="#31205b" />
      </g>
      <Spark x={14} y={26} />
      <Spark x={101} y={12} size={0.7} colour="#774be0" />
      <Spark x={132} y={97} size={1.1} />
      <Spark x={116} y={110} size={0.54} colour="#774be0" />
    </svg>
  );
}

export type Illustration =
  | "crossword"
  | "anagram"
  | "finder"
  | "guide"
  | "cryptic"
  | "synonyms"
  | "codeword"
  | "wheel"
  | "rhymes"
  | "daily"
  | "mini"
  | "weekly"
  | "abbreviations"
  | "index";

function Letter({
  x,
  y,
  text,
  size = 20,
  light = false,
}: {
  x: number;
  y: number;
  text: string;
  size?: number;
  light?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={size}
      fontWeight="750"
      fontFamily="var(--serif)"
      fill={light ? "#fff" : "#302052"}
      stroke="none"
    >
      {text}
    </text>
  );
}

function Drawing({ type }: { type: Illustration }) {
  switch (type) {
    case "cryptic":
      return (
        <>
          <g transform="rotate(10 50 48)">
            <path
              d="M37 62C37 52 24 49 24 32a26 26 0 0 1 52 0c0 17-13 20-13 30Z"
              fill="#ffd455"
            />
            <path d="M31 29q2-11 14-16" stroke="#fff7ce" strokeWidth="4" />
            <path d="M44 77q6 12 12 0" fill="#774dcb" />
            {[60, 68].map((y) => (
              <rect
                key={y}
                x="36"
                y={y}
                width="28"
                height="9"
                rx="4"
                fill={y === 60 ? "#e2d5ff" : "#b696f5"}
              />
            ))}
            <Letter x={51} y={51} size={45} text="?" />
          </g>
          <path
            d="m9 21 6 3m-7 16 7-2m70 10 7 2"
            stroke="#8255d8"
            strokeWidth="3.5"
          />
          <Spark x={88} y={18} size={0.85} />
        </>
      );
    case "synonyms":
      return (
        <>
          <g transform="rotate(-6 35 28)">
            <path
              d="M17 8h44q10 0 10 10v20q0 10-10 10H35L21 60l2-12h-6Q6 48 6 37V19Q6 8 17 8Z"
              fill="#8055d3"
            />
            <Letter x={38} y={35} text="BIG" size={21} light />
          </g>
          <g transform="rotate(5 60 59)">
            <path
              d="M34 41h49q11 0 11 11v13q0 10-11 10h-5l1 11-14-11H34q-10 0-10-10V51q0-10 10-10Z"
              fill="#ffd45a"
            />
            <Letter x={59} y={64} text="HUGE" size={17} />
          </g>
          <Spark x={85} y={20} size={0.92} />
          <Spark x={10} y={74} size={0.61} colour="#8659df" />
        </>
      );
    case "codeword":
      return (
        <>
          <g transform="translate(10 9) rotate(-8 34 34)">
            <rect x="2" y="4" width="68" height="68" rx="6" fill="#8558d5" />
            <rect width="68" height="68" rx="6" fill="#fffefa" />
            <path d="M34 0v68M0 34h68" />
            <Letter x={17} y={24} text="1" />
            <Letter x={51} y={24} text="2" />
            <Letter x={17} y={59} text="A" size={22} />
            <Letter x={51} y={59} text="?" size={22} />
          </g>
          <g transform="translate(80 45) rotate(42)">
            <path
              fill="#ffd455"
              fillRule="evenodd"
              d="M-5 13a15 15 0 1 1 10 0v40H-8v-8h4v-6h-5v-9h4ZM-5-2a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z"
            />
            <path stroke="#ffef9f" d="M1 17v31" />
          </g>
        </>
      );
    case "wheel":
      return (
        <>
          <circle cx="50" cy="45" r="32" fill="#9168df" />
          {["P", "A", "I", "N", "T", "E", "R"].map((letter, i) => {
            const angle = ((i - 1) * Math.PI) / 3;
            const x = i ? 50 + 28 * Math.cos(angle) : 50,
              y = i ? 45 + 28 * Math.sin(angle) : 45;
            return (
              <g key={letter}>
                <circle
                  cx={x}
                  cy={y}
                  r="13.4"
                  fill={i === 0 ? "#ffd451" : i % 2 ? "#fffefa" : "#e9ddff"}
                />
                <Letter x={x} y={y + 6} text={letter} size={17} />
              </g>
            );
          })}
          <Spark x={88} y={12} size={0.68} />
          <Spark x={11} y={75} size={0.72} colour="#8659df" />
        </>
      );
    case "rhymes":
      return (
        <>
          <g transform="rotate(4 50 45)">
            <path d="M31 62V22L78 6v47h-7V25L38 37v25Z" fill="#885ce0" />
            <path d="M37 29 72 17" stroke="#b499ff" strokeWidth="3" />
            <ellipse
              cx="25"
              cy="67"
              rx="15"
              ry="10.5"
              transform="rotate(-23 25 67)"
              fill="#ffcf48"
            />
            <ellipse
              cx="65"
              cy="55"
              rx="15"
              ry="10.5"
              transform="rotate(-23 65 55)"
              fill="#ffcf48"
            />
          </g>
          <path
            d="M19 45q-7-7 0-14M12 51q-13-12 0-26m74 19q8 7 0 16m5-22q13 13 0 28"
            stroke="#8960dd"
            strokeWidth="2.8"
          />
          <Spark x={49} y={10} size={0.7} />
          <Spark x={51} y={79} size={0.62} colour="#8659df" />
        </>
      );
    case "daily":
      return (
        <>
          <g transform="rotate(-7 50 45)">
            <rect x="14" y="18" width="71" height="63" rx="7" fill="#a78aea" />
            <rect x="12" y="14" width="71" height="63" rx="7" fill="#fffefa" />
            <path d="M12 34V21q0-7 7-7h57q7 0 7 7v13z" fill="#8157d5" />
            {[27, 68].map((x) => (
              <rect
                key={x}
                x={x}
                y="7"
                width="8"
                height="16"
                rx="4"
                fill="#ffd455"
              />
            ))}
            <path
              stroke="#dfd4f6"
              strokeWidth="5"
              d="M25 47h8m-8 13h8m10-13h8m-8 13h8m10-13h8"
            />
          </g>
          <circle cx="73" cy="64" r="19" fill="#ffd455" />
          <path d="m64 64 6 6 12-13" strokeWidth="4" />
        </>
      );
    case "mini":
      return (
        <>
          <g transform="translate(13 7) rotate(7 37 37) scale(.9)">
            <Grid />
            <path
              fill="#ffda62"
              strokeWidth="1.5"
              d="M16 32h48v16H16zM32 32v16m16-16v16"
            />
            {["C", "A", "T"].map((l, i) => (
              <Letter key={l} x={24 + i * 16} y={45} size={13} text={l} />
            ))}
          </g>
          <Spark x={92} y={10} size={0.67} />
          <Spark x={8} y={70} size={0.6} colour="#8558d5" />
        </>
      );
    case "weekly":
      return (
        <>
          <path d="M30 19H9q0 29 26 29m35-29h21q0 29-26 29" strokeWidth="8" />
          <path
            d="M30 19H9q0 29 26 29m35-29h21q0 29-26 29"
            stroke="#ffc732"
            strokeWidth="4"
          />
          <path d="M43 51h14v10q0 6 11 9H32q11-3 11-9Z" fill="#e9a528" />
          <path d="M25 11h50q-2 45-25 45T25 11Z" fill="#ffd458" />
          <path d="M32 17q1 15 5 20" stroke="#fff1a4" strokeWidth="4" />
          <path
            d="m50 20 4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1Z"
            fill="#8755d2"
          />
          <rect x="23" y="7" width="54" height="8" rx="4" fill="#ffe68f" />
          <rect x="27" y="69" width="46" height="13" rx="4" fill="#8255d8" />
          <path d="M43 75h14" stroke="#ffe68f" strokeWidth="4" />
          <Spark x={16} y={61} size={0.7} colour="#8255d8" />
          <Spark x={85} y={56} size={0.8} />
        </>
      );
    case "abbreviations":
    case "index":
      return (
        <>
          <g transform="rotate(-8 50 45)">
            <rect x="14" y="13" width="67" height="65" rx="6" fill="#8157d5" />
            <rect x="20" y="8" width="67" height="65" rx="6" fill="#fffefa" />
            <path d="M20 25H87V14q0-6-6-6H26q-6 0-6 6Z" fill="#ffd458" />
            <Letter
              x={53}
              y={56}
              size={28}
              text={type === "index" ? "A–Z" : "Dr"}
            />
          </g>
          <Spark x={9} y={21} size={0.62} colour="#8055d3" />
          <Spark x={89} y={73} size={0.8} />
        </>
      );
    default:
      return null;
  }
}

export function ToolArt({ type }: { type: Illustration }) {
  if (type === "crossword") return <DailyArt />;
  return (
    <svg
      width="92"
      height="86"
      viewBox="0 0 100 90"
      fill="none"
      aria-hidden="true"
      stroke="#322154"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {type === "anagram" ? (
        <>
          {["A", "B", "C"].map((l, i) => (
            <g
              key={l}
              transform={
                [
                  "translate(4 24) rotate(-14 20 20)",
                  "translate(36 8) rotate(8 20 20)",
                  "translate(51 42) rotate(13 20 20)",
                ][i]
              }
            >
              <rect
                y="3"
                width="38"
                height="38"
                rx="6"
                fill={["#e79924", "#8665d0", "#4e269d"][i]}
              />
              <rect
                width="38"
                height="38"
                rx="6"
                fill={["#ffd459", "#f1ebff", "#8659df"][i]}
              />
              <text
                x="19"
                y="28"
                textAnchor="middle"
                fontFamily="var(--serif)"
                fontWeight="800"
                fontSize="27"
                stroke="none"
                fill={i === 2 ? "white" : "#291c47"}
              >
                {l}
              </text>
            </g>
          ))}
          <Spark x={30} y={75} size={0.78} colour="#895de3" />
          <Spark x={90} y={29} size={0.65} />
        </>
      ) : type === "finder" ? (
        <>
          <g transform="translate(8 9) rotate(-8 40 40) scale(.78)">
            <Grid />
          </g>
          <g transform="translate(55 44) rotate(-42)">
            <rect x="-5" y="19" width="10" height="33" rx="4" fill="#ffcd43" />
            <circle r="25" fill="#b492ef" />
            <circle r="20" fill="#f8f5ff" />
            <path d="M-14-4q2-7 10-10" strokeWidth="3" stroke="#c1a6fa" />
            <text
              x="0"
              y="9"
              fontSize="26"
              fontWeight="bold"
              fill="#42208b"
              stroke="none"
              fontFamily="var(--serif)"
              textAnchor="middle"
              transform="rotate(35)"
            >
              ?
            </text>
          </g>
          <Spark x={87} y={13} size={0.9} />
          <Spark x={17} y={80} size={0.6} colour="#8259cf" />
        </>
      ) : type === "guide" ? (
        <>
          <g transform="translate(6 19) rotate(-7 43 30)">
            <path d="M2 8h83v54H2z" fill="#7953d1" />
            <path
              d="M44 8Q26-3 6 3v52q21-5 38 5 16-10 37-5V3Q60-3 44 8Z"
              fill="#fffdf8"
            />
            <path
              d="M44 8v52M15 16q10-2 21 3M15 25q10-2 21 3M15 34q10-2 21 3M15 43q6-2 13 1M53 19q9-4 19-3M53 28q9-4 19-3M53 37q9-4 19-3M53 46l8-2"
              stroke="#7655c6"
            />
            <path d="M62 1v21l6-5 6 4V0Z" fill="#ffd459" />
          </g>
          <Spark x={14} y={10} size={0.68} colour="#875edb" />
          <Spark x={88} y={73} size={0.97} />
        </>
      ) : (
        <Drawing type={type} />
      )}
    </svg>
  );
}
