(function(){
  if(window.KN_Turnstile)return;
  const SITE_KEY="0x4AAAAAAGThYpCOsoizh7Te";
  let apiPromise=null;
  const states=new WeakMap();
  const style=document.createElement("style");
  style.textContent=".kn-turnstile-widget{display:flex;justify-content:center;align-items:center;min-height:65px;margin:14px 0;width:100%;overflow:visible}.kn-chat-turnstile{box-sizing:border-box;max-height:100px;padding:4px 0 8px;opacity:1;filter:blur(0);transform:translateY(0) scale(1);transition:opacity .9s ease,filter .9s ease,transform .9s ease,max-height .9s ease,min-height .9s ease,margin .9s ease,padding .9s ease}.kn-chat-turnstile.kn-verified{opacity:0;filter:blur(7px);transform:translateY(-12px) scale(.96);max-height:0;min-height:0;margin-top:0;margin-bottom:0;padding-top:0;padding-bottom:0;overflow:hidden;pointer-events:none}";
  document.head.appendChild(style);
  function loadApi(){
    if(window.turnstile)return Promise.resolve();
    if(apiPromise)return apiPromise;
    apiPromise=new Promise((resolve,reject)=>{
      let script=document.querySelector('script[data-kn-turnstile-api]');
      const loaded=()=>window.turnstile?resolve():reject(new Error("Turnstile failed to initialise."));
      const failed=()=>reject(new Error("Turnstile could not load. Please refresh and try again."));
      if(!script){
        script=document.createElement("script");
        script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async=true;script.defer=true;script.dataset.knTurnstileApi="1";
        script.addEventListener("load",loaded,{once:true});
        script.addEventListener("error",failed,{once:true});
        document.head.appendChild(script);
      }else{
        script.addEventListener("load",loaded,{once:true});
        script.addEventListener("error",failed,{once:true});
        if(window.turnstile)resolve();
      }
    });
    return apiPromise;
  }
  async function render(container,action){
    if(!container)return null;
    let state=states.get(container);
    if(state?.id!==undefined)return state.id;
    state={id:undefined,token:"",waiters:[],action};states.set(container,state);
    try{
      await loadApi();
      if(state.id!==undefined)return state.id;
      state.id=window.turnstile.render(container,{
        sitekey:SITE_KEY,theme:"dark",appearance:"always",action,
        callback(token){state.token=token;container.dataset.token=token;state.waiters.splice(0).forEach(waiter=>waiter.resolve(token));if(container.id==="knChatTurnstile")requestAnimationFrame(()=>container.classList.add("kn-verified"));},
        "expired-callback"(){state.token="";state.consumed=false;delete container.dataset.token;container.classList.remove("kn-verified");state.waiters.splice(0).forEach(waiter=>waiter.reject(new Error("Security verification expired. Please try again.")));},
        "error-callback"(){state.token="";state.consumed=false;delete container.dataset.token;container.classList.remove("kn-verified");state.waiters.splice(0).forEach(waiter=>waiter.reject(new Error("Security verification failed to load. Please refresh and try again.")));}
      });
      return state.id;
    }catch(error){states.delete(container);throw error;}
  }
  function attachForm(form){
    if(!form||form.dataset.knTurnstileAttached==="1")return;
    const action=form.id==="knWorkshopPaymentForm"?"workshop_checkout":"checkout";
    const widget=document.createElement("div");
    widget.className="kn-turnstile-widget";
    widget.setAttribute("aria-label","Security verification");
    const submit=form.querySelector('button[type="submit"]');
    if(submit)form.insertBefore(widget,submit);else form.appendChild(widget);
    form.dataset.knTurnstileAttached="1";
    form.__knTurnstileWidget=widget;
    if("IntersectionObserver"in window){
      const observer=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();render(widget,action).catch(()=>{});}
      },{threshold:0.05});
      observer.observe(widget);
    }else render(widget,action).catch(()=>{});
  }
  function scan(root){
    if(root?.matches?.("form#knCheckoutForm,form#knWorkshopPaymentForm,form#knDualStreamPaymentForm"))attachForm(root);
    root?.querySelectorAll?.("form#knCheckoutForm,form#knWorkshopPaymentForm,form#knDualStreamPaymentForm").forEach(attachForm);
  }
  function getToken(form){
    const widget=form?.__knTurnstileWidget;
    if(!widget)return "";
    const state=states.get(widget);
    if(!state?.id||!window.turnstile)return "";
    try{return window.turnstile.getResponse(state.id)||"";}catch{return "";}
  }
  async function prepare(container,action){
    const id=await render(container,action);
    const state=states.get(container);
    if(state?.id!==undefined){
      state.token="";
      state.consumed=false;
      delete container.dataset.token;
      container.classList.remove("kn-verified");
      try{window.turnstile.reset(id);}catch(error){throw new Error("Turnstile could not be refreshed. Please try again.");}
    }
    return id;
  }
  function consumeToken(container,token){
    const state=states.get(container);
    if(!state||!token||state.token!==token)return false;
    state.token="";
    state.consumed=true;
    delete container.dataset.token;
    return true;
  }
  async function waitForToken(container,action){
    await render(container,action);
    const state=states.get(container);
    if(state?.token)return state.token;
    return new Promise((resolve,reject)=>{
      state.waiters.push({resolve,reject});
      container.scrollIntoView?.({block:"nearest",behavior:"smooth"});
    });
  }
  window.KN_Turnstile={render,getToken,waitForToken,prepare,consumeToken,scan};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>scan(document),{once:true});else scan(document);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)scan(node);}))).observe(document.documentElement,{childList:true,subtree:true});
})();