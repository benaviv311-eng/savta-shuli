/* Unified character gallery. Uses original DOM nodes so every approved
 * character image, slider, illustrated story and event listener remains intact.
 * Only cards in #people are affected; comics/quotes retain their existing behavior.
 */
(function(){
  'use strict';
  const section=document.getElementById('people');
  const grid=section?.querySelector(':scope > .album-card-grid');
  if(!grid || document.getElementById('characterDetailDialog'))return;

  const characters=[
    {id:'malin',name:'מילן חן'},
    {id:'eyal',name:'אייל'},
    {id:'ben',name:'בן'},
    {id:'yuval',name:'יובל'},
    {id:'shuli',name:'סבתא שולי'}
  ];
  const records=new Map();
  for(const character of characters){
    const card=document.getElementById(character.id);
    if(!card || card.parentElement!==grid || typeof card.albumSetOpen!=='function')continue;
    records.set(card.id,{card,name:character.name,originalOpen:card.albumSetOpen});
  }
  if(!records.size)return;

  const dialog=document.createElement('dialog');
  dialog.id='characterDetailDialog';
  dialog.setAttribute('aria-labelledby','characterDetailTitle');
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('dir','rtl');
  const head=document.createElement('div');
  head.className='character-detail-head';
  const heading=document.createElement('h2');
  heading.id='characterDetailTitle';
  heading.textContent='דמויות המשפחה';
  const dismiss=document.createElement('button');
  dismiss.type='button';
  dismiss.textContent='סגירה ✕';
  dismiss.setAttribute('aria-label','סגירת דף הדמות וחזרה לכרטיסים');
  head.append(heading,dismiss);
  const slot=document.createElement('div');
  slot.className='character-detail-slot';
  dialog.append(head,slot);
  document.body.append(dialog);

  let active=null,standin=null;
  function makeStandin(card){
    const placeholder=document.createElement('div');
    placeholder.className='character-card-placeholder album-card';
    placeholder.setAttribute('aria-hidden','true');
    const originalPreview=card.querySelector(':scope > .album-card-preview');
    const preview=document.createElement('div');
    preview.className='album-card-preview';
    Array.from(originalPreview?.children||[]).forEach(child=>preview.append(child.cloneNode(true)));
    placeholder.append(preview);
    return placeholder;
  }
  function restore(){
    if(!active)return;
    const record=active;
    const card=record.card;
    if(dialog.open)dialog.close();
    record.originalOpen(false);
    if(standin?.isConnected)standin.replaceWith(card);
    else grid.append(card);
    active=null;
    standin=null;
    const preview=card.querySelector(':scope > .album-card-preview');
    preview?.focus({preventScroll:true});
  }
  function show(card,tab){
    const record=records.get(card.id);
    if(!record)return;
    if(active && active!==record)restore();
    if(!active){
      standin=makeStandin(card);
      card.replaceWith(standin);
      slot.append(card);
      active=record;
    }
    record.originalOpen(true,tab);
    heading.textContent=record.name;
    if(!dialog.open && typeof dialog.showModal==='function')dialog.showModal();
    else if(!dialog.open)dialog.setAttribute('open','');
    dismiss.focus({preventScroll:true});
  }

  // Preserve old card APIs and all existing deep links.
  const initiallyOpen=[];
  for(const {card,originalOpen} of records.values()){
    if(card.dataset.open==='true')initiallyOpen.push(card);
    card.albumSetOpen=function(value,tab){
      if(value)show(card,tab);
      else if(active?.card===card)restore();
      else originalOpen(false);
    };
  }
  // The older compact-grid code registered a click directly on each button.
  // Capture the click first, routing it into the dedicated detail view.
  section.addEventListener('click',event=>{
    const preview=event.target.closest('.album-card-grid > .album-card > .album-card-preview');
    if(!preview || !grid.contains(preview))return;
    const card=preview.closest('.album-card');
    if(!card || !records.has(card.id))return;
    event.preventDefault();
    event.stopPropagation();
    show(card);
  },true);

  dismiss.addEventListener('click',restore);
  dialog.addEventListener('cancel',event=>{event.preventDefault();restore()});
  dialog.addEventListener('click',event=>{
    if(event.target===dialog){restore();return;}
    // The original content has its own bottom "close card" button.
    // Stop its former inline expansion handler before it runs.
    if(event.target.closest('.album-card-close')){
      event.preventDefault();
      event.stopPropagation();
      restore();
    }
  },true);
  dialog.addEventListener('click',event=>{
    if(event.target.closest('#eyalComicsLink,.comic-section-link button,a[href="#comics"]')){
      window.setTimeout(()=>{if(active)restore()},0);
    }
  });
  document.querySelectorAll('nav [data-tab]').forEach(button=>{
    button.addEventListener('click',()=>{
      if(active)restore();
    },true);
  });
  // A directly linked character is already open after album-compact initializes.
  const first=initiallyOpen[0];
  if(first)show(first);
})();
