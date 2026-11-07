# Maquette

Serve this directory over HTTP (opening the HTML files directly will not work with JavaScript modules):

```sh
python3 -m http.server 8010
```

- Website: http://localhost:8010/
- Component canvas: http://localhost:8010/canvas/

The browser needs internet access for dependencies loaded from esm.sh -> during build time these should probably be vendored.
The 3D models and other assets are stored locally. A modern browser with JavaScript JSON module support and WebGL is required.

Can be hosted anywhere as a static site.

