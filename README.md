# Money Flow Frontend

React + TypeScript + Vite single-page app.

## Package manager

This project uses **Yarn 1 (classic)**. `yarn.lock` is the only lockfile; do not add `package-lock.json`.
CI (`.github/workflows/ci.yml`), the `Dockerfile` and Vercel (`vercel.json`) all install and build with Yarn
(`yarn install --frozen-lockfile`, `yarn build`).

```sh
yarn install --frozen-lockfile
yarn dev        # dev server
yarn test:ci    # unit tests (non-watch)
yarn build      # production build
```
