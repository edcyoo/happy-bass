const book=document.querySelector('.book');
const stacks=[...document.querySelectorAll('.sheet-stack')].map(stack=>[...stack.children].reverse());
const leaves=[...document.querySelectorAll('.pages .leaf')];
const previous=document.querySelector('#previous');
const next=document.querySelector('#next');
const close=document.querySelector('#close-album');
let spread, turning=false;
const reflections=new Map();

function pockets(page,side) {
  const key=`${page.total}:${page.page}`;
  if(!reflections.has(key)) {
    const finishes=[0,1,2,3,4,5];
    for(let i=finishes.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [finishes[i],finishes[j]]=[finishes[j],finishes[i]];
    }
    reflections.set(key,finishes.slice(0,4));
  }
  const finishes=reflections.get(key);
  const slots=[];
  for(let i=0;i<2;i++) {
    const index=side*2+i;
    const card=page.cards[index];
    const pocket=document.createElement('div');
    pocket.className='pocket';
    pocket.setAttribute('data-finish',String(finishes[index]));
    if (card) {
      const img=document.createElement('img');
      const name=card.speciesName||'大口黑鲈';
      const details=[name];
      if(Number(card.length)>0)details.push(`${Number(card.length).toFixed(1)} cm`);
      if(Number(card.weight)>0)details.push(`${(Number(card.weight)/500).toFixed(2)} 斤`);
      if(card.date)details.push(card.date);
      img.alt=details.join('，');
      pocket.title=details.join(' · ');
      img.src=card.image;
      pocket.append(img);
      // Original album photos did not have the species printed on the paper.
      if(card.legacy) {
        const tab=document.createElement('span');
        tab.className='species-tab';
        tab.setAttribute('aria-hidden','true');
        tab.textContent=name;
        pocket.append(tab);
      }
    }
    slots.push(pocket);
  }
  return slots;
}

function controls() {
  previous.disabled=turning||!spread||spread.page===0;
  next.disabled=turning||!spread||spread.page===spread.total-1;
}

function setPageStacks(page) {
  const counts=[page.page,page.total-1-page.page];
  stacks.forEach((sheets,side)=>{
    sheets.forEach((sheet,depth)=>sheet.classList.toggle('is-stacked',depth<counts[side]));
  });
}

function display(page,prepared=pagePockets(page)) {
  spread=page;
  leaves.forEach((leaf,side)=>{
    if(prepared[side])leaf.replaceChildren(...prepared[side]);
  });
  setPageStacks(page);
  controls();
}

function pagePockets(page) {
  return [pockets(page,0),pockets(page,1)];
}

async function flip(direction) {
  if (turning || (direction<0 ? previous.disabled : next.disabled)) return;
  turning=true;
  controls();
  const before=spread;
  try {
    const after=await window.album.spread(before.page+direction);
    if (!after || after.page===before.page) return;
    const prepared=pagePockets(after);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {display(after,prepared);return;}
    const leaf=document.createElement('div');
    leaf.className='turn';
    leaf.setAttribute('aria-hidden','true');
    const front=document.createElement('div'), back=document.createElement('div');
    front.className='leaf';
    back.className='leaf reverse';
    front.append(...pockets(direction>0 ? before : after,1));
    back.append(...pockets(direction>0 ? after : before,0));
    leaf.append(front,back);
    const images=[...leaf.querySelectorAll('img'),...prepared.flatMap(slot=>slot.flatMap(el=>[...el.querySelectorAll('img')]))];
    await Promise.all(images.map(image=>image.decode().catch(()=>{})));
    const exposed=direction>0 ? 1 : 0;
    book.classList.remove('not-turning');
    book.append(leaf);
    leaves[exposed].replaceChildren(...prepared[exposed]);
    prepared[exposed]=null;
    setPageStacks(after);
    try {
      const poses=[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}];
      if(direction<0)poses.reverse();
      await leaf.animate(poses,{duration:500,easing:'cubic-bezier(.36,.05,.23,1)',fill:'forwards'}).finished;
    } finally {
      leaf.remove();
      display(after,prepared);
    }
  } finally {
    turning=false;
    book.classList.add('not-turning');
    controls();
  }
}

previous.onclick=()=>flip(-1);
next.onclick=()=>flip(1);
close.onclick=()=>window.album.close();
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  book.addEventListener('pointermove',event=>{
    const rect=book.getBoundingClientRect();
    book.style.setProperty('--velvet-x',`${15+70*(event.clientX-rect.left)/rect.width}%`);
    book.style.setProperty('--velvet-y',`${10+65*(event.clientY-rect.top)/rect.height}%`);
  });
  book.addEventListener('pointerleave',()=>{
    book.style.removeProperty('--velvet-x');
    book.style.removeProperty('--velvet-y');
  });
}
document.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft')flip(-1);
  if(event.key==='ArrowRight')flip(1);
  if(event.key==='Escape')window.album.close();
});
window.album.spread(null).then(page=>{if(page)display(page);});
