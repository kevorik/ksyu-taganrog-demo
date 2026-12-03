function loadStyles() {
  if (document.querySelector('link[data-map-style]')?.sheet) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./vendor/leaflet.css', import.meta.url).href;
    link.dataset.mapStyle = '';
    link.onload = resolve;
    link.onerror = () => { link.remove(); reject(new Error('Map styles unavailable')); };
    document.head.append(link);
  });
}

export async function createMap(canvas) {
  await Promise.all([loadStyles(), import('./vendor/leaflet.js')]);
  const L = window.L;
  const paper = [[0, 0], [660, 960]];
  const middle = [330, 480];
  const map = L.map(canvas, {
    crs: L.CRS.Simple, zoomControl: false, zoomSnap: 0, zoomDelta: .5,
    minZoom: -3, maxZoom: 2, maxBounds: paper, maxBoundsViscosity: 1,
    zoomAnimation: false, markerZoomAnimation: false, fadeAnimation: false,
    scrollWheelZoom: false, attributionControl: false
  });
  canvas.classList.add('district-map');
  L.imageOverlay(new URL('./media/quarter.svg', import.meta.url).href, paper).addTo(map);
  const pin = L.divIcon({ className: 'district-pin', html: '<span>КСЮ’</span><i></i>', iconSize: [67, 45], iconAnchor: [33.5, 45] });
  L.marker(middle, { icon: pin, interactive: false, keyboard: false }).addTo(map);
  L.control.zoom({ position: 'topright', zoomInTitle: 'Приблизить карту', zoomOutTitle: 'Отдалить карту' }).addTo(map);
  L.control.attribution({ prefix: false }).addAttribution('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>').addTo(map);
  const button = document.querySelector('#center-map');
  function center() {
    map.invalidateSize({ pan: false });
    const size = map.getSize();
    const zoom = Math.log2(Math.max(size.x / 960, size.y / 660));
    map.setMinZoom(zoom);
    map.setView(middle, zoom + .2, { animate: false });
  }
  button.hidden = false;
  button.addEventListener('click', center);
  const observer = new ResizeObserver(() => { if (canvas.clientWidth && canvas.clientHeight) center(); });
  observer.observe(canvas);
  if (canvas.clientWidth && canvas.clientHeight) center();
  return { center };
}
