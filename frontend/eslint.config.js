import path from 'node:path'
import { fileURLToPath } from 'node:url'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const src = path.join(path.dirname(fileURLToPath(import.meta.url)), 'src')

/** Which part of src/ a file belongs to: "app", "shared" or "features/<name>". */
function areaOf(file) {
  const parts = path.relative(src, file).split(path.sep)
  return parts[0] === 'features' ? `features/${parts[1]}` : parts[0]
}

/** Features never import other features or app/. shared/ never imports features or app/. */
const boundaries = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { crossing: '{{from}} must not import from {{to}}. Share code through src/shared instead.' },
  },
  create(context) {
    const from = areaOf(context.filename)
    function check(node) {
      const source = node.source?.value
      if (typeof source !== 'string') return
      let target
      if (source.startsWith('@/')) target = path.join(src, source.slice(2))
      else if (source.startsWith('.')) target = path.resolve(path.dirname(context.filename), source)
      else return
      const to = areaOf(target)
      const crossing =
        (from.startsWith('features/') && to !== from && to !== 'shared') ||
        (from === 'shared' && to !== 'shared')
      if (crossing) context.report({ node, messageId: 'crossing', data: { from, to } })
    }
    return {
      ImportDeclaration: check,
      ImportExpression: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    }
  },
}

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'node_modules'] },
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { local: { rules: { boundaries } } },
    rules: { 'local/boundaries': 'error' },
  },
)
