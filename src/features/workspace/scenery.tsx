import { memo } from "react";
import { Landscape } from "@/features/workspace/landscape";
import { Fireflies, Jungle, Sky } from "@/features/workspace/nature-scenes";
import type { Scene } from "@/features/workspace/types/document";

function Dunes() {
  return (
    <>
      <path fill="#edd4b1" d="M0 138 Q120 54 240 111 T560 128 Q756 76 972 132 T1200 63 V280H0Z" />
      <path
        fill="#deab80"
        d="M0 143 Q99 163 262 117 T546 140 Q618 166 754 148 T1017 139 Q1118 171 1200 126 V280H0Z"
      />
      <path
        fill="#eec99d"
        d="M0 146 Q200 134 354 184 T762 165 Q854 125 949 147 L1200 222 V280H0Z"
      />
      <path fill="#bc7e61" d="M0 202 Q185 150 354 200 T735 202 Q915 129 1200 154 V280H0Z" />
      <path
        fill="#f2c495"
        d="M0 201 Q120 168 245 183 Q151 202 469 256 Q535 262 785 232 Q1052 151 1200 154 V280H0Z"
      />
      <path fill="#a86047" d="M0 208 Q161 188 429 261 T941 239 Q1074 183 1200 214 L1200 280H0Z" />
      <path fill="#733f37" d="M0 235 Q97 206 408 280H0ZM1200 222 Q1035 212 872 280H1200Z" />
    </>
  );
}
function Coast() {
  return (
    <>
      <path fill="#92bfcc" d="M0 130H1200V280H0Z" />
      <path
        fill="#5c8899"
        d="M0 81 L70 103 115 92 192 118 300 132H0ZM1200 65 L1140 78 1090 111 990 120 944 132H1200Z"
      />
      <path
        fill="#62a7b8"
        d="M0 158 Q100 145 200 156 T450 151 T695 163 T940 163 T1200 148 V280H0Z"
      />
      <path
        fill="#fff2d8"
        d="M224 140h100l-77 3Zm14 11h65l-49 3Zm-45 12h132l-87 3Zm17 14h85l-50 3Z"
      />
      <g transform="translate(877,163)">
        <path fill="#285369" d="M-49 1H46L30 13H-34Z M-4 -3V-96H-2V-3Z" />
        <path fill="#fff9e9" d="M-10 -7H-42L-10 -85ZM3 -6V-70Q44 -29 39 -6Z" />
        <path fill="#d76a4f" d="M-4 -96L-26 -89L-4 -83Z" />
      </g>
      <path
        fill="#398599"
        d="M0 172 Q100 157 230 190 T440 191 T702 185 T992 193 T1200 173V280H0Z"
      />
      <path fill="#1d6178" d="M0 203Q150 177 308 229 T613 221 T910 220 T1200 201V280H0Z" />
      <path
        fill="none"
        stroke="#c5e3df"
        strokeWidth="2"
        d="M70 215q84 -4 156 17M672 220q78 -28 171 -9M999 229q32 4 75 -11"
      />
      <path fill="#144457" d="M0 216Q197 273 405 252T793 258T1200 219V280H0Z" />
    </>
  );
}
function Skyline() {
  return (
    <>
      {Array.from({ length: 38 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 117) % 1200}
          cy={25 + ((i * 83) % 103)}
          r={1 + (i % 3) * 0.45}
          fill="#b1a6cf"
        />
      ))}
      {[0, 1, 2].map((layer) => (
        <g key={layer} fill={["#b1a5c6", "#807999", "#433f63"][layer]}>
          {Array.from({ length: 34 }, (_, i) => {
            const x = i * 37 - 20 - layer * 9;
            const y =
              68 + ((i * i * 23 + i * 19 + layer * 29) % 81) + layer * 45 + 40 * Math.sin(i / 10);
            return (
              <g key={i} transform={"translate(" + x + " " + y + ")"}>
                <path d="M0 0H42V230H0ZM9 0V-9H23V0Z" />
                {i % 5 === 1 && <path d="M17 0L19 -36L21 0Z" />}
                {layer > 0 &&
                  Array.from(
                    { length: 12 },
                    (_, j) =>
                      (i * 3 + j * 7) % 5 < 2 && (
                        <rect
                          key={j}
                          x={6 + (j % 3) * 11}
                          y={9 + Math.floor(j / 3) * 14}
                          width="5"
                          height="7"
                          fill="#ffdfa3"
                          opacity={layer === 1 ? 0.55 : 0.9}
                        />
                      )
                  )}
              </g>
            );
          })}
        </g>
      ))}
    </>
  );
}
function Meadow() {
  return (
    <>
      <path fill="#c1d2a1" d="M0 126 Q151 56 370 138 T806 129 T1200 100V280H0Z" />
      <path fill="#91b490" d="M0 114Q202 106 427 176T808 160T1200 123V280H0Z" />
      <path fill="#67967d" d="M0 205 Q255 80 591 195T1200 165V280H0Z" />
      <path fill="#457c63" d="M0 186Q240 212 392 238T801 209T1200 177V280H0Z" />
      <path fill="#2b604d" d="M0 219Q227 182 489 263T1200 207V280H0Z" />
      {Array.from({ length: 68 }, (_, i) => {
        const x = (i * 547) % 1200;
        const y = 280 - ((i * 31) % 113) * Math.pow(Math.abs(x - 600) / 600, 1.1);
        return (
          <g
            key={i}
            transform={"translate(" + x + " " + y + ") rotate(" + (((i * 17) % 42) - 21) + ")"}
          >
            <path stroke="#255840" strokeWidth="2" d="M0 0V130" />
            <path fill="#53895d" d="M0 38Q-18 36 -17 18 Q-1 22 0 38M0 52Q1 31 17 29 Q18 48 0 52" />
            <g fill={["#f0b16a", "#fff3d6", "#eda8a0"][i % 3]}>
              {Array.from({ length: 5 }, (_, j) => (
                <ellipse key={j} rx="3.6" ry="6.2" cy="-5" transform={"rotate(" + 72 * j + ")"} />
              ))}
            </g>
            <circle r="3.5" fill="#e99e3b" />
          </g>
        );
      })}
    </>
  );
}

const art = {
  dunes: Dunes,
  coast: Coast,
  skyline: Skyline,
  meadow: Meadow,
  jungle: Jungle,
  fireflies: Fireflies,
  sky: Sky,
};
export const Scenery = memo(function Scenery({ scene }: { scene: Scene }) {
  if (scene === "none") return null;
  if (scene === "lake") return <Landscape />;
  const Artwork = art[scene];
  if (!Artwork) return null;
  return (
    <svg
      className={"landscape scene-" + scene}
      viewBox="0 0 1200 280"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {(scene === "dunes" || scene === "meadow" || scene === "coast") && (
        <circle cx={scene === "coast" ? 260 : 860} cy="89" r="46" fill="#f4b474" />
      )}
      {scene === "skyline" && <circle cx="860" cy="89" r="46" fill="#e2cbee" />}
      <Artwork />
    </svg>
  );
});
