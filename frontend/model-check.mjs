import {chromium} from 'playwright-core'
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage()
p.on('pageerror',e=>console.log(e.message))
await p.addInitScript(()=>{sessionStorage.token="test";Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[],speak:u=>{u.onstart();window.msg=u},cancel:()=>{}}})})
await p.route("**/api/**",r=>r.fulfill({json:{sessions:[],created:new Date().toISOString(),role:"Developer",mode:"Demo",items:[{answer:"",prompt:{question:"What are your plans for today?"}}]}}))
await p.goto(process.env.APP_URL+"/session/test")
const area=p.locator(".speaker")
await p.locator("canvas").waitFor({timeout:15000})
await p.waitForTimeout(800)
await area.screenshot({path:"../../idle.png"})
await p.getByText("Read only").click()
await p.evaluate(()=>window.msg.onboundary({charIndex:2}))
await area.screenshot({path:"../../talk.png"})
console.log("3D rendered")
}finally{await b.close()}
