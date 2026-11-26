---
name: 20261126 ESLint config compartilhado
overview: Extrair a configuração duplicada do ESLint 9 para um pacote em `packages/`, mantendo o preset oficial do Next.js 16 (React, hooks, acessibilidade e Core Web Vitals) e fazendo cada app apenas reexportá-la.
todos:
  - id: package
    content: Criar packages/eslint-config com o preset core-web-vitals + typescript do Next 16.4.6
    status: pending
  - id: apps
    content: Fazer os três apps reexportarem @repo/eslint-config e remover eslint-config-next direto
    status: pending
  - id: shared-ci
    content: Ligar o lint em @repo/shared e no job de lint do app.yml
    status: pending
  - id: verify
    content: npm install, npm run lint, e conferir os ignores de .next
    status: pending
isProject: false
---

# ESLint compartilhado

O ESLint já está instalado. Cada app declara `eslint` `^9` e `eslint-config-next` `16.4.6`, e os três arquivos [`apps/dashboards/eslint.config.mjs`](../../apps/dashboards/eslint.config.mjs), [`apps/whiteboards/eslint.config.mjs`](../../apps/whiteboards/eslint.config.mjs) e [`apps/projects/eslint.config.mjs`](../../apps/projects/eslint.config.mjs) são idênticos. O script da raiz já agrega os workspaces:

```7:7:package.json
"lint": "npm run lint --workspaces --if-present",
```

A config de cada app já segue o preset do Next 16: `eslint-config-next/core-web-vitals` mais `eslint-config-next/typescript`. Esse preset liga as regras recomendadas de React 19, React Hooks, o subconjunto de `jsx-a11y` que o Next adota, `@next/next` (incluindo Core Web Vitals) e `typescript-eslint` recommended. Não vamos montar plugins na mão.

```mermaid
flowchart LR
  apps[Apps e shared]
  pkg["@repo/eslint-config"]
  nextCfg["eslint-config-next 16.4.6"]
  apps --> pkg --> nextCfg
```

## Pacote novo

Criar [`packages/eslint-config`](../../packages/eslint-config) como `@repo/eslint-config`, separado de [`packages/shared`](../../packages/shared). O pacote shared é código de runtime transpilado pelo Next (`transpilePackages`). A config de lint é ferramenta e não entra nesse grafo.

- `"type": "module"`, privado, export `"."` apontando para `index.js`.
- Dependências: `eslint` `^9` e `eslint-config-next` fixo em `16.4.6` (a mesma versão do `next` dos apps). `typescript` fica como peer, porque os apps e o shared já o têm.
- `index.js` reproduz o que os apps têm hoje: `defineConfig` de `eslint/config`, spread de `eslint-config-next/core-web-vitals` e `eslint-config-next/typescript`, e `globalIgnores` para `.next/**`, `out/**`, `build/**` e `next-env.d.ts`.
- O workspace `packages/*` da raiz já inclui o pacote. Não muda o `package.json` da raiz.

## Apps

Em cada app, o `eslint.config.mjs` passa a reexportar o pacote:

```js
import config from "@repo/eslint-config";

export default config;
```

- `devDependencies`: trocar `eslint-config-next` por `@repo/eslint-config`. Manter `eslint` no app para o binário do script `"lint": "eslint"`.
- O ESLint continua a ser invocado de dentro do app, como o CI faz em [`.github/workflows/app.yml`](../../.github/workflows/app.yml) (`npm run lint -w "$APP"`). O cwd do app é o que o plugin do Next usa para achar `app/`.
- Não usar `next lint`. No Next 16 esse comando saiu; o CLI do ESLint é o caminho suportado.

Ignores no flat config são resolvidos a partir do config de entrada. Como o arquivo de entrada continua no app e só importa o array compartilhado, `.next/**` deve continuar relativo ao app. Na verificação, se algum `.next` ou `next-env.d.ts` entrar no lint, o `globalIgnores` volta para o `eslint.config.mjs` de cada app e o pacote fica só com as regras.

## Pacote shared

[`packages/shared`](../../packages/shared) tem React (`navbar.tsx`) e hoje não tem script de lint, então `npm run lint` na raiz o ignora. Adicionar o mesmo `eslint.config.mjs` fino e `"lint": "eslint"`, com `eslint` e `@repo/eslint-config` em `devDependencies`.

No job `lint` de [`.github/workflows/app.yml`](../../.github/workflows/app.yml), depois do lint do app, rodar `npm run lint -w @repo/shared`. Mudança em `packages/**` já dispara os três pipelines, então o shared passa a falhar o CI. O lint extra é curto.

## Verificação

Na branch de feature (não em `main`):

- `npm install` na raiz para atualizar o lockfile.
- `npm run lint` na raiz. Corrigir achados no código existente. Não afrouxar o preset para fazer o lint passar.
- Confirmar que o lint de cada app ignora `.next/**` e `next-env.d.ts`.
