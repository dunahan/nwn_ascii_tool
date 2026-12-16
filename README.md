# NWN · MDL to ASCII

A static browser tool for decompiling binary Neverwinter Nights 1 models into ASCII MDL. Conversion uses the Go decompiler from [cleanmodels](https://github.com/plenarius/cleanmodels), compiled to WebAssembly. Intended for NWN 1, including Enhanced Edition; compatibility with every model and engine version is not guaranteed.

## Using the tool

1. Open the site through a local HTTP server or GitHub Pages (do not open `index.html` by double-clicking it).
2. Select one or more **binary NWN 1 `.mdl` files** or drag and drop them into the upload area. Optionally enable **Keep vertex splits**.
3. Click **Convert to ASCII** and download each result. When a model contains a walkmesh, an additional `.wok` download is offered. The input files are not changed.
4. Check any notes and warnings shown with the results. The output format is ASCII MDL; the text is downloaded as UTF-8 so model names can contain non-ASCII characters.

The site requires JavaScript, WebAssembly and Web Workers. It loads only its own files, with no external libraries, fonts or services. Once loaded, model data is processed locally in the browser. When using GitHub Pages, the site's files themselves are loaded from GitHub. There is no telemetry in the application code. Maximum input size: 40 MiB per file. Time limit: 60 seconds per model. Large or damaged files can consume substantial memory.

## Run locally

In this project's directory, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. Some browsers block WebAssembly or Worker access over `file://`, so use an HTTP server. No internet connection is required for conversion itself.

## Publish with GitHub Pages

1. Create your own repository on GitHub.
2. Upload the **contents of this folder** to the repository root, particularly `index.html`, `app.js`, `style.css`, `worker.js`, `wasm_exec.js` and `converter.wasm`. Do not put GitHub credentials in the website.
3. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. Once deployment is complete, open the address shown on the Pages settings page. All application paths are relative and work in project subdirectories too.

The `source/` folder, `build.sh` and the license files can also be uploaded for transparency and rebuilding. The six web files listed above are sufficient to run the site, but the license notices must remain included when distributing the application.

## Limitations

The WebAssembly converter was tested using five binary models from the cleanmodels repository and invalid inputs; one model's output was also compared against the native cleanmodels CLI. No test model specifically identified as version 1.69 was available for that check. Please verify compatibility with older models using your own files.

- The tool decompiles **binary NWN 1 MDL files**. It does not process ASCII input, NWN 2 models, HAK/ERF/BIF archives or separate MDX files. Extract models from archives first using an appropriate tool.
- Skeletons, supermodels, materials and game resources are not loaded separately. For skinned body parts, cleanmodels may be unable to recover bone names without the associated skeleton; missing materials can affect the treatment of generated tangents. Output can therefore be incomplete. For such cases, use the full cleanmodels CLI with access to the relevant game data.
- Not every binary detail can be represented in ASCII. cleanmodels can issue warnings or recover only part of a damaged model. A successful conversion does not guarantee complete data or a lossless round trip. Keep the originals.
- Output names end in `.ascii.mdl`; rename files if necessary for use in other programs. When multiple files have the same name, the browser may assign different names when saving them.

## Source and rebuilding

The included `source/pkg/mdl` folder comes from cleanmodels (commit `c4194d6f4da5768c011db456788140eb85d0d87a`); tests and project files not needed by the browser are omitted. `source/cmd/wasm/main.go` is the browser bridge. With Go 1.26.2 or newer, rebuild without additional project dependencies:

```sh
sh build.sh
```

The script rebuilds `converter.wasm` and copies the matching `wasm_exec.js` and its Go license. Do not mix the Go runtime and WASM compiled with different Go versions.

## Licenses

cleanmodels is distributed under the MIT license; see `LICENSE.cleanmodels.txt`. The Go WASM runtime is covered by the Go license; see `LICENSE.Go.txt`. Neverwinter Nights is a trademark of its respective rights holders. This is not an official product.
