Vendored `three-mesh-bvh` 0.9.2 (MIT), bundled as ESM with `esbuild` 0.25.12.
Three.js remains an external import resolved to the existing local Three.js 0.180.0.

Source: https://github.com/gkjohnson/three-mesh-bvh/tree/v0.9.2

Rebuild with:

```
esbuild node_modules/three-mesh-bvh/src/index.js --bundle --format=esm --external:three --minify --outfile=mesh-bvh.js
```

No runtime CDN, worker service or external model upload is used.
