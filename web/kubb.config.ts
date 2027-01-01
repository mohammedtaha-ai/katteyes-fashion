import { defineConfig } from '@kubb/core'
import { pluginClient } from '@kubb/plugin-client'
import { pluginOas } from '@kubb/plugin-oas'
import { pluginReactQuery } from '@kubb/plugin-react-query'
import { pluginTs } from '@kubb/plugin-ts'

// Types, request functions and TanStack Query hooks from the Laravel OpenAPI
// document. Run scripts/generate-api.sh rather than calling this directly: the
// web container cannot see ../api, so the script passes the spec in.
const client = { importPath: '@/api/http' }

export default defineConfig({
  root: '.',
  input: { path: process.env.OPENAPI_INPUT || '../api/openapi.json' },
  output: {
    path: './src/api/generated',
    clean: true,
    format: false,
    lint: false,
    defaultBanner: 'simple',
  },
  plugins: [
    pluginOas({ generators: [] }),
    pluginTs({ output: { path: './types' } }),
    pluginClient({ output: { path: './clients' }, client: 'axios', importPath: client.importPath }),
    pluginReactQuery({ output: { path: './hooks' }, client, suspense: false, infinite: false }),
  ],
})
