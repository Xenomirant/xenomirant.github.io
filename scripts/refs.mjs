// art references: prepares backgrounds for the past / present eras.
// inputs: photos/IMG_20260926_190541.jpg (Cildo Meireles, Babel, 2001 — own photo)
//         photos/refs/bruegel-babel-vienna.jpg (Pieter Bruegel the Elder, The Tower of Babel, 1563 — public domain, Wikimedia Commons)
//         photos/refs/dl/panopticon-2000.jpg (Jeremy Bentham, Panopticon, plan drawn by Willey Reveley, 1791 — public domain, Wikimedia Commons)
//         photos/refs/dl/llull-figura-t.jpg (Ramon Llull, Ars magna generalis et ultima, Lyon 1517, Figura T — public domain, Internet Archive / Getty via Wikimedia Commons)
//         photos/refs/dl/telautograph-1888.png (Elisha Gray, Telautograph, US patent 386,815, 1888, Fig. 1 — public domain, Wikimedia Commons)
//         photos/refs/dl/telautograph-1893-sample.jpg (Popular Science Monthly vol. 44, 1893, "Sample work of telautograph" — public domain, Wikimedia Commons)
//         photos/refs/dl/kepler-mysterium-1621.jpg (Johannes Kepler, Mysterium Cosmographicum, 1596, tabula III, from the Frankfurt edition of 1621 — public domain, Royal Library Copenhagen via Internet Archive / Wikimedia Commons)
// usage: node scripts/refs.mjs
import sharp from 'sharp';
const out = 'src/assets';
// Meireles: portrait tower, keep colour, lift contrast, darken edges into the ground
await sharp('photos/IMG_20260926_190541.jpg').rotate().resize({ height: 1800 })
  .modulate({ saturation: 1.15, brightness: 0.92 }).linear(1.12, -10)
  .jpeg({ quality: 80, mozjpeg: true }).toFile(`${out}/babel-meireles.jpg`);
// Bruegel: full panel, muted toward the site ground
await sharp('photos/refs/bruegel-babel-vienna.jpg').resize({ width: 2400 })
  .modulate({ saturation: 0.8, brightness: 0.62 }).linear(1.08, -6)
  .jpeg({ quality: 76, mozjpeg: true }).toFile(`${out}/bruegel-babel.jpg`);
// Panopticon: an ink drawing on white paper, inverted into pale warm lines on the site ground (a blueprint)
{
  const { data, info } = await sharp('photos/refs/dl/panopticon-2000.jpg').grayscale().negate().linear(1.6, -40).raw().toBuffer({ resolveWithObject: true });
  const ground = [7, 9, 12], line = [214, 160, 104];
  const rgb = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < data.length; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = ground[c] + (data[i] / 255) * (line[c] - ground[c]);
  await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 78, mozjpeg: true }).toFile(`${out}/panopticon.jpg`);
}
// Llull: a hand-coloured woodcut. lightness is inverted into the same pale lines, a muted trace of the green and red stays
{
  const src = sharp('photos/refs/dl/llull-figura-t.jpg');
  const m = await src.metadata();
  const cut = Math.round(m.width * 0.025); // the book's gutter on the left
  const { data, info } = await src.extract({ left: cut, top: 0, width: m.width - cut, height: m.height }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const ground = [7, 9, 12], line = [214, 160, 104];
  const rgb = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const px = [data[i], data[i + 1], data[i + 2]];
    const l = 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2];
    const L = Math.max(0, Math.min(1, ((255 - l) / 255) * 1.5 - 0.25));
    const k = Math.min(1, (Math.max(...px) - Math.min(...px)) / 110) * 0.55; // how much of the hand colouring stays
    for (let c = 0; c < 3; c++) rgb[i + c] = Math.max(0, Math.min(255, (ground[c] + L * (line[c] - ground[c])) * (1 - k) + px[c] * 0.42 * k));
  }
  await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 78, mozjpeg: true }).toFile(`${out}/llull.jpg`);
}
// ink on white paper → pale warm lines on the site ground, like the panopticon
async function blueprint(src, dst, { gain = 1.6, lift = -40, width, crop } = {}) {
  let img = sharp(src);
  if (crop) { // fractions of the source: [left, top, width, height]
    const m = await img.metadata();
    img = img.extract({ left: Math.round(m.width * crop[0]), top: Math.round(m.height * crop[1]), width: Math.round(m.width * crop[2]), height: Math.round(m.height * crop[3]) });
  }
  img = img.grayscale();
  if (width) img = img.resize({ width });
  const { data, info } = await img.negate().linear(gain, lift).raw().toBuffer({ resolveWithObject: true });
  const ground = [7, 9, 12], line = [214, 160, 104];
  const rgb = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < data.length; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = ground[c] + (data[i] / 255) * (line[c] - ground[c]);
  await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 80, mozjpeg: true }).toFile(dst);
}
// Telautograph: the 1888 patent drawing as a background; the 1893 sample letter as an inline figure in the post
await blueprint('photos/refs/dl/telautograph-1888.png', `${out}/telautograph.jpg`, { gain: 1.4, lift: -20 });
await blueprint('photos/refs/dl/telautograph-1893-sample.jpg', 'public/img/post-telautograph-1893.jpg', { gain: 1.5, lift: -30, width: 1000 });
// Kepler: the nested solids and spheres. the paper is grey, so the gain is higher, and the page edge at the left and the printed caption at the top are cut off
await blueprint('photos/refs/dl/kepler-mysterium-1621.jpg', `${out}/kepler.jpg`, { gain: 2.4, lift: -190, width: 2000, crop: [0.02, 0.05, 0.97, 0.947] });
for (const f of ['babel-meireles.jpg', 'bruegel-babel.jpg', 'panopticon.jpg', 'llull.jpg', 'telautograph.jpg', 'kepler.jpg']) {
  const m = await sharp(`${out}/${f}`).metadata();
  console.log(f, m.width + 'x' + m.height, Math.round((await import('node:fs')).statSync(`${out}/${f}`).size / 1024) + ' KB');
}
