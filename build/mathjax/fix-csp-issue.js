
var fs = require('fs')
var path = require('path')

function patchDir (dir) {
  for (var entry of fs.readdirSync(dir, {withFileTypes: true})) {
    var full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      patchDir(full)
    }
    else if (entry.isFile() && entry.name.endsWith('.js')) {
      var src = fs.readFileSync(full, 'utf8')
      var patched = src.replaceAll('new Function("return this")()', 'globalThis')
      if (patched !== src) {
        fs.writeFileSync(full, patched, 'utf8')
      }
    }
  }
}

patchDir(path.resolve(__dirname, process.argv[2]))
