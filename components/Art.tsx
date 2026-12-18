import { brand } from "@/lib/brand";
import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  const [first, ...rest] = brand.split(" ");
  return (
    <Link
      href={href}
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

export function ToolArt({ type }: { type: "anagram" | "finder" | "guide" }) {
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
      ) : (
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
      )}
    </svg>
  );
}
