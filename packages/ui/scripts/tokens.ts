import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { generateFiles, STYLES_DIR } from "./generate";

for (const [name, content] of Object.entries(generateFiles())) {
  writeFileSync(join(STYLES_DIR, name), content);
  console.warn(`gerado: src/styles/${name}`);
}
