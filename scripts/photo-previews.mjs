// Optional maintenance tool. Run with Node 22 and sharp 0.34 installed.
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import { parse } from "node:path";

const originals = "photographs/images";
const output = "assets/images/previews";
await mkdir(output, { recursive: true });
for (const file of await readdir(originals)) {
  if (!/\.jpe?g$/i.test(file)) continue;
  const photo = sharp(`${originals}/${file}`).rotate();
  const name = `${output}/${parse(file).name}`;
  for (const size of [400, 800]) {
    // Match the square gallery tiles' centered object-fit crop.
    await photo.clone().resize(size, size).webp({ quality: 80 })
      .toFile(`${name}-tile-${size}.webp`);
  }
  for (const size of [640, 1100]) {
    const preview = photo.clone().resize(size, size, {
      fit: "inside", withoutEnlargement: true,
    });
    await preview.clone().avif({ quality: 57, effort: 4 })
      .toFile(`${name}-${size}.avif`);
    await preview.webp({ quality: 83 }).toFile(`${name}-${size}.webp`);
  }
}
