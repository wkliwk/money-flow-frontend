import { defineConfig, loadEnv } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import svgr from 'vite-plugin-svgr';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Map VITE_* env vars to process.env.VITE_* for compatibility with Jest
  const processEnvDefines: Record<string, string> = {
    'process.env.NODE_ENV': JSON.stringify(mode),
  };
  for (const key of Object.keys(env)) {
    if (key.startsWith('VITE_')) {
      processEnvDefines[`process.env.${key}`] = JSON.stringify(env[key]);
    }
  }

  // PoC #39: React Compiler, opt-in via REACT_COMPILER=1 (off by default).
  // React 18 needs target '18' + react-compiler-runtime. Drop this block, the
  // import above and the three deps to remove the PoC.
  const reactCompiler =
    process.env.REACT_COMPILER === '1'
      ? [babel({ presets: [reactCompilerPreset({ target: '18' })] })]
      : [];

  return {
    plugins: [react(), ...reactCompiler, svgr()],
    resolve: {
      alias: {
        src: path.resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 3000,
      open: true,
    },
    build: {
      outDir: 'build',
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/@mui')) return 'vendor-mui';
            if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) return 'vendor-charts';
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react-router')) return 'vendor-react';
          },
        },
      },
    },
    define: processEnvDefines,
  };
});
