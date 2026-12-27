const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process'),assert=require('node:assert/strict');
const dir=p.resolve(__dirname,'../开心鲈鲈-透明水层版'),folder=fs.mkdtempSync(p.join(os.tmpdir(),'lure-qa-'));
console.log(folder);
const copy=p.join(folder,'ui'),main=p.join(copy,'resources/app/electron/main.cjs');
fs.cpSync(dir,copy,{recursive:true,filter:f=>!f.endsWith('.docx')&&(!f.endsWith('.png')||!p.dirname(f).endsWith('透明水层版'))});
const marker="console.log('[qa] visible=',";
const src=fs.readFileSync(main,'utf8');
assert.equal(src.split(marker).length,2);
async function review(){
  const dir=require('node:path').dirname(process.env.PET_CAPTURE);
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  const check=require('node:assert/strict');
  const capture=async(w,id)=>{
    await pause(420);
    const image=await w.webContents.capturePage();
    fs.writeFileSync(require('node:path').join(dir,id+'.png'),image.toPNG());
  };
  const waitDom=async(w,expr)=>{
    for(let i=0;i<120;i++){
      if(!w.webContents.isLoading()&&await w.webContents.executeJavaScript(expr))return;
      await pause(50);
    }
    throw Error(expr);
  };
  openPicker();
  await waitDom(pickerWindow,"document.querySelectorAll('.fish-checkbox').length===6");
  const select=async ids=>pickerWindow.webContents.executeJavaScript("(()=>{const ids="+JSON.stringify(ids)+";for(const box of document.querySelectorAll('.fish-checkbox'))if(box.checked!==ids.includes(box.value))box.click();return !document.querySelector('#apply-btn').disabled})()");
  check.equal(await select([]),false);
  check.equal(await select(['salmon','mandarin']),true);
  await capture(pickerWindow,'picker');
  await pickerWindow.webContents.executeJavaScript("document.querySelector('#apply-btn').click()");
  for(let i=0;pickerWindow&&i<50;i++)await pause(40);
  check.deepEqual(state.visibleSpecies,['salmon','mandarin']);
  openAngler('tackle');
  await waitDom(anglerWindow,"document.querySelector('[data-lure=texas]')!=null");
  await anglerWindow.webContents.executeJavaScript("[...document.querySelectorAll('.filter-pill')].find(b=>b.textContent==='软饵钓组').click();document.querySelector('[data-lure=texas]').click()");
  await capture(anglerWindow,'angler');
  check(await anglerWindow.webContents.executeJavaScript("document.body.innerText.includes('鳜鱼')"));
  patchState({visibleSpecies:Object.keys(state.school)});
  notifyAngler('challenge');
  await waitDom(anglerWindow,"document.querySelector('.challenge-row-title')?.textContent.includes('六鱼大满贯')");
  await capture(anglerWindow,'challenge');
  notifyAngler('stats');
  await waitDom(anglerWindow,"document.querySelectorAll('.atlas-name').length===6&&document.querySelectorAll('.ach-item').length===11");
  await anglerWindow.webContents.executeJavaScript("document.querySelector('#stats-species-title').scrollIntoView({block:'start'})");
  await capture(anglerWindow,'stats');
  notifyAngler('guide');
  await waitDom(anglerWindow,"[...document.querySelectorAll('.counter-species')].some(e=>e.innerText==='鳜鱼')");
  await anglerWindow.webContents.executeJavaScript("document.querySelector('.counter-grid').scrollIntoView({block:'end'})");
  await capture(anglerWindow,'guide');
  console.log('PICKER_PASS');
}
fs.writeFileSync(main,src.replace(marker,'await ('+review.toString()+')();'+marker));
const env={...process.env,PET_SCHOOL_TEST_DIR:p.join(folder,'profile'),PET_CAPTURE:p.join(folder,'ui.png'),PET_CAPTURE_DELAY:'3000',PET_EXIT:'1'};
const r=spawnSync(p.join(copy,'开心鲈鲈-透明水层版.exe'),[],{cwd:copy,env,encoding:'utf8',timeout:80000,windowsHide:true});
fs.writeFileSync(p.join(folder,'ui.log'),r.stdout+'\n'+r.stderr);
console.log(r.stdout.slice(-750),r.stderr.slice(-440));
assert.equal(r.status,0);assert(r.stdout.includes('PICKER_PASS'));
