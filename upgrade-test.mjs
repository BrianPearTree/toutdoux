import {chromium} from "playwright"
import {cp,writeFile} from "node:fs/promises"
import assert from "node:assert/strict"
const root="/tmp/td-upgrade/toutdoux/"
await cp("/tmp/td-upgrade/old",root,{recursive:true})
await writeFile(root+"app.js",'document.body.textContent="Generate invitation";navigator.serviceWorker.register("./sw.js")')
const b=await chromium.launch({args:["--no-sandbox"]})
try{
const p=await b.newPage({viewport:{width:375,height:720}})
p.setDefaultTimeout(5000)
const url="http://127.0.0.1:4191/toutdoux/"
await p.goto(url)
await p.evaluate(async()=>{localStorage.setItem("example","preserved");await navigator.serviceWorker.ready})
await cp("docs",root,{recursive:true})
await p.goto(url+"invitations.html")
await p.locator("dialog .google").waitFor()
assert.equal(await p.evaluate(()=>localStorage.getItem("example")),"preserved")
await p.waitForFunction(async()=> (await caches.keys()).includes("toutdoux-6"))
console.log("Old worker bypass passed")
}finally{await b.close()}
