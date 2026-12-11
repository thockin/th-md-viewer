
md.messages = ({storage: {defaults, state, set, ready}, compilers, mathjax, xhr, webrequest, icon}) => {

  var extOrigin = chrome.runtime.getURL('/')
  var validIcons = ['default', 'light', 'dark']
  var validThemes = [
    'github', 'github-dark', 'almond', 'awsm', 'axist', 'bamboo',
    'bullframe', 'holiday', 'kacit', 'latex', 'marx', 'mini', 'modest',
    'new', 'no-class', 'pico', 'retro', 'sakura', 'sakura-vader',
    'semantic', 'simple', 'style-sans', 'style-serif', 'stylize',
    'superstylin', 'tacit', 'vanilla', 'water', 'water-dark', 'writ',
    'custom',
  ]
  var safeNameRe = /^[a-z0-9-]+$/i

  var isExtensionPage = (sender) =>
    !!(
      sender &&
      sender.id === chrome.runtime.id &&
      typeof sender.url === 'string' &&
      sender.url.startsWith(extOrigin)
    )

  var isContentTab = (sender) =>
    !!(
      sender &&
      sender.id === chrome.runtime.id &&
      sender.tab &&
      typeof sender.tab.id === 'number'
    )

  return (req, sender, sendResponse) => {
    if (!req || typeof req.message !== 'string') {
      return false
    }

    ready.then(() => {
      // content script messages
      if (req.message === 'markdown') {
        if (!isContentTab(sender) || typeof req.markdown !== 'string') {
          sendResponse({error: 'Forbidden'})
          return
        }
        var markdown = req.markdown

        if (state.content.mathjax) {
          var jax = mathjax()
          markdown = jax.tokenize(markdown)
        }

        var html = compilers[state.compiler].compile(markdown)

        if (state.content.mathjax) {
          html = jax.detokenize(html)
        }

        sendResponse({message: 'html', html})
      }
      else if (req.message === 'autoreload') {
        if (!isContentTab(sender)) {
          sendResponse({err: 'Forbidden'})
          return
        }
        var tabUrl = sender.tab.url
        if (typeof tabUrl !== 'string' || !tabUrl.startsWith('file://')) {
          sendResponse({err: 'Forbidden'})
          return
        }
        xhr.get(tabUrl, (err, body) => {
          sendResponse({err, body})
        })
      }
      else if (req.message === 'prism') {
        if (!isContentTab(sender) || typeof req.language !== 'string' || !safeNameRe.test(req.language)) {
          sendResponse({error: 'Invalid language'})
          return
        }
        chrome.scripting.executeScript({
          target: {tabId: sender.tab.id},
          files: [
            `/vendor/prism/prism-${req.language}.min.js`,
          ],
          injectImmediately: true
        }, () => {
          void chrome.runtime.lastError
          sendResponse()
        })
      }
      else if (req.message === 'mathjax') {
        if (!isContentTab(sender)) {
          sendResponse({error: 'Forbidden'})
          return
        }
        var file = null
        if (req.kind === 'safe') {
          file = '/vendor/mathjax/ui/safe.js'
        }
        else if (req.kind === 'extension' && typeof req.name === 'string' && safeNameRe.test(req.name)) {
          file = `/vendor/mathjax/extensions/${req.name}.js`
        }
        else if (req.kind === 'dynamic' && typeof req.name === 'string' && safeNameRe.test(req.name)) {
          file = `/vendor/mathjax/dynamic/${req.name}.js`
        }
        if (!file) {
          sendResponse({error: 'Invalid MathJax asset'})
          return
        }
        chrome.scripting.executeScript({
          target: {tabId: sender.tab.id},
          files: [file],
          injectImmediately: true
        }, () => {
          var err = chrome.runtime.lastError
          sendResponse(err ? {error: err.message} : {ok: true})
        })
      }

      // privileged extension UI messages (popup & options pages only)
      else if (!isExtensionPage(sender)) {
        sendResponse({error: 'Forbidden'})
      }

      // popup
      else if (req.message === 'popup') {
        sendResponse(Object.assign({}, state, {
          options: state[state.compiler],
          description: compilers[state.compiler].description,
          compilers: Object.keys(compilers),
          themes: state.themes,
          settings: {theme: state.settings.theme}
        }))
      }
      else if (req.message === 'popup.theme') {
        if (!validThemes.includes(req.theme)) {
          sendResponse({error: 'Invalid theme'})
          return
        }
        set({theme: req.theme})
        notifyContent({message: 'theme', theme: req.theme})
        sendResponse()
      }
      else if (req.message === 'popup.raw') {
        set({raw: !!req.raw})
        notifyContent({message: 'raw', raw: !!req.raw})
        sendResponse()
      }
      else if (req.message === 'popup.themes') {
        set({themes: req.themes})
        notifyContent({message: 'themes', themes: req.themes})
        sendResponse()
      }
      else if (req.message === 'popup.defaults') {
        var options = JSON.parse(JSON.stringify(defaults))
        options.origins = state.origins
        set(options)
        notifyContent({message: 'reload'})
        sendResponse()
      }
      else if (req.message === 'popup.compiler.name') {
        if (!Object.prototype.hasOwnProperty.call(compilers, req.compiler)) {
          sendResponse({error: 'Invalid compiler'})
          return
        }
        set({compiler: req.compiler})
        notifyContent({message: 'reload'})
        sendResponse()
      }
      else if (req.message === 'popup.compiler.options') {
        if (!Object.prototype.hasOwnProperty.call(compilers, req.compiler)) {
          sendResponse({error: 'Invalid compiler'})
          return
        }
        set({[req.compiler]: req.options})
        notifyContent({message: 'reload'})
        sendResponse()
      }
      else if (req.message === 'popup.content') {
        set({content: req.content})
        notifyContent({message: 'reload'})
        webrequest()
        sendResponse()
      }
      else if (req.message === 'popup.advanced') {
        // ff: opens up about:addons with openOptionsPage
        if (/Firefox/.test(navigator.userAgent)) {
          chrome.management.getSelf((extension) => {
            chrome.tabs.create({url: extension.optionsUrl})
          })
        }
        else {
          chrome.runtime.openOptionsPage()
        }
        sendResponse()
      }

      // origins view
      else if (req.message === 'options.origins') {
        sendResponse({
          origins: state.origins,
          match: state.match,
        })
      }
      // origins options
      else if (req.message === 'origin.add') {
        state.origins[req.origin] = {
          header: true,
          path: true,
          match: defaults.match,
        }
        set({origins: state.origins})
        sendResponse()
      }
      else if (req.message === 'origin.remove') {
        delete state.origins[req.origin]
        set({origins: state.origins})
        webrequest()
        sendResponse()
      }
      else if (req.message === 'origin.update') {
        state.origins[req.origin] = req.options
        set({origins: state.origins})
        webrequest()
        sendResponse()
      }

      // settings view
      else if (req.message === 'options.settings') {
        sendResponse(state.settings)
      }
      // settings options
      else if (req.message === 'options.icon') {
        if (!req.settings || !validIcons.includes(req.settings.icon)) {
          sendResponse({error: 'Invalid icon'})
          return
        }
        set({settings: req.settings})
        icon()
        sendResponse()
      }
      else if (req.message === 'options.theme') {
        set({settings: req.settings})
        sendResponse()
      }
      else if (req.message === 'custom.get') {
        sendResponse(state.custom)
      }
      else if (req.message === 'custom.set') {
        set({custom: req.custom}).then(sendResponse).catch((err) => {
          if (/QUOTA_BYTES_PER_ITEM quota exceeded/.test(err.message)) {
            sendResponse({error: 'Minified theme exceeded 8KB in size!'})
          }
          else {
            sendResponse({error: err.message})
          }
        })
      }
      else {
        sendResponse({error: 'Unknown message'})
      }
    })

    return true
  }

  function notifyContent (req, res) {
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      if (tabs && tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, req, (response) => {
          void chrome.runtime.lastError
          if (res) res(response)
        })
      }
    })
  }
}
