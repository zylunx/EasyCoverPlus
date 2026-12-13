/** Original analytic rounded-rim optical map; the center stays undistorted. */
export function createRefractionMap(width: number, height: number, radius: number) {
  const ratio = Math.min(1, 720 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const image = context.createImageData(w, h);
  const r = Math.min(radius, width / 2, height / 2);
  const rim = Math.min(18, Math.max(8, height * 0.22), r);
  const strength = Math.min(18, height * 0.25);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = (x + 0.5) / ratio - width / 2;
      const py = (y + 0.5) / ratio - height / 2;
      const qx = Math.abs(px) - (width / 2 - r);
      const qy = Math.abs(py) - (height / 2 - r);
      const ax = Math.max(qx, 0);
      const ay = Math.max(qy, 0);
      const length = Math.hypot(ax, ay);
      const distance = length + Math.min(Math.max(qx, qy), 0) - r;
      let dx = 0;
      let dy = 0;
      if (distance <= 0 && distance > -rim) {
        const depth = -distance / rim;
        // Snell's law on a curved lip, smoothly joined to the neutral interior.
        const incidence = (1 - depth) * Math.PI * 0.46;
        const refraction = Math.asin(Math.sin(incidence) / 1.45);
        const offset = Math.sin(incidence - refraction) * Math.sin(Math.PI * depth) * strength;
        const nx = length > 0 ? ax / length : qx > qy ? 1 : 0;
        const ny = length > 0 ? ay / length : qy >= qx ? 1 : 0;
        dx = nx * Math.sign(px) * offset;
        dy = ny * Math.sign(py) * offset;
      }
      const i = (y * w + x) * 4;
      image.data[i] = Math.round(128 + dx / (strength * 2) * 255);
      image.data[i + 1] = Math.round(128 + dy / (strength * 2) * 255);
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return { src: canvas.toDataURL(), scale: strength * 2, width, height };
}
