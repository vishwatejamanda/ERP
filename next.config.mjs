/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    '/api/portal': ['./public/assets/*.png'],
  },
};

export default nextConfig;
