import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(import.meta.url);
const sharp = require(join(root, "Backend", "node_modules", "sharp"));

const brandDir = join(root, "Frontend", "src", "assets", "images", "brand");
const publicDir = join(root, "Frontend", "public");
const publicBrandDir = join(publicDir, "brand");
const androidResDir = join(
  root,
  "Mobile",
  "android",
  "app",
  "src",
  "main",
  "res",
);
const iosIconDir = join(
  root,
  "Mobile",
  "ios",
  "Runner",
  "Assets.xcassets",
  "AppIcon.appiconset",
);
const iosLaunchDir = join(
  root,
  "Mobile",
  "ios",
  "Runner",
  "Assets.xcassets",
  "LaunchImage.imageset",
);
const mobileAssetDir = join(root, "Mobile", "assets", "images");
const proofDir = join(root, "Docs", "Branding", "proof");

for (const directory of [publicBrandDir, proofDir]) {
  mkdirSync(directory, { recursive: true });
}

const sourceLogo = join(brandDir, "selanga-logo.png");
const warmWhite = "#FFFCF5";

const renderMark = (size) =>
  sharp(sourceLogo)
    .ensureAlpha()
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

const renderPlatformIcon = async (size, background = warmWhite) => {
  const mark = await renderMark(size);
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background,
    },
  })
    .composite([{ input: mark, left: 0, top: 0 }])
    .flatten({ background })
    .removeAlpha()
    .png()
    .toBuffer();
};

const writeTransparent = async (path, size) => {
  writeFileSync(path, await renderMark(size));
};

await writeTransparent(join(publicBrandDir, "selanga-logo-64.png"), 64);
await writeTransparent(join(publicBrandDir, "selanga-logo-192.png"), 192);
await writeTransparent(join(publicBrandDir, "selanga-logo-512.png"), 512);
await writeTransparent(join(publicDir, "favicon-32x32.png"), 32);
writeFileSync(
  join(publicDir, "apple-touch-icon.png"),
  await renderPlatformIcon(180),
);
writeFileSync(join(mobileAssetDir, "selanga_logo.png"), await renderMark(512));

const faviconFrames = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await renderMark(size) })),
);
const icoHeader = Buffer.alloc(6 + faviconFrames.length * 16);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(faviconFrames.length, 4);

let offset = 6 + faviconFrames.length * 16;
for (let index = 0; index < faviconFrames.length; index += 1) {
  const frame = faviconFrames[index];
  const entry = 6 + index * 16;
  icoHeader.writeUInt8(frame.size, entry);
  icoHeader.writeUInt8(frame.size, entry + 1);
  icoHeader.writeUInt8(0, entry + 2);
  icoHeader.writeUInt8(0, entry + 3);
  icoHeader.writeUInt16LE(1, entry + 4);
  icoHeader.writeUInt16LE(32, entry + 6);
  icoHeader.writeUInt32LE(frame.data.length, entry + 8);
  icoHeader.writeUInt32LE(offset, entry + 12);
  offset += frame.data.length;
}

writeFileSync(
  join(publicDir, "favicon.ico"),
  Buffer.concat([icoHeader, ...faviconFrames.map((frame) => frame.data)]),
);

const androidSizes = {
  "mipmap-mdpi": 48,
  "mipmap-hdpi": 72,
  "mipmap-xhdpi": 96,
  "mipmap-xxhdpi": 144,
  "mipmap-xxxhdpi": 192,
};

for (const [folder, size] of Object.entries(androidSizes)) {
  writeFileSync(
    join(androidResDir, folder, "ic_launcher.png"),
    await renderPlatformIcon(size),
  );
}

const launchLogoDir = join(androidResDir, "drawable-nodpi");
mkdirSync(launchLogoDir, { recursive: true });
writeFileSync(join(launchLogoDir, "launch_logo.png"), await renderMark(192));

const iosContents = JSON.parse(
  readFileSync(join(iosIconDir, "Contents.json"), "utf8"),
);
for (const image of iosContents.images) {
  const pointSize = Number.parseFloat(image.size);
  const scale = Number.parseInt(image.scale, 10);
  const pixels = Math.round(pointSize * scale);
  writeFileSync(
    join(iosIconDir, image.filename),
    await renderPlatformIcon(pixels),
  );
}

writeFileSync(join(iosLaunchDir, "LaunchImage.png"), await renderMark(168));
writeFileSync(join(iosLaunchDir, "LaunchImage@2x.png"), await renderMark(336));
writeFileSync(join(iosLaunchDir, "LaunchImage@3x.png"), await renderMark(504));

const proofSizes = [16, 24, 32, 48, 64, 180];
for (const size of proofSizes) {
  await writeTransparent(join(proofDir, `selanga-logo-${size}.png`), size);
}

const buildProof = async (background, filename) => {
  const layers = [];
  let left = 24;
  for (const size of [16, 24, 32, 48, 64]) {
    const mark = await renderMark(size);
    const displaySize = size <= 32 ? size * 4 : size * 2;
    layers.push({
      input: await sharp(mark)
        .resize(displaySize, displaySize, { kernel: "nearest" })
        .png()
        .toBuffer(),
      left,
      top: 40,
    });
    left += displaySize + 28;
  }
  layers.push({ input: await renderMark(180), left: 720, top: 24 });

  await sharp({
    create: {
      width: 940,
      height: 230,
      channels: 4,
      background,
    },
  })
    .composite(layers)
    .png()
    .toFile(join(proofDir, filename));
};

await buildProof("#FFFFFF", "logo-proof-light.png");
await buildProof("#051E52", "logo-proof-dark.png");

const backgroundProofLayers = [];
for (const [rowIndex, background] of [
  "#FFFFFF",
  "#FFFCF5",
  "#051E52",
  "#111827",
].entries()) {
  const top = rowIndex * 130;
  backgroundProofLayers.push({
    input: {
      create: {
        width: 1040,
        height: 120,
        channels: 4,
        background,
      },
    },
    left: 10,
    top: top + 5,
  });

  let left = 26;
  for (const size of [16, 24, 32, 48, 64]) {
    const mark = await renderMark(size);
    const displaySize = size <= 32 ? size * 4 : size;
    backgroundProofLayers.push({
      input: await sharp(mark)
        .resize(displaySize, displaySize, { kernel: "nearest" })
        .png()
        .toBuffer(),
      left,
      top: top + Math.round((120 - displaySize) / 2) + 5,
    });
    left += displaySize + 26;
  }
  backgroundProofLayers.push({
    input: await renderMark(64),
    left: 940,
    top: top + 33,
  });
}

await sharp({
  create: {
    width: 1060,
    height: 530,
    channels: 4,
    background: "#FFFFFF",
  },
})
  .composite(backgroundProofLayers)
  .png()
  .toFile(join(proofDir, "logo-proof-backgrounds.png"));
