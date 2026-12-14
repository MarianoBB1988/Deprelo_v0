/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    'jspdf',
    'jspdf-autotable', 
    'xlsx',
    'mysql2'
  ],
  turbopack: {
    resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.mjs', '.json'],
  },
  webpack: (config, { isServer }) => {
    // Solo aplicar configuración webpack si no es Turbopack
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        os: false,
        crypto: false,
        stream: false,
        buffer: false,
        'node-gyp-build': false,
        'mysql2': false,
        'net': false,
        'tls': false,
        'timers': false,
        'events': false,
      }
    }
    
    return config
  },
}

export default nextConfig