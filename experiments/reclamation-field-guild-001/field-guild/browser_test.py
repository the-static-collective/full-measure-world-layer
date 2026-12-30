from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=["--no-sandbox"])
 ctx=b.new_context(viewport={"width":390,"height":844},accept_downloads=True)
 errs=[];requests=[]
 page=ctx.new_page();page.on("pageerror",lambda e:errs.append(str(e)));page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:")) else None)
 page.goto((Path(__file__).resolve().parent/"Field-Guild.html").as_uri())
 assert page.locator("#accepted").inner_text()=="2"
 assert page.locator("#available").inner_text()=="1"
 assert page.locator("#human").inner_text()=="1"
 assert page.locator(".cover img").evaluate("(e)=>e.complete&&e.naturalWidth>0")
 page.locator("#filter").select_option("AVAILABLE")
 assert page.locator("#quest-list article").count()==1
 page.locator("#q-cache-compare button").click()
 packet=json.loads(page.locator("#packet").input_value())
 assert packet["quest"]["id"]=="cache-compare"
 assert len(packet["prior_receipts"])==2
 with page.expect_download() as dl:page.locator("#download-packet").click()
 assert json.loads(Path(dl.value.path()).read_text())==packet
 page.locator("#first-key").click()
 assert json.loads(page.locator("#packet").input_value())["quest"]["kind"]=="human"
 with page.expect_download() as dl:page.locator("#export").click()
 snap=json.loads(Path(dl.value.path()).read_text())
 assert snap["event_count"]==10
 assert page.locator("body").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
 assert not errs,errs
 assert not requests,requests
 print("PASS mobile board, packet with prerequisite receipts, file export, owner handoff isolation, art load, phone-fit and zero external requests.")
 b.close()
