import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: './openapi.json',
  output: './src/generated/openapi',
  plugins: [
    '@hey-api/typescript',
    '@hey-api/client-fetch',
    '@hey-api/sdk',
    {
      name: '@tanstack/react-query',
      queryOptions: true,
      queryKeys: true,
      mutationOptions: true,
      mutationKeys: false,
      infiniteQueryOptions: false,
      infiniteQueryKeys: false,
      getQueryData: false,
      setQueryData: false,
    },
  ],
})
