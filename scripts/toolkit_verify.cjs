// Only called against the ephemeral offline server in toolkit_lab.cjs.
const assert = require('node:assert/strict');
const cases=[
['json-formatter','#jsonInput','[1,2]','#formatBtn','#jsonOutput'],
['sql-formatter','#sqlInput','select 1;','#formatBtn','#sqlOutput'],
['base64','#textInputArea textarea','abc','#encodeBtn','#b64Output'],
['url-codec','#urlInput','a b','#encodeBtn','#urlOutput'],
['timestamp','#tsInput','1714003200','#convertBtn','#resChina'],
['uuid-gen','#uuidCount','3','#genBtn','#uuidList'],
['hash-calc','#textArea textarea','abc','#hashForm button[type=submit]','#hashResult'],
['regex-tester','#pattern','[0-9]+','#testBtn','#matchCount'],
['text-dedup','#dedupInput','x\nx\ny','#dedupBtn','#dedupOutput'],
['markdown-preview','#mdInput','# abc','#renderBtn','#mdPreview'],
['data-convert','#dataInput','x,y\n1,2','#convertBtn','#dataOutput'],
['unit-convert','#value','11','#convertBtn','#resultValue'],
['color-convert','#colorInput','#ff0000','#convertBtn','#resHex']
];

module.exports = async function verify(browser, base) {
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const context=await browser.newContext({viewport,colorScheme:viewport.width===390?'dark':'light',acceptDownloads:true,serviceWorkers:'block'});
    await context.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
    const page=await context.newPage(); const errors=[], posts=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{if(req.method()==='POST')posts.push([new URL(req.url()).pathname,req.postDataBuffer()?.toString('latin1')||'']);});
    await page.goto(base+'/tools/image-compress');
    const pngs = await page.evaluate(()=>['#ef4422','#4477ff'].map(color=>{
      const c=document.createElement('canvas');c.width=800;c.height=600;
      const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,800,600);g.fillStyle='#222';g.fillRect(45,60,250,110);
      return c.toDataURL().split(',')[1];
    }));
    await page.locator('.iw input[type=file]').setInputFiles(pngs.map((data,i)=>({name:'synthetic-'+i+'.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})));
    await page.locator('#image-edit summary').click();
    await page.locator('[name=rotate]').selectOption('90');
    await page.locator('[name=crop]').fill('40,50,360,240');
    await page.waitForFunction(()=>!document.querySelector('#cropPreview').hidden && document.querySelector('#cropHint').textContent.includes('360 × 240'));
    assert.equal(posts.length,0);
    await page.locator('#submitBtn').click();
    await page.waitForFunction(()=>document.querySelector('#busy').textContent==='成功 2 / 2');
    assert.equal(posts.length,2);
    assert(posts.every(([url,body])=>url==='/tools/image-compress/process' && body.includes('filename="synthetic-')));
    const references=await page.locator('#pack [name=source]').evaluateAll(nodes=>nodes.map(n=>n.value));
    assert.equal(references.length,2);
    await page.locator('.iw [data-key=image_convert]').click();
    assert.equal(new URL(page.url()).pathname,'/tools/image-convert');
    await page.locator('[name=format]').selectOption('jpg');
    const converted=[];
    page.on('response',r=>{if(r.url().endsWith('/image-convert/process')) converted.push(r);});
    await page.locator('#submitBtn').click();
    await page.waitForFunction(()=>document.querySelector('#busy').textContent==='成功 2 / 2' && !document.querySelector('#submitBtn').disabled);
    assert.equal(posts.length,4);
    assert(posts.slice(2).every(([url,body],i)=>url==='/tools/image-convert/process' && body.includes('name="source"') && body.includes(references[i]) && !body.includes('filename=')));
    assert.equal(converted.length,2);
    for(const response of converted){
      const item=await response.json(); assert.equal(item.width,360); assert.equal(item.height,240);
      const output=await context.request.get(new URL(item.url,base).href);
      assert(output.ok());assert.equal((await output.body()).subarray(0,3).toString('hex'),'ffd8ff');
    }
    const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#pack button').click()]);
    assert(download.suggestedFilename().endsWith('.zip'));
    assert.equal(await download.failure(), null);
    await page.goto(base+'/tools/text-dedup');
    const original='alpha\nbeta\nalpha'; await page.locator('#dedupInput').fill(original);
    await page.locator('#dedupBtn').click();
    await page.waitForFunction(()=>document.querySelector('#dedupOutput').value==='alpha\nbeta');
    await page.locator('[data-edit=reuse]').click();
    assert.equal(await page.locator('#dedupInput').inputValue(),'alpha\nbeta');
    await page.locator('[data-edit=undo]').click();
    assert.equal(await page.locator('#dedupInput').inputValue(),original);
    assert.equal(posts.length,6);
    await page.goto(base+'/');
    await page.keyboard.press('Control+k');
    const search=page.locator('#mv-search input');
    await search.fill('PDF 旋转');
    const target=await page.locator('#mv-search .mv-selected').getAttribute('href');
    assert(target.startsWith('/tools/pdf-rotate'));
    await Promise.all([page.waitForURL('**/tools/pdf-rotate*'),search.press('Enter')]);
    assert.match(await page.locator('h1').innerText(),/PDF\s*旋转/);
    assert.equal(posts.length,6);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(viewport.width+': crop offline, 2 uploads, 2 reference-only JPG conversions, ZIP, text reuse/undo, PDF keyboard search passed');
  }

  for(const width of [1440,390]){
    const context=await browser.newContext({viewport:{width,height:844},colorScheme:width===390?'dark':'light'});
    await context.route('**/*', r => r.request().url().startsWith(base+'/') ? r.continue() : r.abort());
    const p=await context.newPage();p.setDefaultTimeout(15000);
    const errors=[],posts=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.method()==='POST')posts.push(r)});
    for(const [name,selector,txt,button,result] of cases){
      const r=await p.goto(base+'/tools/'+name);assert.equal(r.status(),200);
      await p.fill(selector,txt);
      const n=posts.length;
      const promise=p.waitForResponse(r=>r.url().endsWith('/process'));
      await p.locator(button).evaluate(el=>{el.click();el.click()});
      const resp=await promise;
      assert.equal(resp.status(),200,name);
      assert((await resp.json()).ok);
      await p.waitForFunction(()=>!document.querySelector('.tp-editor').hasAttribute('aria-busy'));
      assert.equal(posts.length-n,1,name);
      assert.match(posts[n].headers()['idempotency-key'],/^[a-f0-9]{32}$/);
      const value=await p.locator(result).evaluate(x=>x.value||x.textContent);
      assert(value && value.trim()!=='—',name);
      if(name==='base64')assert.equal(value,'YWJj');
      if(name==='text-dedup')assert.equal(value,'x\ny');
      if(name==='json-formatter')assert.deepEqual(JSON.parse(value),[1,2]);
      if(name==='markdown-preview')assert.equal(value.trim(),'abc');
      if(name==='json-formatter'){
        const replay=await context.request.post(resp.url(),{headers:posts[n].headers(),data:posts[n].postDataBuffer()});
        assert.equal(replay.status(),409);
      }
      console.log(width,name,'OK');
    }
    await p.goto(base+'/tools/text-dedup');
    await p.locator('#dedupInput').evaluate(el=>{el.value='abc\n'.repeat(37500);el.dispatchEvent(new Event('input',{bubbles:true}))});
    await p.waitForFunction(()=>document.querySelector('.edit-tools output').textContent.includes('150000 字符'));
    await p.locator('#dedupInput').evaluate(el=>{el.value='a\nb';el.dispatchEvent(new Event('input',{bubbles:true}))});
    await p.waitForFunction(()=>document.querySelector('.edit-tools output').textContent==='3 字符 · 2 行');
    await p.goto(base+'/tools/qr-gen');
    await p.fill('#qrForm textarea','MAVIS QA');
    const prior=posts.length;
    const response=p.waitForResponse(r=>r.url().endsWith('/qr-gen/process'));
    await p.locator('#qrForm').evaluate(form=>{form.requestSubmit();form.requestSubmit()});
    assert.equal((await response).status(),200);
    await p.waitForFunction(()=>document.querySelector('#resultPreview img')?.naturalWidth>0);
    assert.equal(posts.length,prior+1);
    assert.match(posts[prior].headers()['idempotency-key'],/^[a-f0-9]{32}$/);
    console.log(width,'QR OK');
    const before=posts.length;
    await p.goto(base+'/tools/zip-extractor');
    await p.setInputFiles('#ipFileInput',Array.from({length:100},(_,i)=>({name:'test-'+i+'.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')})));
    assert.equal(await p.locator('.ip-queue-item').count(),100);
    await p.fill('#ipQuery','test-78.pdf');
    assert.equal(await p.locator('.ip-queue-item:visible').count(),1);
    await p.click('#ipStartBtn');
    await p.waitForFunction(()=>document.querySelectorAll('[data-action=toggle-file]').length===100);
    assert.equal(posts.length,before);
    await p.click('[data-action=clear-all]');
    assert.equal(await p.locator('[data-action=toggle-file]').count(),0);
    assert.deepEqual(errors,[]);
    console.log(width,'worker+queue100 cleared, 0 JS errors');
    await context.close();
  }
};
