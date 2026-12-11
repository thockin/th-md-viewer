
md.xhr = () => {

  var get = (url, done) => {
    var cleanUrl = String(url).split('#')[0]
    fetch(cleanUrl, {cache: 'no-store'})
      .then((res) => res.text())
      .then((text) => done(null, text))
      .catch((err) => done(err ? (err.message || String(err)) : 'Fetch failed'))
  }

  return {get}
}
