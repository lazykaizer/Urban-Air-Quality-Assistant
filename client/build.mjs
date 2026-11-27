import { rmSync } from "node:fs";
import tailwind from "bun-plugin-tailwind";

const outdir = "./client/dist";
rmSync(outdir, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ["./client/index.html"],
  outdir,
  minify: true,
  sourcemap: "none",
  plugins: [tailwind],
});

if (!result.success) {
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

console.info(`Built ${result.outputs.length} client assets into ${outdir}`);
