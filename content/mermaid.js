
var mmd = (() => {
  var sources = new WeakMap()
  var cleanups = new WeakMap()
  var currentRun = 0
  var idCounter = 0

  var api = {
    loaded: false,
    render: async () => {
      var runId = ++currentRun
      api.loaded = false

      var diagrams = Array.from(document.querySelectorAll('code.mermaid'))
      if (!diagrams.length) {
        api.loaded = true
        return
      }

      var theme =
        state._themes[state.theme] === 'dark' ||
        (state._themes[state.theme] === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
        ? 'dark' : 'default'

      mermaid.initialize({
        startOnLoad: false,
        theme,
        securityLevel: 'strict',
      })

      for (var i = 0; i < diagrams.length; i++) {
        if (runId !== currentRun) {
          return
        }
        var el = diagrams[i]
        var cleanup = cleanups.get(el)
        if (cleanup) {
          cleanup()
          cleanups.delete(el)
        }

        if (!sources.has(el)) {
          sources.set(el, el.textContent)
        }
        var definition = sources.get(el)
        var id = 'mermaid-' + (++idCounter)

        try {
          var result = await mermaid.render(id, definition)
          if (runId !== currentRun) {
            return
          }
          el.innerHTML = result.svg
          el.setAttribute('data-processed', 'true')
          if (typeof result.bindFunctions === 'function') {
            result.bindFunctions(el)
          }

          var svg = el.querySelector('svg')
          if (svg && typeof Panzoom === 'function') {
            var panzoom = Panzoom(svg, {canvas: true})
            var container = el.parentElement
            var onWheel = (e) => {
              if (!e.shiftKey) return
              panzoom.zoomWithWheel(e)
            }
            if (container) {
              container.addEventListener('wheel', onWheel)
            }
            cleanups.set(el, () => {
              if (container) {
                container.removeEventListener('wheel', onWheel)
              }
              if (panzoom && typeof panzoom.destroy === 'function') {
                panzoom.destroy()
              }
            })
          }
        }
        catch (err) {
          // Clean up any temporary error SVG Mermaid may have attached to body
          var stray = document.getElementById('d' + id)
          if (stray) {
            stray.remove()
          }
          console.error('Mermaid render error:', err)
          el.textContent = ''
          var msg = document.createElement('div')
          msg.className = 'mermaid-error'
          msg.textContent = 'Mermaid syntax error: ' + (err && err.message ? err.message : String(err))
          var raw = document.createElement('div')
          raw.textContent = definition
          el.appendChild(msg)
          el.appendChild(raw)
        }
      }

      if (runId === currentRun) {
        api.loaded = true
      }
    }
  }

  return api
})()
