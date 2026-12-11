
md.detect = ({storage: {state, ready}, inject}) => {

  var onwakeup = true

  var ff = (id, info, done) => {
    if (chrome.runtime.getBrowserInfo === undefined) {
      // chrome
      done('load')
    }
    else {
      var manifest = chrome.runtime.getManifest()
      if (manifest.browser_specific_settings && manifest.browser_specific_settings.gecko) {
        if (!info.url) {
          done('noop')
        }
        else {
          chrome.tabs.sendMessage(id, {message: 'ping'})
            .then(() => done('noop'))
            .catch(() => done('load'))
        }
      }
      else {
        done('load')
      }
    }
  }

  var tab = (id, info, tab) => {

    if (info.status === 'loading') {
      ready.then(() => {
        ff(id, info, (action) => {
          if (action === 'noop') {
            return
          }
          // try
          chrome.scripting.executeScript({
            target: {tabId: id},
            func: () =>
              JSON.stringify({
                url: window.location.href,
                header: document.contentType,
                loaded: !!window.state,
              })
          }, (res) => {
            if (chrome.runtime.lastError || !res || !res[0]) {
              // origin not allowed
              return
            }

            try {
              var win = JSON.parse(res[0].result)
              if (!win) {
                return
              }
            }
            catch (err) {
              // JSON parse error
              return
            }

            if (win.loaded) {
              // anchor
              return
            }

            if (detect(win.header, win.url)) {
              if (onwakeup && chrome.webRequest) {
                onwakeup = false
                chrome.tabs.reload(id)
              }
              else {
                inject(id)
              }
            }
          })
        })
      })
    }
  }

  var matchPath = (pattern, pathname) => {
    try {
      return new RegExp(pattern).test(pathname)
    }
    catch (err) {
      return false
    }
  }

  var detect = (content, url) => {
    var location
    try {
      location = new URL(url)
    }
    catch (err) {
      return undefined
    }

    var origin =
      state.origins[location.origin] ||

      state.origins[location.protocol + '//' + location.hostname] ||
      state.origins[location.protocol + '//' + location.host] ||
      state.origins[location.protocol + '//*.' + location.hostname.replace(/^[^.]+\.(.*)/, '$1')] ||
      state.origins[location.protocol + '//*.' + location.host.replace(/^[^.]+\.(.*)/, '$1')] ||

      state.origins['*://' + location.hostname] ||
      state.origins['*://' + location.host] ||
      state.origins['*://*.' + location.hostname.replace(/^[^.]+\.(.*)/, '$1')] ||
      state.origins['*://*.' + location.host.replace(/^[^.]+\.(.*)/, '$1')] ||

      state.origins['*://*']

    var isMarkdownHeader = /\btext\/(?:(?:(?:x-)?markdown)|plain)\b/i.test(content)
    var isMarkdownPath = origin && origin.match ? matchPath(origin.match, location.pathname) : false

    return (
      (origin && origin.header && origin.path && isMarkdownHeader && isMarkdownPath) ||
      (origin && origin.header && !origin.path && isMarkdownHeader) ||
      (origin && origin.path && !origin.header && isMarkdownPath)
        ? origin
        : undefined
    )
  }

  return {tab, detect}
}
