const choices={mode:'desktop',tone:'default'};
document.querySelectorAll('button').forEach(button=>button.onclick=()=>{
 const [key,value]=Object.entries(button.dataset)[0];
 choices[key]=value;
 for(const item of button.parentElement.children)item.setAttribute('aria-pressed',item===button);
 const phone=choices.mode==='mobile';
 document.body.classList.toggle('mobile',phone);
 for(const card of document.querySelectorAll('article')){
   const k=card.dataset.key;
   const tone=choices.tone==='default'?(k==='c'?'light':'dark'):choices.tone;
   const src='screenshots/'+k+'-'+tone+(phone?'-mobile':'')+'.png';
   card.querySelector('.shot').href=src;
   card.querySelector('img').src=src;
   card.querySelector('.go').href=k+'.html?theme='+tone;
 }
});
