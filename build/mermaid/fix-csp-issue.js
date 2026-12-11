
var fs = require('fs')
var path = require('path')

// mermaid.min.js
var source = path.resolve(__dirname, process.argv[2])
var target = path.resolve(__dirname, process.argv[3])
var patched = fs.readFileSync(source, 'utf8')
  .replaceAll(
    // https://github.com/mermaid-js/mermaid/issues/5378
    // https://discourse.mozilla.org/t/cannot-inject-a-javascript-file-because-of-a-csp-limitations/128649
    'Function("return this")',
    '(() => globalThis)'
  )

if (patched.includes('Function("return this")')) {
  throw new Error('Failed to patch all Function("return this") occurrences in mermaid.min.js')
}

fs.writeFileSync(target, patched, 'utf8')
