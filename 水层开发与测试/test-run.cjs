'use strict';
const path=require('node:path'),fs=require('node:fs'),{spawn}=require('node:child_process');
const [name='smoke',profile=name,script=name,delay='2200']=process.argv.slice(2);
for(const s of [name,profile,script,delay])if(!/^[a-zA-Z0-9-]+$/.test(s))throw Error('Bad argument');
const root=path.resolve(__dirname,'../开心鲈鲈-透明水层版');
const local=s=>path.join(__dirname,s);
const env={...process.env,PET_SCHOOL_TEST_DIR:local('profile-'+profile),PET_CAPTURE:local(name+'.png'),
 PET_CAPTURE_DELAY:delay,PET_PROBE:'1',PET_EXIT:'1',PET_SCRIPT:local(script+'.js')};
if(!fs.existsSync(env.PET_SCRIPT))throw new Error('Missing QA script');
const proc=spawn(path.join(root,'开心鲈鲈-透明水层版.exe'),[],{cwd:root,env,windowsHide:true,timeout:210000});
const output=fs.createWriteStream(local(name+'.log'));
for(const pipe of [proc.stdout,proc.stderr])pipe.on('data',c=>{output.write(c);process.stdout.write(c);});
proc.on('close',code=>{output.end();process.exitCode=code??1;});
