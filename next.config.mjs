/** @type {import('next').NextConfig} */
const repo = 'fast-channel-playout-studio';
const isGhPages = process.env.GITHUB_PAGES === 'true';

const nextConfig = {
  // Static export for GitHub Pages (no Node server)
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  // Project site: https://tnhminh.github.io/fast-channel-playout-studio/
  basePath: isGhPages ? `/${repo}` : '',
  assetPrefix: isGhPages ? `/${repo}/` : undefined,
};

export default nextConfig;
