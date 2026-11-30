// Einmaliger Import aus material/architekturgarage/ → public/media/ (nicht Teil des Builds).
// Aufruf: node scripts/import-material.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("../../material/architekturgarage/Architekturgarage");
const OUT = path.resolve("public/media");
const B = path.join(SRC, "Bilder Webauftritt");

const projects = {
  "arborea-marina-resort": ["01-Arborea Neubau Hotel Ancora Marina, Neustadt in Holstein", ["Bild1.jpg", "Bild2.jpg", "Bild3.jpg"]],
  "elbschloss-wellness": ["02-Wellnessanlage Elbschloss-Seniorenresidenz, Hamburg", ["Bild4.jpg", "Bild5.jpg"]],
  "elbschloss-pflege": ["03-Erweiterung Pflegebereich Elbschloss-Seniorenresidenz, Hamburg", ["Bild1.jpg", "Bild2.jpg", "Bild3.jpg"]],
  "aquafun-soest": [
    "04-Erweiterung Aquafun Seoest",
    [
      "ZQD16001-Soest-mit-Aquarium-16031309.jpg",
      "ZQD16001-Soest-mit-Aquarium-16031302.jpg",
      "ZQD16001-Soest-mit-Aquarium-16031305.jpg",
      "ZQD16001-Soest-mit-Aquarium-16031304.jpg",
      "ZQD16001-Soest-ohne-Aquarium-16031302.jpg",
    ],
  ],
  "mehrfamilienhaus-seevetal": [
    "05-Neubau Wohnhaus, Seevetal",
    ["Farbe.png", "Außen_Ansicht 3.jpg", "210419_Nacht 01.jpg", "Version1_Lichtschacht 2.1.jpg", "Bestand.jpg", "Treppenhaus_1 - Foto.jpg", "Grau.png", "WhatsApp Image 2023-11-09 at 10.31.01.jpeg"],
  ],
  "amazonia-tropical-islands": [
    "06-Amazonia Tropical Island, Lübben",
    ["0654", "0657", "0617", "0631", "0646", "0661", "0666", "0670"].map((n) => `1DSC_${n}.jpg`),
  ],
  "bewegungsbad-bad-wildungen": [
    "07-Bad Wildung Sanierung Rehabecken DRV",
    ["IMG_3205.JPG", "IMG_3220.JPG", "IMG_3256.JPG", "IMG_3251.JPG", "CUP-17103 Variante3 klein neu.jpg", "IMG_2589.JPG", "IMG_2631.JPG", "IMG_2655.JPG", "IMG_2574.JPG"],
  ],
};

const team = {
  "sezai-ilker-candan": "Sezai Ilker Candan.jpg",
  "atacan-candan": "Atacan Candan.jpg",
  "alexander-weise": "Alexander Weise.jpg",
  "bettina-stolzenburg": "Bettina Stolzenburg.jpg",
  "christof-knoblauch": "Christof Knoblauch.jpg",
  "daniel-ilunga-matthiesen": "Daniel Ilunga Matthiesen.jpg",
  "irem-nur-oeksel": "Irem Nur Öksel.jpeg",
  "phillip-neise": "Phillip Neise.jpg",
  "sena-akay": "Sena Akay.jpeg",
  "tugce-nur-cetin": "Tuğçe Nur Çetin.jpg",
  paul: "Paul.jpg",
};

const result = {};
for (const [slug, [dir, files]] of Object.entries(projects)) {
  fs.mkdirSync(path.join(OUT, "projects", slug), { recursive: true });
  result[slug] = [];
  for (const [i, f] of files.entries()) {
    const name = `${String(i + 1).padStart(2, "0")}.jpg`;
    const dest = path.join(OUT, "projects", slug, name);
    const info = await sharp(path.join(B, dir, f), { limitInputPixels: false })
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(dest);
    result[slug].push({ src: `/media/projects/${slug}/${name}`, width: info.width, height: info.height });
  }
}

fs.mkdirSync(path.join(OUT, "team"), { recursive: true });
for (const [id, f] of Object.entries(team)) {
  const info = await sharp(path.join(SRC, "Teamfotos/Groß", f))
    .rotate()
    .resize({ width: 960, height: 1200, fit: "cover", position: sharp.strategy.attention })
    .grayscale()
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(OUT, "team", `${id}.jpg`));
  result[`team:${id}`] = { src: `/media/team/${id}.jpg`, width: info.width, height: info.height };
}

console.log(JSON.stringify(result, null, 1));
