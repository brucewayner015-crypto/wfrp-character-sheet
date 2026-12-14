export const installedSite = !!document.querySelector('link[rel="manifest"]')
export const offline =
  installedSite && "serviceWorker" in navigator
    ? navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => true)
        .catch(() => false)
    : Promise.resolve(false)
