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

// Small display sizes for the masthead, opening slide and article illustrations.
await sharp("assets/images/profile.webp").resize(180).webp({ quality: 88 })
  .toFile("assets/images/profile-180.webp");
await sharp("photographs/images/IMG_4887.jpeg").rotate()
  .resize(400, 400, { fit: "inside" }).avif({ quality: 60 })
  .toFile(`${output}/IMG_4887-400.avif`);
for (const [source, name] of [["HSBC_logo_(2018).svg.png", "hsbc"], ["IBM_logo.svg.png", "ibm"]]) {
  await sharp(`assets/images/${source}`).resize({ height: 96 }).png({ palette: true })
    .toFile(`assets/images/${name}-96.png`);
}
await sharp("blog/vibe-coded.webp").resize(540).webp({ quality: 85 })
  .toFile("blog/vibe-coded-540.webp");
