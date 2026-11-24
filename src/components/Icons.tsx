import type { SVGProps } from "react";

/** 한 가지 선 굵기(1.5)로 그린 아이콘. 글자 기호나 이모지를 아이콘으로 쓰지 않는다 */
function Svg({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const PlayIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
  </Svg>
);

export const PauseIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M8.5 5.5v13M15.5 5.5v13" strokeWidth={2.5} />
  </Svg>
);

/** 소리 켜짐: 스피커와 물결 두 줄 */
export const SoundOnIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9c1 .8 1.5 1.8 1.5 3s-.5 2.2-1.5 3M18 6.5c1.8 1.4 2.8 3.4 2.8 5.5s-1 4.1-2.8 5.5" />
  </Svg>
);

export const SoundOffIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M16 9.5l5 5M21 9.5l-5 5" />
  </Svg>
);

export const CloseIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const BackIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M14.5 6l-6 6 6 6" />
  </Svg>
);

export const NextIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M9.5 6l6 6-6 6" />
  </Svg>
);

/** 들물(도착하는 중): 물결 위로 차오르는 화살표 */
export const FloodIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M3 18c2 0 2-1.2 4.5-1.2S9.5 18 12 18s2-1.2 4.5-1.2S18.5 18 21 18" />
    <path d="M12 14V5M8.5 8.5L12 5l3.5 3.5" />
  </Svg>
);

/** 참(머무는 중): 가득 찬 물 두 줄 */
export const SlackIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M3 9c2 0 2-1.2 4.5-1.2S9.5 9 12 9s2-1.2 4.5-1.2S18.5 9 21 9" />
    <path d="M3 14.5c2 0 2-1.2 4.5-1.2s2 1.2 4.5 1.2 2-1.2 4.5-1.2 2 1.2 4.5 1.2" />
  </Svg>
);

/** 날물(떠나는 중): 물결 아래로 빠지는 화살표 */
export const EbbIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M3 6c2 0 2 1.2 4.5 1.2S9.5 6 12 6s2 1.2 4.5 1.2S18.5 6 21 6" />
    <path d="M12 10v9M8.5 15.5L12 19l3.5-3.5" />
  </Svg>
);

/** 갯벌 말뚝: 탐조지 */
export const StakeIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="6" r="2.2" fill="currentColor" stroke="none" />
    <path d="M12 8.5V19M6 19.5c2 0 2-1 3-1s1 1 3 1 2-1 3-1 1 1 3 1" />
  </Svg>
);

export const ExternalIcon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 5H5v14h14v-5M13.5 4.5H19.5V10.5M19 5l-8 8" />
  </Svg>
);
