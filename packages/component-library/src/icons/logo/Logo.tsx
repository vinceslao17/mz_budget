import * as React from 'react';
import type { SVGProps } from 'react';
// MZ Budget mark (replaces the upstream Actual logo; source: mz-branding/gen.mjs).
// Letters follow currentColor; the Z diagonal keeps the MZ amber accent.
export const SvgLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg
    {...props}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="6 6 52 52"
    style={{
      color: 'inherit',
      ...props.style,
    }}
  >
    <g transform="matrix(1.1 0 0 1.1 -3.2 -3.2)">
      <path
        fill="currentColor"
        d="M9 46V18h6l6 10 6-10h6v28h-5V29l-7 11-7-11v17z"
      />
      <path fill="currentColor" d="M36 18h19v5H36zM36 41h19v5H36z" />
      <path fill="#F2B84B" d="M49 23h6L42 41h-6z" />
    </g>
  </svg>
);
