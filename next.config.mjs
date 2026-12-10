// `npm run build:pages` sets PAGES_BASE_PATH to make a static site for GitHub Pages,
// which is served under /wander-ui. Dev and normal builds stay at the root.
const basePath = process.env.PAGES_BASE_PATH || "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(basePath && { output: "export", basePath, trailingSlash: true }),
};
export default nextConfig;
