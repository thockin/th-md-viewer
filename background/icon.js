
md.icon = ({storage: {state, ready}}) => () => {

  ready.then(() => {
    setTimeout(() =>
      chrome.action.setIcon({
        path: [16, 19, 38, 48, 128].reduce((all, size) => (
          all[size] = `/icons/${state.settings.icon}/${size}x${size}.png`,
          all
        ), {})
      })
    , 100)
  })
}
