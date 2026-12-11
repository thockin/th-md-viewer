
;(() => {
  var current = ''

  var stop = () => {
    if (state.reload.interval) {
      clearInterval(state.reload.interval)
      state.reload.interval = null
    }
  }

  var response = (md) => {
    if (!current) {
      current = md
    }
    else if (current !== md) {
      state.reload.md = true
      current = md
      render(md)
    }
  }

  var xhr = new XMLHttpRequest()
  xhr.onreadystatechange = () => {
    if (xhr.readyState === 4) {
      response(xhr.responseText)
    }
  }

  var get = () => {
    if (!chrome.runtime || !chrome.runtime.id) {
      stop()
      return
    }
    if (location.protocol === 'file:') {
      try {
        chrome.runtime.sendMessage({
          message: 'autoreload',
        }, (res) => {
          if (chrome.runtime.lastError || !res || res.err) {
            if (res && res.err) {
              console.error(res.err)
            }
            stop()
          }
          else {
            response(res.body)
          }
        })
      }
      catch (err) {
        stop()
      }
    }
    else {
      var url = new URL(location.href)
      url.searchParams.set('preventCache', String(Date.now()))
      xhr.open('GET', url.toString(), true)
      try {
        xhr.send()
      }
      catch (err) {
        console.error(err)
        stop()
      }
    }
  }

  state.reload.interval = setInterval(get, state.reload.ms)
  get()
})()
