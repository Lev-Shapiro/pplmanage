import { defineConfig } from 'orval';

export default defineConfig({
  main: {
    input: {
      target: '../swagger/swagger.json',
    },
    output: {
      mode: 'tags-split',
      target: 'src/api/main.ts',
      schemas: 'src/api/model',
      client: 'react-query',
      override: {
        mutator: {
          path: './src/infra/api/custom-instance.ts',
          name: 'customInstance',
        },
      },
    },
  },
});
