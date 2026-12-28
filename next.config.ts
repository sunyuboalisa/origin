import type { NextConfig } from 'next'

const config: NextConfig =
  process.env.ORIGIN_DESKTOP === '1'
    ? { output: 'export', distDir: 'desktop-web', images: { unoptimized: true } }
    : {}
export default config
