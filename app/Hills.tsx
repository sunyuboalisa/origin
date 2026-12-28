export default function Hills() {
  return (
    <svg aria-hidden="true" className="hills" viewBox="0 0 660 180" preserveAspectRatio="xMaxYMax slice">
      <defs>
        <linearGradient id="veil">
          <stop stopColor="var(--sky)" />
          <stop offset=".58" stopColor="var(--sky)" stopOpacity="0" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence baseFrequency=".55" numOctaves="3" />
        </filter>
        <path
          id="pine"
          d="M0 0l-4 17 2-1-5 12 3-1-6 14 5-2-8 16 12-3v9h2v-9l12 3-8-16 5 2-6-14 3 1-5-12 2 1Z"
        />
      </defs>
      <circle cx="460" cy="76" r="45" fill="var(--sun)" />
      <g stroke="var(--ridge)" strokeWidth="1.6" fill="none">
        <path d="M345 46q6 0 9 5 2-6 9-7m12-11q5 0 7 4 2-5 7-6m-3 29q4 0 6 3 2-4 6-5" />
      </g>
      {[18, 32, 50, 72, 100].map((fill, i) => {
        const y = (x: number) =>
          115 +
          i * 19 -
          (x / 660) * (39 + i * 6) +
          Math.sin(x / 48 + i * 2) * 19 +
          Math.sin(x / 17 + i) * 4 +
          Math.sin(x * 1.2) * 1.1
        return (
          <g key={fill} fill={'color-mix(in srgb, var(--ridge) ' + fill + '%, var(--sky))'}>
            <path
              d={
                'M0 190' +
                Array.from({ length: 331 }, (_, j) => 'L' + j * 2 + ' ' + y(j * 2).toFixed(1)).join('') +
                'V190Z'
              }
            />
            {i >= 3 &&
              Array.from({ length: 132 }, (_, j) => {
                const x = j * 5,
                  s = (0.08 + Math.abs(Math.sin(j * 43)) ** 4 * (i === 4 ? 0.95 : 0.32)) * (x / 660) ** 3
                return (
                  <use
                    key={j}
                    href="#pine"
                    transform={
                      'translate(' + x + ' ' + (y(x) - s * 49).toFixed(2) + ') scale(' + s.toFixed(3) + ')'
                    }
                  />
                )
              })}
          </g>
        )
      })}
      <rect width="100%" height="100%" filter="url(#grain)" opacity=".14" />
      <rect width="100%" height="100%" fill="url(#veil)" />
    </svg>
  )
}
