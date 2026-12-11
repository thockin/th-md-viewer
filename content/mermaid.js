
var mmd = (() => {
  var sources = new WeakMap()
  var cleanups = new WeakMap()
  var instances = new WeakMap()
  var currentRun = 0
  var idCounter = 0

  // Capture Ctrl/Cmd + wheel (zoom) and Shift + wheel (horizontal pan) at
  // window root (non-passive) when the pointer is over a Mermaid diagram.
  window.addEventListener('wheel', (e) => {
    var isZoom = e.ctrlKey || e.metaKey
    var isHorizontalPan = !isZoom && e.shiftKey
    if (!isZoom && !isHorizontalPan) return
    var target = e.target && e.target.nodeType === 1
      ? e.target
      : (e.target && e.target.parentElement)
    var container =
      document.querySelector('pre.mermaid-expanded') ||
      (target && target.closest ? target.closest('pre.mermaid-container') : null)
    if (!container) return
    var panzoom = instances.get(container)
    if (!panzoom) return
    e.preventDefault()
    e.stopPropagation()
    if (isZoom) {
      var isPinch = e.ctrlKey && e.deltaMode === 0 && Math.abs(e.deltaY) < 50
      panzoom.zoomWithWheel(e, {step: isPinch ? 0.2 : 0.55})
    }
    else {
      // Chrome swaps deltaY -> deltaX when Shift is held; wheel-up is negative.
      // Negative dx shifts SVG left, scrolling the viewport right.
      var delta = e.deltaY !== 0 ? e.deltaY : e.deltaX
      if (!delta) return
      var px = e.deltaMode === 1 ? delta * 40 : (e.deltaMode === 2 ? delta * 400 : delta)
      panzoom.pan(px / panzoom.getScale(), 0, {relative: true, animate: false})
    }
  }, {passive: false, capture: true})

  function createControls (container, svg, panzoom) {
    var bar = document.createElement('div')
    bar.className = 'mermaid-controls panzoom-exclude'

    var btnOut = document.createElement('button')
    btnOut.type = 'button'
    btnOut.className = 'mermaid-btn panzoom-exclude'
    btnOut.title = 'Zoom out'
    btnOut.setAttribute('aria-label', 'Zoom out')
    btnOut.textContent = '−'

    var btnReset = document.createElement('button')
    btnReset.type = 'button'
    btnReset.className = 'mermaid-btn mermaid-zoom-level panzoom-exclude'
    btnReset.title = 'Reset zoom and pan'
    btnReset.setAttribute('aria-label', 'Reset zoom and pan')
    btnReset.textContent = '100%'

    var btnIn = document.createElement('button')
    btnIn.type = 'button'
    btnIn.className = 'mermaid-btn panzoom-exclude'
    btnIn.title = 'Zoom in'
    btnIn.setAttribute('aria-label', 'Zoom in')
    btnIn.textContent = '+'

    var btnExpand = document.createElement('button')
    btnExpand.type = 'button'
    btnExpand.className = 'mermaid-btn panzoom-exclude'
    btnExpand.title = 'Expand diagram'
    btnExpand.setAttribute('aria-label', 'Expand diagram')
    btnExpand.textContent = '⤢'

    var updateLabel = () => {
      var pct = Math.round(panzoom.getScale() * 100)
      btnReset.textContent = pct + '%'
    }

    var onZoomOut = (e) => {
      e.preventDefault()
      e.stopPropagation()
      panzoom.zoomOut()
    }
    var onReset = (e) => {
      e.preventDefault()
      e.stopPropagation()
      panzoom.reset()
    }
    var onZoomIn = (e) => {
      e.preventDefault()
      e.stopPropagation()
      panzoom.zoomIn()
    }

    var setExpanded = (expanded) => {
      container.classList.toggle('mermaid-expanded', expanded)
      btnExpand.textContent = expanded ? '✕' : '⤢'
      btnExpand.title = expanded ? 'Close expanded view (Esc)' : 'Expand diagram'
      btnExpand.setAttribute('aria-label', btnExpand.title)
      panzoom.reset({animate: false})
    }

    var onExpand = (e) => {
      e.preventDefault()
      e.stopPropagation()
      setExpanded(!container.classList.contains('mermaid-expanded'))
    }

    var onKeyDown = (e) => {
      if (e.key === 'Escape' && container.classList.contains('mermaid-expanded')) {
        setExpanded(false)
      }
    }

    btnOut.addEventListener('click', onZoomOut)
    btnReset.addEventListener('click', onReset)
    btnIn.addEventListener('click', onZoomIn)
    btnExpand.addEventListener('click', onExpand)
    svg.addEventListener('panzoomchange', updateLabel)
    document.addEventListener('keydown', onKeyDown)

    bar.appendChild(btnOut)
    bar.appendChild(btnReset)
    bar.appendChild(btnIn)
    bar.appendChild(btnExpand)
    container.appendChild(bar)

    return () => {
      btnOut.removeEventListener('click', onZoomOut)
      btnReset.removeEventListener('click', onReset)
      btnIn.removeEventListener('click', onZoomIn)
      btnExpand.removeEventListener('click', onExpand)
      svg.removeEventListener('panzoomchange', updateLabel)
      document.removeEventListener('keydown', onKeyDown)
      container.classList.remove('mermaid-expanded')
      if (bar.parentNode) {
        bar.parentNode.removeChild(bar)
      }
    }
  }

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
            var panzoom = Panzoom(svg, {
              canvas: true,
              minScale: 0.25,
              maxScale: 10,
              step: 0.25,
            })
            var container = el.parentElement
            var destroyControls = null
            if (container) {
              container.classList.add('mermaid-container')
              instances.set(container, panzoom)
              destroyControls = createControls(container, svg, panzoom)
            }
            cleanups.set(el, () => {
              if (destroyControls) {
                destroyControls()
              }
              if (container) {
                instances.delete(container)
                container.classList.remove('mermaid-container')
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
