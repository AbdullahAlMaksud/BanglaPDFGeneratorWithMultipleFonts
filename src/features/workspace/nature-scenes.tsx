import { useId } from "react";

export function Jungle() {
  const id = useId();
  return (
    <>
      <defs>
        <radialGradient id={id + "-mist"}>
          <stop stopColor="#ffe3a1" />
          <stop offset="1" stopColor="#ffe3a1" stopOpacity="0" />
        </radialGradient>
        <g id={id + "-palm"}>
          <path d="M-8 10Q18 -105 0 -145Q26 -118 5 10Z" />
          <path
            d="M1 -140Q-46 -174 -80 -105Q-66 -118 -52 -122L-49 -131L-49 -123Q-31 -135 1 -140
            M1 -140Q-18 -168 -64 -167Q-15 -191 4 -144
            M0 -139Q-48 -141 -38 -72L-25 -100L-27 -112L-23 -104L-18 -114L-18 -121L-15 -116Z
            M0 -141Q6 -185 57 -176Q21 -165 0 -138
            M0 -140Q59 -164 83 -115L54 -127L47 -137L49 -128Q15 -136 0 -140
            M0 -140Q46 -146 48 -82L33 -102L31 -116L28 -109L21 -117L20 -127L17 -121Z"
          />
        </g>
        <g id={id + "-frond"}>
          <path d="M0 0Q-15 -80 6 -116Q7 -64 0 0" />
          {Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              transform={`translate(${i - 5} ${-20 - i * 13}) scale(${1 - i * 0.095})`}
              d="M2 0Q-26 -6 -32 -36Q-7 -26 2 0M2 0Q12 -29 39 -29Q22 -8 2 0"
            />
          ))}
        </g>
      </defs>
      <ellipse cx="707" cy="108" rx="260" ry="116" fill={`url(#${id}-mist)`} />
      <circle cx="707" cy="96" r="43" fill="#ffbd68" />
      <path
        fill="#b1d6bb"
        d="M0 114Q156 22 300 102T552 111Q604 75 649 116T777 122Q860 56 969 94L1200 72V280H0Z"
      />
      <path
        fill="#79b39a"
        d="M0 101Q70 38 115 74T249 114Q281 22 327 56T385 108Q430 64 504 136Q564 183 723 152T882 102Q940 37 993 87T1200 83V280H0Z"
      />
      <path
        fill="#509580"
        d="M0 98Q86 76 181 131T361 121C437 60 471 120 536 121L602 120Q637 121 672 164Q718 203 819 163Q893 112 963 135T1200 68V280H0Z"
      />
      <path fill="#b5e6d6" d="M532 121Q548 128 533 205H606Q580 145 598 120Z" />
      <path
        fill="#e5f8e9"
        d="M540 121Q551 133 540 195L557 193L552 156L558 161L560 121ZM581 121L576 187H587L584 142L588 121Z"
      />
      <path fill="#76c2b8" d="M347 189Q564 179 863 201L936 280H311Z" />
      <path
        fill="#d5f6de"
        d="M497 194Q508 181 526 186Q543 166 569 184Q592 170 612 189L699 196Z
        M511 202H661L581 206ZM606 215H737L646 218ZM475 222H589L552 226Z"
      />
      <g fill="#236755">
        <path
          d="M0 154Q102 94 262 147Q286 122 338 147Q367 143 402 161Q452 154 484 181L556 196Q425 194 476 217L0 265Z
          M1200 127Q1015 137 898 162Q847 149 804 173Q770 162 731 187L666 198Q837 202 738 226L1200 245Z"
        />
        <use href={"#" + id + "-palm"} transform="translate(355 186) scale(-.66 .66)" />
        <use href={"#" + id + "-palm"} transform="translate(899 197) scale(.77)" />
        <use href={"#" + id + "-palm"} transform="translate(953 196) rotate(12) scale(.48)" />
      </g>
      <g fill="#104a42">
        <path
          d="M0 141Q52 103 98 155Q144 143 183 186T310 213Q392 238 565 234L401 280H0Z
          M1200 138Q1115 124 1051 184Q997 159 959 198Q919 191 896 214Q795 237 676 238L832 280H1200Z"
        />
        <use href={"#" + id + "-palm"} transform="translate(172 223) rotate(11) scale(1.17)" />
        <use
          href={"#" + id + "-palm"}
          transform="translate(1086 220) rotate(-15) scale(-1.14 1.14)"
        />
        <use href={"#" + id + "-palm"} transform="translate(1152 210) rotate(7) scale(.68)" />
      </g>
      <path
        fill="#063c37"
        d="M0 192Q96 211 173 244T469 280H0ZM1200 198Q1067 211 969 250L704 280H1200Z"
      />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(1200 0) scale(-1 1)" : undefined}>
          {[32, 108, 173, 233, 307, 347, 420].map((x, i) => (
            <use
              key={x}
              href={"#" + id + "-frond"}
              fill={["#1e7160", "#438869", "#83ae67"][i % 3]}
              transform={`translate(${x} 292) rotate(${[19, -24, 41, 3, 52, -33, 63][i]}) scale(${1.06 - i * 0.078})`}
            />
          ))}
        </g>
      ))}
      <path
        fill="#244f47"
        d="M652 76q9 -3 16 3q6 -10 19 -9q-12 3 -18 14q-7 -7 -17 -8
        M627 59q6 -2 12 3q4 -7 13 -6q-9 2 -12 10q-5 -5 -13 -7"
      />
    </>
  );
}

export function Fireflies() {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={id + "-dusk"} x2="0" y2="1">
          <stop stopColor="#9e9bca" stopOpacity="0" />
          <stop offset=".35" stopColor="#716aa8" stopOpacity=".84" />
          <stop offset=".74" stopColor="#25466c" />
          <stop offset="1" stopColor="#092f40" />
        </linearGradient>
        <radialGradient id={id + "-glow"}>
          <stop stopColor="#ffffa2" />
          <stop offset=".18" stopColor="#fef577" stopOpacity=".85" />
          <stop offset=".48" stopColor="#dfff54" stopOpacity=".3" />
          <stop offset="1" stopColor="#adfd68" stopOpacity="0" />
        </radialGradient>
        <g id={id + "-light"}>
          <circle r="20" fill={`url(#${id}-glow)`} />
          <circle r="2.6" fill="#ffffc5" />
        </g>
        <path
          id={id + "-grass"}
          d="M0 0Q-8 -49 -28 -64Q-12 -59 -4 -38Q-4 -67 1 -86Q0 -47 7 -22Q13 -54 38 -61Q13 -42 10 0Z"
        />
      </defs>
      <path fill={`url(#${id}-dusk)`} d="M0 0H1200V280H0Z" />
      <path fill="#fff3cd" d="M811 45A29 29 0 1 0 850 80A35 35 0 1 1 811 45" />
      {Array.from({ length: 48 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 391) % 1200}
          cy={44 + ((i * i * 19) % 97)}
          r={i % 5 === 0 ? 1.5 : 0.85}
          fill="#fff4dd"
        />
      ))}
      <path fill="#364976" d="M0 116Q121 67 305 146T586 146T901 137T1200 87V280H0Z" />
      <path
        fill="#193d58"
        d="M0 118Q142 122 238 178Q314 149 403 170T584 170Q716 126 831 174T1200 115V280H0Z"
      />
      <path fill="#0d3640" d="M0 156Q145 132 301 193T605 206T911 185T1200 156V280H0Z" />
      {["#115054", "#082935"].map((color, layer) => (
        <g key={color} fill={color}>
          {Array.from({ length: 57 }, (_, i) => (
            <use
              key={i}
              href={"#" + id + "-grass"}
              transform={`translate(${i * 22} 284) rotate(${((i * 43) % 46) - 23}) scale(${0.5 + ((i * 37 + layer * 29) % 56) / 100 + Math.abs(i - 28) * 0.025 - layer * 0.32})`}
            />
          ))}
        </g>
      ))}
      {Array.from({ length: 55 }, (_, i) => (
        <use
          key={i}
          href={"#" + id + "-light"}
          transform={`translate(${(i * 317 + 43) % 1200} ${110 + ((i * 73 + i * i * 5) % 157)}) scale(${0.31 + ((i * 17) % 54) / 100})`}
        />
      ))}
      {[
        [69, 174],
        [194, 109],
        [343, 210],
        [490, 154],
        [667, 225],
        [758, 143],
        [925, 189],
        [1051, 119],
        [1159, 232],
      ].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${i % 2 ? 28 : -30})`}>
          <use href={"#" + id + "-light"} transform="scale(1.4)" />
          <path
            fill="#fbffcd"
            opacity=".78"
            d="M-1 -3Q-16 -9 -11 -13Q-5 -16 -1 -3M1 -3Q16 -9 11 -13Q5 -16 1 -3"
          />
        </g>
      ))}
    </>
  );
}

function Balloon({ color, transform }: { color: string; transform: string }) {
  return (
    <g transform={transform}>
      <path fill="none" stroke="#704d43" strokeWidth="1.6" d="M-9 42L-6 58H6L9 42" />
      <path fill="#96543e" d="M-8 54H8L6 64H-6Z" />
      <path fill={color} d="M-10 44C-23 25 -43 15 -43 -11A43 40 0 1 1 43 -11C43 15 23 25 10 44Z" />
      <path
        fill="#fff3d3"
        d="M-4 44C-12 18 -23 -34 -5 -51C-45 -40 -29 12 -9 44Z
        M4 44C12 18 23 -34 5 -51C45 -40 29 12 9 44Z"
      />
      <path
        fill="#7f4336"
        opacity=".16"
        d="M-10 44Q-16 33 -23 29Q31 22 35 -34Q59 -4 24 27L10 44Z"
      />
      <path stroke="#a05038" strokeWidth="4" d="M-10 44H10" />
    </g>
  );
}

export function Sky() {
  const id = useId();
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#85c6f8" stopOpacity="0" />
          <stop offset=".45" stopColor="#80c9f5" />
          <stop offset="1" stopColor="#ffe2ba" />
        </linearGradient>
        <path
          id={id + "-cloud"}
          d="M0 0Q-8 -25 27 -32Q27 -54 53 -50C60 -123 170 -126 177 -48Q215 -60 223 -28Q251 -31 259 0Z"
        />
      </defs>
      <path fill={`url(#${id})`} d="M0 0H1200V280H0Z" />
      <circle cx="467" cy="133" r="48" fill="#ffdf92" />
      <g fill="#ffefd9">
        <use href={"#" + id + "-cloud"} transform="translate(330 188) scale(.66 .48)" />
        <use href={"#" + id + "-cloud"} transform="translate(950 158) scale(.64 .31)" />
      </g>
      <path
        fill="#fff7ed"
        d="M0 81Q46 74 72 117Q133 88 150 137Q193 116 222 168Q312 123 355 202Q442 174 480 225
        Q510 201 568 213Q619 165 699 214Q787 200 811 235Q859 189 913 204Q935 151 1033 162Q1056 89 1134 124Q1149 66 1200 81V280H0Z"
      />
      <Balloon transform="translate(282 95) scale(.53)" color="#e79a38" />
      <Balloon transform="translate(673 156) scale(.44)" color="#298e9c" />
      <Balloon transform="translate(856 96)" color="#df6354" />
      <path
        fill="#d3e7f5"
        d="M0 111Q61 107 88 169Q145 134 188 185Q258 152 294 221Q358 186 403 230Q461 218 488 248Q550 200 620 244Q680 216 754 244Q805 214 859 242Q921 189 972 206Q1016 141 1085 176Q1140 125 1200 145V280H0Z"
      />
      <path
        fill="#90b9e0"
        d="M0 194Q55 151 119 211Q206 192 254 261Q373 215 424 280H0Z
        M756 280Q821 245 904 262Q947 212 1022 236Q1113 150 1200 211V280Z"
      />
      <path
        fill="#fffaf4"
        d="M0 227Q57 192 118 245Q224 232 243 280H0ZM985 280Q1029 250 1107 263Q1142 214 1200 225V280Z"
      />
      <path
        fill="#315b7e"
        d="M535 105q10 -4 19 2q4 -10 18 -10q-13 5 -17 16q-9 -8 -20 -8
        M583 80q7 -3 15 3q4 -9 15 -7q-10 2 -14 12q-8 -7 -16 -8M601 114q6 -1 11 3q5 -6 12 -5q-9 1 -12 9q-6 -6 -11 -7"
      />
    </>
  );
}
