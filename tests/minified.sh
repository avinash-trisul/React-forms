# Proves the exported HTML still works after the host app's build minifies the code.
set -e
cd "$(dirname "$0")/.."
rm -rf tests/.min && mkdir tests/.min
cat > tests/.min/entry.js <<'JS'
import { generateHtml } from '../../src/features/formBuilder/render/exportHtml';
import { BUILTIN_TEMPLATES } from '../../src/features/formBuilder/model/templates';
export const html = generateHtml({ ...BUILTIN_TEMPLATES.at(-1).build(), customHtml: null });
JS
npx esbuild tests/.min/entry.js --bundle --minify --platform=node --format=cjs --jsx=automatic --define:process.env.NODE_ENV='"production"' --outfile=tests/.min/out.cjs --log-level=warning
node -e '
const {html}=require("./tests/.min/out.cjs"); const {JSDOM,VirtualConsole}=require("jsdom");
const errors=[]; const vc=new VirtualConsole(); vc.on("jsdomError",e=>errors.push(e.message));
const d=new JSDOM(html,{runScripts:"dangerously",virtualConsole:vc}).window.document;
d.querySelector("[data-submit]").click(); const invalid=d.body.textContent.includes("This field is required");
d.querySelector("input[type=email]").value="a@b.co"; d.querySelector("[data-submit]").click();
const ok=invalid && !d.getElementById("fb-success").hidden && !errors.length;
console.log(ok?"minified export: OK":"minified export: FAILED "+errors); process.exit(ok?0:1)'
rm -rf tests/.min
