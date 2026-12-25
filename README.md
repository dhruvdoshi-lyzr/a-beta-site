# The a-beta website

https://dhruvdoshi-lyzr.github.io/a-beta-site/

One page about a-beta, a kit for web apps in beta: testers click on the exact thing they want changed, and you get it
with its line of code.

- `index.html` is the whole page, with its own styles and script.
- `a-beta/` is the kit's part for the browser, so that "Try it on this page" works. After a new version of the kit, run
  its `init` here again.
- `pictures/` shows the kit in its demo shop.
- `output/` is the section "What you get as the developer": a real export of the demo shop, and the script that shows it.
  `kit.js` is the kit's own module `a-beta/bundle`. After a new version of the kit, run this in its repository:
  `echo 'export { contentsOf, makeBundle, packBundle, withEarlier } from "./packages/a-beta/dist/bundle.js";' | npx esbuild --bundle --minify --format=esm --outfile=docs/output/kit.js`
- `fonts/` has the two typefaces, Inter and JetBrains Mono, both under the SIL Open Font License.

To change the page, edit `index.html` and push to `main`. It is online a few minutes later. To look at it first, run
`python3 -m http.server 8080` here and open http://localhost:8080.
