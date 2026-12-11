
var MathJax = {
  loader: {
    load: ['ui/safe'],
    pathFilters: [
      ({name}) => (
        name === 'ui/safe' ||
        name.startsWith('[tex]/') ||
        name.startsWith('[mjx-dynamic]/')
      ) ? false : true
    ],
    require: (path) => {
      var msg = null
      if (path === 'ui/safe') {
        msg = {message: 'mathjax', kind: 'safe'}
      }
      else if (path.startsWith('[tex]/')) {
        msg = {message: 'mathjax', kind: 'extension', name: path.slice(6).replace(/\.js$/, '')}
      }
      else if (path.startsWith('[mjx-dynamic]/')) {
        msg = {message: 'mathjax', kind: 'dynamic', name: path.slice(14).replace(/\.js$/, '')}
      }
      if (!msg) {
        return Promise.reject(new Error('Blocked MathJax load: ' + path))
      }
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(msg, (res) => {
          if (chrome.runtime.lastError || (res && res.error)) {
            reject(new Error((chrome.runtime.lastError && chrome.runtime.lastError.message) || res.error))
          }
          else {
            resolve()
          }
        })
      })
    }
  },
  tex: {
    inlineMath: [
      ['$', '$'],
      ['\\(', '\\)'],
    ],
    displayMath: [
      ['$$', '$$'],
      ['\\[', '\\]'],
    ],
    processEscapes: true
  },
  options: {
    ignoreHtmlClass: 'tex2jax-ignore',
    enableMenu: false,
    enableEnrichment: false,
    enableExplorer: false,
    enableSpeech: false,
    enableBraille: false,
    menuOptions: {
      settings: {
        enrich: false,
        speech: false,
        braille: false,
      }
    },
    safeOptions: {
      allow: {
        URLs: 'safe',
        classes: 'safe',
        cssIDs: 'safe',
        styles: 'safe',
      }
    }
  },
  chtml: {
    fontURL: chrome.runtime.getURL('/vendor/mathjax/fonts'),
    dynamicPrefix: '[mjx-dynamic]'
  },
  startup: {
    typeset: false
  }
}

var mj = {
  loaded: false,
  render: () => {
    mj.loaded = false
    var ready = (MathJax.startup && MathJax.startup.promise) || Promise.resolve()
    ready
      .then(() => MathJax.typesetPromise())
      .catch((err) => console.error('MathJax render error:', err))
      .finally(() => {
        setTimeout(() => { mj.loaded = true }, 20)
      })
  }
}
