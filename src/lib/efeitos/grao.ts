/** Grão de filme gerado em canvas (nada de imagem externa); entra no body::after via --grao. */
export function grao() {
  const c = document.createElement('canvas');
  c.width = c.height = 140;
  const g = c.getContext('2d');
  if (!g) return;
  const im = g.createImageData(140, 140);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = Math.random() * 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  document.body.style.setProperty('--grao', `url(${c.toDataURL('image/png')})`);
}
