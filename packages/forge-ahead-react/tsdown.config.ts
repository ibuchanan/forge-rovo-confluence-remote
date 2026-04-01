import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "./src/index.ts",
    "config/index": "./src/config/index.ts",
  },
  format: ["esm"],
  sourcemap: true,
  target: "node20",
  deps: {
    // forge-ahead, @forge/react and react are runtime deps provided by the
    // host app – don't bundle them
    external: ["forge-ahead", "@forge/react", "react"],
  },
});
