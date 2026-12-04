(function () {
  if (window.__KN_INBOX_WIDGET__) return;
  async function loadChatTurnstile() {
    if (!window.KN_Turnstile) {
      await new Promise((resolve, reject) => {
        let script = document.querySelector('script[data-kn-turnstile-loader]');
        if (window.KN_Turnstile) return resolve();
        if (!script) {
          script = document.createElement("script");
          script.src = "/js/turnstile-widget.js";
          script.async = true;
          script.dataset.knTurnstileLoader = "1";
        }
        script.addEventListener("load", resolve, { once: true });
        script.addEventListener("error", () => reject(new Error("Security verification could not load.")), { once: true });
        if (!script.isConnected) document.head.appendChild(script);
      });
    }
    if (!window.KN_Turnstile) throw new Error("Security verification is unavailable.");
    return window.KN_Turnstile;
  }
  async function getChatTurnstileToken() {
    const api = await loadChatTurnstile();
    const widget = document.getElementById("knChatTurnstile");
    if (!widget) throw new Error("Security verification is unavailable.");
    widget.style.display = "";
    await api.prepare(widget, "chat_start");
    const token = await api.waitForToken(widget, "chat_start");
    api.consumeToken(widget, token);
    return token;
  }
  window.__KN_INBOX_WIDGET__ = true;

  const isMalay = /(^|\/)MS(\/|$)/i.test(location.pathname);
  const copy = isMalay ? {
    launcher:"Live Chat Support", title:"Live Chat Support", status:"Sokongan pelanggan",
    greeting:"Hai! Selamat datang ke KasuhaNET.",
    intro:"Pilih Live Agent untuk bercakap dengan staf atau Assistant untuk bantuan automatik.",
    placeholder:"Taip mesej anda...", send:"Hantar",
    notReady:"Tidak dapat menghantar mesej. Sila cuba semula.", liveConfirm:"Sambungkan anda dengan ejen sokongan?", chatAgent:"Chat dengan ejen", categories:"Pilih kategori sokongan", cancelQueue:"Batal giliran", queued:"Anda berada dalam giliran. Ejen akan menyambung sebentar lagi.", liveHours:"Sokongan ejen: 7:00 pagi hingga 11:00 malam (MYT).",
    close:"Tutup", minimize:"Kecilkan", maximize:"Besarkan", restore:"Pulihkan", menu:"Pilihan", clear:"Kosongkan chat", confirmClear:"Padam semua mesej dalam chat ini?", image:"Gambar", location:"Lokasi", voice:"Suara", recording:"Sedang merakam...", stop:"Henti rakaman", cancel:"Batal"
  } : {
    launcher:"Live Chat Support", title:"Live Chat Support", status:"Customer support",
    greeting:"Hello! Welcome to KasuhaNET.",
    intro:"Choose Live Agent to speak with our team or Assistant for automated help.",
    placeholder:"Type your message...", send:"Send",
    notReady:"Unable to send your message. Please try again.", liveConfirm:"Would you like to connect with a support agent?", chatAgent:"Chat with agent", categories:"Choose a support category", cancelQueue:"Cancel queue", queued:"You are in the queue. An agent will join shortly.", liveHours:"Live-agent support: 7:00 AM to 11:00 PM (MYT).",
    close:"Close", minimize:"Minimize", maximize:"Maximize", restore:"Restore", menu:"Actions", clear:"Clear chat", confirmClear:"Delete all messages in this chat?", image:"Image", location:"Location", voice:"Voice", recording:"Recording...", stop:"Stop recording", cancel:"Cancel"
  };

  const style = document.createElement("style");
  style.id = "kn-inbox-chat-styles";
  style.textContent = `
    #knInboxLauncher{position:fixed;right:22px;bottom:96px;z-index:99990;display:flex;align-items:center;gap:10px;padding:11px 15px;border:1px solid rgba(0,240,255,.55);border-radius:14px;background:linear-gradient(135deg,#071522,#101827);color:#eafcff;font:600 13px/1.2 Inter,Arial,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.42),0 0 18px rgba(0,220,255,.14);cursor:pointer;transition:transform .2s,box-shadow .2s}
    #knInboxLauncher:hover{transform:translateY(-3px);box-shadow:0 10px 32px rgba(0,0,0,.5),0 0 22px rgba(0,220,255,.24)}
    .whatsapp-float,#floating-whatsapp,#whatsapp-float,.floating-whatsapp,.float-whatsapp,a.whatsapp-float{display:none!important;visibility:hidden!important;opacity:0!important;pointer-events:none!important}
    #knInboxLauncher .kn-inbox-dot{width:9px;height:9px;border-radius:50%;background:#19e6c1;box-shadow:0 0 10px #19e6c1}
    #knInboxPanel{position:fixed;right:22px;bottom:158px;z-index:99991;width:min(350px,calc(100vw - 28px));height:440px;max-height:calc(100dvh - 185px);display:none;flex-direction:column;overflow:hidden;border:1px solid rgba(0,225,255,.42);border-radius:16px;background:#080f19;color:#eaf3ff;box-shadow:0 18px 55px rgba(0,0,0,.58),0 0 24px rgba(0,210,255,.12);font-family:Inter,Arial,sans-serif}
    #knInboxPanel.kn-open{display:flex;animation:knInboxIn .2s ease-out}
    @keyframes knInboxIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
    #knInboxPanel .kn-inbox-head{display:flex;align-items:center;gap:10px;padding:13px 14px;background:linear-gradient(110deg,#071d2b,#111b2b);border-bottom:1px solid rgba(0,225,255,.2)}
    #knInboxPanel .kn-inbox-logo{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border:1px solid rgba(0,225,255,.35);border-radius:11px;background:rgba(0,220,255,.1);color:#00eaff;box-shadow:0 0 14px rgba(0,220,255,.12)}
    #knInboxPanel .kn-inbox-logo svg{width:22px;height:22px;display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    #knInboxPanel .kn-inbox-brand{min-width:0;flex:1}
    #knInboxPanel .kn-inbox-title{margin:0;color:#00eaff;font-size:14px;font-weight:800;letter-spacing:.25px}
    #knInboxPanel .kn-inbox-status{display:flex;align-items:center;gap:6px;margin-top:4px;color:#9eafc2;font-size:10px}
    #knInboxPanel .kn-inbox-status:before{content:"";width:6px;height:6px;border-radius:50%;background:#f0b44b}
    #knInboxPanel .kn-inbox-actions{display:flex;gap:5px}
    #knInboxPanel .kn-inbox-actions button{width:29px;height:29px;border:1px solid rgba(255,255,255,.13);border-radius:7px;background:rgba(255,255,255,.05);color:#eaf3ff;font-size:17px;line-height:1;cursor:pointer}
    #knInboxPanel .kn-inbox-actions button:hover{border-color:#00eaff;color:#00eaff}
    #knInboxPanel .kn-inbox-tools{display:flex;gap:7px;padding:8px 11px;border-top:1px solid rgba(0,225,255,.12);background:#0b1420}
    #knInboxPanel .kn-inbox-tools[hidden]{display:none!important}
    #knInboxPanel .kn-inbox-tools button{flex:1;padding:8px 5px;border:1px solid rgba(0,225,255,.22);border-radius:8px;background:#102234;color:#c9f8ff;font:600 10px Inter,Arial,sans-serif;cursor:pointer}
    #knInboxPanel .kn-inbox-tools button:hover{border-color:#00eaff;color:#00eaff}
    #knInboxPanel .kn-inbox-tools .kn-clear{color:#ffb2b2;border-color:rgba(255,100,100,.28)}
    #knInboxPanel .kn-inbox-compose{align-items:center}
    #knInboxPanel .kn-inbox-compose .kn-attach{padding:0;width:34px;height:36px;background:#142638;color:#00eaff;font-size:20px}
    #knInboxPanel .kn-inbox-message img{display:block;max-width:100%;max-height:220px;border-radius:8px}
    #knInboxPanel .kn-inbox-message audio{display:block;max-width:100%;width:220px}
    #knInboxPanel .kn-inbox-message a{color:#62eaff}
    #knInboxPanel .kn-inbox-body{flex:1;overflow:auto;padding:17px 14px;background:radial-gradient(ellipse at top left,rgba(0,210,255,.07),transparent 58%)}
    #knInboxPanel .kn-inbox-welcome{padding:13px;border:1px solid rgba(0,225,255,.17);border-radius:12px;background:rgba(12,27,42,.88)}
    #knInboxPanel .kn-inbox-welcome strong{display:block;margin-bottom:7px;color:#f2fbff;font-size:13px}
    #knInboxPanel .kn-inbox-welcome p{margin:0;color:#aab9ca;font-size:12px;line-height:1.6}
    #knInboxPanel .kn-inbox-id{margin-top:12px;padding:10px 11px;border:1px dashed rgba(0,225,255,.28);border-radius:9px;color:#93a9bb;font-size:11px;text-align:center}
    #knInboxPanel .kn-inbox-id b{display:block;margin-top:4px;color:#00eaff;font-size:13px;letter-spacing:1px}
    #knInboxPanel .kn-inbox-messages{display:flex;flex-direction:column;gap:8px;margin-top:12px}
    #knInboxPanel .kn-inbox-message{max-width:88%;padding:9px 11px;border-radius:11px;background:#142638;color:#eaf3ff;font-size:12px;line-height:1.5;overflow-wrap:anywhere;white-space:pre-wrap}
    #knInboxPanel .kn-inbox-message.kn-mine{align-self:flex-end;background:#063c50;border:1px solid rgba(0,225,255,.22)}
    #knInboxPanel .kn-inbox-message.kn-admin{align-self:flex-start}
    #knInboxPanel .kn-inbox-compose{display:flex;gap:7px;padding:11px;border-top:1px solid rgba(0,225,255,.16);background:#0b1420}
    #knInboxPanel .kn-inbox-compose input{min-width:0;flex:1;padding:10px 11px;border:1px solid rgba(255,255,255,.14);border-radius:9px;outline:none;background:#101e2c;color:#fff;font:12px Inter,Arial,sans-serif}
    #knInboxPanel .kn-inbox-compose input:focus{border-color:#00dff5}
    #knInboxPanel .kn-inbox-compose button{padding:0 13px;border:0;border-radius:9px;background:linear-gradient(135deg,#00d9f5,#087da8);color:#03121b;font-size:11px;font-weight:800;cursor:pointer}
    #knInboxPanel .kn-handoff-card{display:flex;flex-direction:column;gap:8px;min-width:210px;padding:11px;border:1px solid rgba(0,225,255,.24);border-radius:10px;background:#0b1b2a;color:#eaf3ff;font-size:12px}\n    #knInboxPanel .kn-handoff-card button{padding:9px 10px;border:1px solid rgba(0,225,255,.3);border-radius:8px;background:#102d40;color:#dffaff;font:600 11px Inter,Arial,sans-serif;cursor:pointer}\n    #knInboxPanel .kn-handoff-card button:hover{border-color:#00eaff;color:#00eaff}\n    #knInboxPanel .kn-handoff-card .kn-handoff-cancel{border-color:rgba(255,130,130,.35);color:#ffc1c1}
    #knInboxPanel .kn-mode-picker{display:flex;flex-direction:column;gap:10px;margin-top:12px}
    #knInboxPanel .kn-mode-option{display:flex;flex-direction:column;gap:6px;width:100%;padding:13px;border:1px solid rgba(0,225,255,.28);border-radius:11px;background:linear-gradient(135deg,#102234,#0b1724);color:#eaf3ff;text-align:left;cursor:pointer}
    #knInboxPanel .kn-mode-option:hover{border-color:#00eaff;box-shadow:0 0 15px rgba(0,220,255,.12)}
    #knInboxPanel .kn-mode-option strong{font-size:13px;letter-spacing:.3px}
    #knInboxPanel .kn-mode-option span{color:#aab9ca;font-size:11px;line-height:1.45}
    #knInboxPanel .kn-mode-option small{display:inline-flex;align-self:flex-start;gap:5px;padding:4px 7px;border:1px solid rgba(102,239,189,.3);border-radius:6px;color:#66efbd;font-size:9px;font-weight:800;letter-spacing:.4px}
    #knInboxPanel .kn-chat-checkout-card{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;align-self:stretch;width:100%;max-width:100%;padding:13px;border:1px solid rgba(0,225,255,.3);border-radius:12px;background:linear-gradient(145deg,#102638,#0b1724);color:#eaf3ff}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-price{color:#66efbd;font-size:21px;font-weight:850}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-field{display:grid;gap:4px;color:#b9c8d8;font-size:10px}
    #knInboxPanel .kn-chat-checkout-card input[type=text],#knInboxPanel .kn-chat-checkout-card input[type=email],#knInboxPanel .kn-chat-checkout-card input[type=tel]{box-sizing:border-box;width:100%;min-width:0;padding:9px;border:1px solid rgba(255,255,255,.16);border-radius:7px;background:#091521;color:#fff;font:12px Inter,Arial,sans-serif}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-methods{display:grid;gap:7px}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-method{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid rgba(0,225,255,.2);border-radius:8px;background:#0b1b2a;color:#eaf3ff;font-size:11px}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-terms{display:flex;align-items:flex-start;gap:7px;color:#b9c8d8;font-size:10px;line-height:1.45}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-terms input{flex:0 0 auto;margin:1px 0 0}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-submit{width:100%;min-height:40px;border:0;border-radius:8px;background:linear-gradient(135deg,#00d9f5,#087da8);color:#03121b;font-size:11px;font-weight:850;cursor:pointer}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-submit:disabled{opacity:.55;cursor:wait}
    #knInboxPanel .kn-chat-checkout-card .kn-checkout-error{color:#ffb4b4;font-size:10px;line-height:1.4}
    #knInboxPanel .kn-chat-checkout-card .kn-chat-checkout-turnstile{display:none;min-height:65px}

    #knInboxPanel .kn-inbox-note{display:none;margin:0;padding:0 12px 10px;color:#ffc978;background:#0b1420;font-size:10px;line-height:1.4}
    #knInboxPanel.kn-maximized{inset:16px!important;right:16px!important;bottom:16px!important;width:auto!important;height:auto!important;max-height:none!important;border-radius:15px}
    #knInboxPanel.kn-maximized .kn-inbox-body{padding:24px}
    @media(max-width:600px){
      #knInboxLauncher{right:14px;bottom:88px;padding:10px 13px}
      #knInboxPanel{right:10px;bottom:148px;width:calc(100vw - 20px);height:min(480px,calc(100dvh - 170px));max-height:calc(100dvh - 170px)}
      #knInboxPanel.kn-maximized{inset:0!important;border-radius:0}
    }
    @media(prefers-reduced-motion:reduce){#knInboxPanel.kn-open{animation:none}#knInboxLauncher{transition:none}}
  `;
  document.head.appendChild(style);

  // Remove only the floating WhatsApp shortcut; keep normal WhatsApp links elsewhere.
  function hideWhatsAppFloat(){
    document.querySelectorAll('.whatsapp-float,#floating-whatsapp,#whatsapp-float,.floating-whatsapp,.float-whatsapp,a[href*="wa.me"]').forEach(function(node){
      const isKnownFloat = node.matches('.whatsapp-float,#floating-whatsapp,#whatsapp-float,.floating-whatsapp,.float-whatsapp');
      const isFixedWhatsApp = node.tagName === 'A' && getComputedStyle(node).position === 'fixed';
      if(!isKnownFloat && !isFixedWhatsApp) return;
      node.style.setProperty('display','none','important');
      node.style.setProperty('visibility','hidden','important');
      node.setAttribute('aria-hidden','true');
    });
  }
  hideWhatsAppFloat();
  if(document.body){
    new MutationObserver(hideWhatsAppFloat).observe(document.body,{childList:true,subtree:true});
  }

  const launcher = document.createElement("button");
  launcher.id = "knInboxLauncher";
  launcher.type = "button";
  launcher.setAttribute("aria-label", copy.launcher);
  launcher.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8.5Z"/></svg><span>' + copy.launcher + '</span>';

  const panel = document.createElement("section");
  panel.id = "knInboxPanel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", copy.title);
  panel.setAttribute("aria-modal", "false");
  panel.innerHTML = `
    <header class="kn-inbox-head">
      <div class="kn-inbox-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a9 9 0 0 1-.9-4A8.5 8.5 0 0 1 12.5 3H13a8.5 8.5 0 0 1 8 8.5Z"/><path d="M8 10h8M8 14h5"/></svg></div>
      <div class="kn-inbox-brand">
        <h2 class="kn-inbox-title">${copy.title}</h2>
        <div class="kn-inbox-status">${copy.status}</div>
      </div>
      <div class="kn-inbox-actions">
        <button type="button" data-action="menu" aria-label="${copy.menu}" title="${copy.menu}">⋮</button>
        <button type="button" data-action="minimize" aria-label="${copy.minimize}" title="${copy.minimize}">−</button>
        <button type="button" data-action="maximize" aria-label="${copy.maximize}" title="${copy.maximize}">□</button>
        <button type="button" data-action="close" aria-label="${copy.close}" title="${copy.close}">×</button>
      </div>
    </header>
    <div class="kn-inbox-body">
      <div class="kn-inbox-welcome">
        <strong>${copy.greeting}</strong>
        <p>${copy.intro}</p>
      </div>
      <div class="kn-inbox-id">CHAT ID <b id="knInboxChatId">Connecting...</b></div>
      <div class="kn-inbox-messages" id="knInboxMessages" aria-live="polite"></div>
    </div>
    <div id="knChatTurnstile" class="kn-turnstile-widget kn-chat-turnstile" aria-label="Security verification"></div>
    <div class="kn-inbox-tools" hidden><button type="button" data-action="image">＋ ${copy.image}</button><button type="button" data-action="location">⌖ ${copy.location}</button><button type="button" data-action="voice">● ${copy.voice}</button><button type="button" class="kn-clear" data-action="clear">× ${copy.clear}</button></div>
    <form class="kn-inbox-compose">
      <input type="file" accept="image/*" capture="environment" hidden>
      <button type="button" class="kn-attach" aria-label="${copy.menu}">＋</button>
      <input type="text" maxlength="500" placeholder="${copy.placeholder}" aria-label="${copy.placeholder}" autocomplete="off" disabled>
      <button type="submit" disabled>${copy.send}</button>
    </form>
    <p class="kn-inbox-note" role="status">${copy.notReady}</p>
  `;

  document.body.append(launcher, panel);
  const maximizeButton = panel.querySelector('[data-action="maximize"]');
  const note = panel.querySelector(".kn-inbox-note");
  const chatIdNode = panel.querySelector("#knInboxChatId");
  const messagesNode = panel.querySelector("#knInboxMessages");
  const form = panel.querySelector(".kn-inbox-compose");
  const messageInput = form.querySelector('input[type="text"]');
  const sendButton = form.querySelector("button[type=submit]");
  const attachButton=form.querySelector(".kn-attach");
  const fileInput=form.querySelector("input[type=file]");
  const tools=panel.querySelector(".kn-inbox-tools");
  let recorder=null,recordChunks=[];
  const storageKey = "kn_inbox_session_v1";
  let session = null;
  let selectedChatMode = null;
  let pollHandle = null;
  const renderedIds = new Set();
  const handoffStatus=panel.querySelector(".kn-inbox-status");
  let currentHandoffState="IDLE";
  function updateHandoffState(data){
    if(!data)return;
    currentHandoffState=data.handoffState||currentHandoffState;
    if(data.chatMode) selectedChatMode=data.chatMode;
    if(selectedChatMode==="assistant"){
      handoffStatus.textContent="MR.JAY (STAFF) · Auto Reply";
      handoffStatus.style.color="#66efbd";
      return;
    }
    const labels={
      IDLE:"LIVE AGENT",
      WAITING_CONFIRM:copy.liveConfirm,
      IN_QUEUE:copy.queued,
      CHATTING:isMalay?"Sedang berbual dengan ejen":"Connected to a support agent"
    };
    handoffStatus.textContent=labels[currentHandoffState]||copy.status;
    handoffStatus.style.color=currentHandoffState==="CHATTING"?"#66efbd":currentHandoffState==="IN_QUEUE"?"#ffd27a":"#9eafc2";
    panel.querySelectorAll(".kn-handoff-confirm button").forEach(button=>{button.disabled=currentHandoffState!=="WAITING_CONFIRM";});
    panel.querySelectorAll(".kn-handoff-cancel").forEach(button=>{button.hidden=currentHandoffState!=="IN_QUEUE";});
    panel.querySelectorAll(".kn-queue-label").forEach(label=>{
      label.textContent=currentHandoffState==="CHATTING"?(isMalay?"Ejen sokongan telah menyertai chat.":"A support agent has joined the chat."):currentHandoffState==="IDLE"?(isMalay?"Giliran live agent telah tamat.":"The live-agent queue has ended."):copy.queued;
    });
  }
  async function handoffAction(action,category){
    if(!session)return;
    try{
      const response=await fetch("/api/chat/messages",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.sessionToken},body:JSON.stringify({chatId:session.chatId,handoffAction:action,...(category?{category}:{})})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||copy.notReady);
      updateHandoffState(data);
      await pollMessages();
      note.style.display="none";
    }catch(error){note.textContent=error.message||copy.notReady;note.style.display="block";}
  }
  function renderHandoffCard(item,kind){
    const bubble=document.createElement("div");
    bubble.className="kn-inbox-message kn-admin";
    const card=document.createElement("div");card.className="kn-handoff-card";
    if(kind==="confirm"){
      card.classList.add("kn-handoff-confirm");
      const intro=document.createElement("strong");intro.textContent=copy.liveConfirm;card.appendChild(intro);
      const connect=document.createElement("button");connect.type="button";connect.textContent=copy.chatAgent;
      connect.addEventListener("click",()=>{
        card.replaceChildren();
        const heading=document.createElement("strong");heading.textContent=copy.categories;card.appendChild(heading);
        const categories=isMalay?[
          ["Orders","Pesanan"],["Payment & Billing","Pembayaran & Bil"],["Website Support","Sokongan Website"],["Technical Issues","Masalah Teknikal"],["General Enquiry","Pertanyaan Umum"]
        ]:[
          ["Orders","Orders"],["Payment & Billing","Payment & Billing"],["Website Support","Website Support"],["Technical Issues","Technical Issues"],["General Enquiry","General Enquiry"]
        ];
        categories.forEach(([value,label])=>{
          const button=document.createElement("button");button.type="button";button.textContent=label;
          button.addEventListener("click",()=>handoffAction("join",value));card.appendChild(button);
        });
      });
      card.appendChild(connect);
    }else{
      const text=document.createElement("span");text.className="kn-queue-label";text.textContent=copy.queued;card.appendChild(text);
      const cancel=document.createElement("button");cancel.type="button";cancel.className="kn-handoff-cancel";cancel.textContent=copy.cancelQueue;
      cancel.addEventListener("click",()=>handoffAction("cancel"));card.appendChild(cancel);
    }
    bubble.appendChild(card);messagesNode.appendChild(bubble);
    const body=panel.querySelector(".kn-inbox-body");body.scrollTop=body.scrollHeight;
  }

  function showMessage(item){
    if(!item || renderedIds.has(item.id)) return;
    renderedIds.add(item.id);
    if(item.message==="__KN_HANDOFF_CONFIRM__"){renderHandoffCard(item,"confirm");return;}
    if(item.message==="__KN_QUEUE_JOINED__"){renderHandoffCard(item,"queue");return;}
    const bubble=document.createElement("div");
    bubble.className="kn-inbox-message "+(item.sender==="buyer"?"kn-mine":"kn-admin");
    const raw=String(item.message||"");
    let attachment=null;
    try{const parsed=JSON.parse(raw);if(parsed&&["image","voice","location"].includes(parsed.kind))attachment=parsed;}catch{}
    if(attachment?.kind==="image" && typeof attachment.data==="string" && /^data:image\/(jpeg|png|webp);base64,/.test(attachment.data)){
      const image=document.createElement("img");
      image.src=attachment.data;image.alt=isMalay?"Gambar yang dihantar":"Image attachment";image.loading="lazy";
      bubble.appendChild(image);
    }else if(attachment?.kind==="voice" && typeof attachment.data==="string" && /^data:audio\//i.test(attachment.data)){
      const audio=document.createElement("audio");
      audio.controls=true;audio.preload="metadata";audio.src=attachment.data;
      bubble.appendChild(audio);
    }else if(attachment?.kind==="location" && Number.isFinite(attachment.lat) && Number.isFinite(attachment.lng)){
      const link=document.createElement("a");
      link.href="https://www.google.com/maps?q="+encodeURIComponent(attachment.lat+","+attachment.lng);
      link.target="_blank";link.rel="noopener noreferrer";
      link.textContent=isMalay?"Buka lokasi yang dikongsi":"Open shared location";
      bubble.appendChild(link);
    }else{
      bubble.textContent=raw;
    }
    messagesNode.appendChild(bubble);
    const body=panel.querySelector(".kn-inbox-body");
    body.scrollTop=body.scrollHeight;
  }

  function getAssistantCheckoutContext(messages){
    const context={packageId:"",packageName:"",price:"",name:"",email:"",phone:""};
    const list=Array.isArray(messages)?messages:[];
    for(let i=0;i<list.length;i++){
      const item=list[i],raw=String(item?.message||"").trim();
      if(item?.sender==="admin"){
        const recommendation=/recommend(?:ed|ation)?|cadang(?:kan)?|syor(?:kan)?|lebih sesuai|paling sesuai|pilihan terbaik|sesuai untuk keperluan/i.test(raw);
        const mentionsLanding=/Landing\s*Page(?:\s*\/\s*Basic)?|pakej\s+Basic/i.test(raw);
        const mentionsPremium=/Premium\s+Standard/i.test(raw);
        if(recommendation && mentionsLanding && !mentionsPremium){
          context.packageId="landing-page";context.packageName="Landing Page / Basic";context.price="RM299++";
        }else if(recommendation && mentionsPremium && !mentionsLanding){
          context.packageId="premium-standard";context.packageName="Premium Standard";context.price="RM900++";
        }
        if(/(?:your name|name and email|may i have your name|nama anda|nama penuh)/i.test(raw)){
          const next=list[i+1];
          if(next?.sender==="buyer" && !context.name){
            const value=String(next.message||"").trim();
            if(value.length>=2 && value.length<=100 && !/@/.test(value) && !/^[+0-9().\s-]+$/.test(value)) context.name=value;
          }
        }
      }
      if(item?.sender==="buyer"){
        const email=(raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0];
        if(email)context.email=email;
        if(/^[+0-9().\s-]+$/.test(raw)){
          const digits=raw.replace(/\D/g,"");
          if(digits.length>=9&&digits.length<=15)context.phone=raw;
        }
      }
    }
    return context;
  }
  function isBuyerPurchaseConfirmation(messages){
    const list=Array.isArray(messages)?messages:[];
    const buyerIndex=list.map(item=>item?.sender).lastIndexOf("buyer");
    if(buyerIndex<0)return false;
    const raw=String(list[buyerIndex]?.message||"").trim();
    if(!raw||raw.length>240)return false;
    const normalized=raw.toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9\\s']/g," ").replace(/\\s+/g," ").trim();
    if(!normalized)return false;
    if(/\\b(?:tak|tidak|belum|jangan|batal|cancel|no|not yet|maybe|mungkin|nanti|tunggu|hold on|belum pasti|tak jadi|taknak|xnak|x jadi)\\b/.test(normalized))return false;
    if(/\\b(?:berapa|macam mana|bagaimana|kenapa|why|how|what|which|boleh ke|boleh tak|can i|is it|does it)\\b/.test(normalized)||/\\?$/.test(raw))return false;
    const explicitIntent=/^(?:(?:baik|ok|okay|okey|okeh|ya|yes|sure|alright|alrite|k|kk)[\\s]*)?(?:(?:saya\\s+)?(?:nak|nk|mahu|mau|ingin)(?:\\s+(?:beli|bayar|ambil|teruskan|teruskn|proceed|checkout|pakej\\s+(?:ini|ni|tu|itu)|yang\\s+(?:ini|ni|tu|itu)))?|setuju|bersetuju|ambil|ambil\\s+yang\\s+(?:ini|ni|tu|itu)|beli|bayar|teruskan|teruskn|proceed|confirm|confirmed|deal|on|jom|jalan|buatkan|sediakan|go\\s+ahead|let'?s\\s+do\\s+it|i'?m\\s+in|i\\s+want\\s+to\\s+(?:buy|proceed|pay)|i\\s+agree|i\\s+will\\s+take\\s+it|book\\s+it)(?:\\s+(?:ya|lah|la|je|saja|sahaja|sekarang|terus|untuk\\s+saya|pakej\\s+(?:ini|ni|tu|itu)|yang\\s+(?:ini|ni|tu|itu)))?$/i.test(normalized);
    if(explicitIntent)return true;
    const previousAdmin=[...list.slice(0,buyerIndex)].reverse().find(item=>item?.sender==="admin");
    const prompt=String(previousAdmin?.message||"").toLowerCase();
    const asksToProceed=/(?:nak|mahu|ingin|would you like|shall i|should i|ready|bersedia|setuju|proceed|teruskan|sediakan|prepare|create|buatkan).{0,100}(?:bayar|pembayaran|payment|checkout|beli|purchase|order|tempahan|pakej|package)|(?:bayar|pembayaran|payment|checkout|beli|purchase|order|tempahan|pakej|package).{0,100}(?:nak|mahu|ingin|would you like|shall i|should i|ready|bersedia|setuju|proceed|teruskan|sediakan|prepare|create|buatkan)/i.test(prompt);
    if(!asksToProceed)return false;
    return /^(?:ok|okay|okey|okeh|k|kk|ya|ye|yes|yup|y|boleh|blh|bolehlah|baik|baiklah|on|jom|terus|teruskan|setuju|deal|confirm|go|sure|alright|alrite|lets\\s+go|let'?s\\s+go|ok\\s+lah|ok\\s+la|okay\\s+lah|okay\\s+la|boleh\\s+lah|boleh\\s+la|boleh\\s+je|boleh\\s+aja)$/i.test(normalized);
  }
  function renderAssistantCheckout(messages){
    if(selectedChatMode!=="assistant" || messagesNode.querySelector(".kn-chat-checkout-card"))return;
    const lastBuyer=[...(messages||[])].reverse().find(item=>item?.sender==="buyer");
    const isReadyToBuy=isBuyerPurchaseConfirmation(messages);
    if(!lastBuyer || !isReadyToBuy)return;
    const details=getAssistantCheckoutContext(messages);
    if(!details.packageId)return;
    const card=document.createElement("section");card.className="kn-inbox-message kn-admin kn-chat-checkout-card";
    const heading=document.createElement("strong");heading.textContent=isMalay?"Pembayaran Selamat":"Secure Payment";
    const packageName=document.createElement("span");packageName.textContent=details.packageName;
    const price=document.createElement("strong");price.className="kn-checkout-price";price.textContent=details.price;
    const noteText=document.createElement("span");noteText.style.cssText="color:#aab9ca;font-size:10px;line-height:1.45";noteText.textContent=isMalay?"Harga pakej asas. Keperluan tambahan akan disebut harga secara berasingan.":"Base package price. Additional requirements will be quoted separately.";
    card.append(heading,packageName,price,noteText);
    const checkoutDetails=document.createElement("div");
    checkoutDetails.className="kn-checkout-details";
    checkoutDetails.style.display="none";
    let checkoutExpanded=false;
    function field(labelText,value,type,autocomplete){
      const wrap=document.createElement("label");wrap.className="kn-checkout-field";
      const label=document.createElement("span");label.textContent=labelText;
      const input=document.createElement("input");input.type=type;input.value=value||"";input.autocomplete=autocomplete;input.required=true;
      if(type==="text")input.maxLength=100;
      if(type==="email")input.maxLength=254;
      if(type==="tel"){input.maxLength=25;input.inputMode="tel";}
      wrap.append(label,input);checkoutDetails.appendChild(wrap);return input;
    }
    const nameInput=field(isMalay?"Nama penuh":"Full name",details.name,"text","name");
    const emailInput=field("Email",details.email,"email","email");
    const phoneInput=field(isMalay?"Nombor telefon":"Phone number",details.phone,"tel","tel");
    const methodHeading=document.createElement("strong");methodHeading.style.cssText="font-size:10px;letter-spacing:.5px";methodHeading.textContent=isMalay?"KAEDAH PEMBAYARAN":"PAYMENT METHOD";
    const methods=document.createElement("div");methods.className="kn-checkout-methods";
    let selectedMethod="stripe";
    [["stripe","STRIPE","Debit / credit card"],["toyyibpay","TOYYIBPAY","FPX · Card · DuitNow QR (if active)"]].forEach(([value,title,description])=>{
      const label=document.createElement("label");label.className="kn-checkout-method";
      const radio=document.createElement("input");radio.type="radio";radio.name="knChatPaymentMethod";radio.value=value;radio.checked=value==="stripe";
      radio.addEventListener("change",()=>{selectedMethod=value;});
      const textNode=document.createElement("span");textNode.textContent=title+" · "+description;
      label.append(radio,textNode);methods.appendChild(label);
    });
    checkoutDetails.append(methodHeading,methods);
    const terms=document.createElement("label");terms.className="kn-checkout-terms";
    const termsInput=document.createElement("input");termsInput.type="checkbox";termsInput.required=true;
    const termsText=document.createElement("span");
    termsText.append(document.createTextNode(isMalay?"Saya telah membaca dan bersetuju dengan Terma & Syarat serta Polisi Privasi. ":"I have read and agree to the Terms & Conditions and Privacy Policy. "));
    const privacy=document.createElement("a");privacy.href="/Privacy-Policy/";privacy.target="_blank";privacy.rel="noopener";privacy.textContent=isMalay?"Polisi Privasi":"Privacy Policy";privacy.style.color="#62eaff";
    termsText.appendChild(privacy);terms.append(termsInput,termsText);checkoutDetails.appendChild(terms);
    const turnstile=document.createElement("div");turnstile.className="kn-turnstile-widget kn-chat-turnstile kn-chat-checkout-turnstile";turnstile.setAttribute("aria-label","Checkout security verification");checkoutDetails.appendChild(turnstile);
    const payButton=document.createElement("button");payButton.type="button";payButton.className="kn-checkout-submit";payButton.textContent=isMalay?"BAYAR SEKARANG":"PAY NOW";card.appendChild(payButton);
    const error=document.createElement("div");error.className="kn-checkout-error";error.setAttribute("role","alert");card.appendChild(error);
    let turnstilePrepared=false;
    payButton.addEventListener("click",async()=>{
      if(!checkoutExpanded){
        checkoutExpanded=true;
        card.insertBefore(checkoutDetails,payButton);
        checkoutDetails.style.display="grid";
        checkoutDetails.style.gap="9px";
        payButton.textContent=isMalay?"SAHKAN & TERUSKAN":"CONFIRM & CONTINUE";
        const body=panel.querySelector(".kn-inbox-body");body.scrollTop=body.scrollHeight;
        return;
      }
      error.textContent="";
      const name=nameInput.value.trim(),email=emailInput.value.trim(),phone=phoneInput.value.trim();
      const digits=phone.replace(/\D/g,"");
      if(name.length<2||! /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/.test(email)||digits.length<9||digits.length>15){
        error.textContent=isMalay?"Sila semak nama, email dan nombor telefon.":"Please check your name, email and phone number.";return;
      }
      if(!termsInput.checked){error.textContent=isMalay?"Sila setujui Terma & Syarat sebelum meneruskan.":"Please accept the Terms & Conditions before continuing.";return;}
      payButton.disabled=true;payButton.textContent=isMalay?"MENYEDIAKAN PEMBAYARAN...":"PREPARING PAYMENT...";
      let api=null;
      try{
        turnstile.style.display="flex";
        api=await loadChatTurnstile();
        if(turnstilePrepared)await api.prepare(turnstile,"checkout");
        else{await api.render(turnstile,"checkout");turnstilePrepared=true;}
        const recaptchaToken=await api.waitForToken(turnstile,"checkout");
        api.consumeToken(turnstile,recaptchaToken);
        turnstile.classList.add("kn-verified");
        const endpoint=selectedMethod==="toyyibpay"?"/api/toyyibpay-create-bill":"/api/create-checkout";
        const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
          packageId:details.packageId,name,email,phone,locale:isMalay?"MS":"EN",
          termsAccepted:true,termsVersion:"2026-11-25",recaptchaToken
        })});
        const result=await response.json();
        if(!response.ok||!result.url)throw new Error(result.error||"Unable to start secure checkout.");
        payButton.textContent=isMalay?"MENGALIH KE PEMBAYARAN...":"REDIRECTING TO PAYMENT...";
        window.location.assign(result.url);
      }catch(err){
        error.textContent=err?.message||"Unable to start secure checkout. Please try again.";
        payButton.disabled=false;payButton.textContent=isMalay?"CUBA LAGI":"TRY PAYMENT AGAIN";
        if(api&&turnstilePrepared){try{await api.prepare(turnstile,"checkout");}catch{}}
      }
    });
    messagesNode.appendChild(card);
    const body=panel.querySelector(".kn-inbox-body");body.scrollTop=body.scrollHeight;
  }

  async function pollMessages(){
    if(!session) return;
    try{
      const response=await fetch("/api/chat/messages?chatId="+encodeURIComponent(session.chatId),{
        headers:{Authorization:"Bearer "+session.sessionToken},cache:"no-store"
      });
      if(response.status===401) return;
      if(!response.ok) return;
      const data=await response.json();
      updateHandoffState(data);
      (data.messages||[]).forEach(showMessage);
      if(data.chatMode==="assistant")renderAssistantCheckout(data.messages||[]);
    }catch{}
  }
  function enableChatControls(){
    messageInput.disabled=false;sendButton.disabled=false;
    tools.hidden=false;
    panel.querySelector("#knChatTurnstile").style.display="none";
    panel.querySelector(".kn-inbox-welcome p").textContent=selectedChatMode==="assistant"
      ? (isMalay?"Anda sedang berbual dengan MR.JAY (STAFF). Balasan automatik diaktifkan.":"You are chatting with MR.JAY (STAFF). Automatic replies are enabled.")
      : (isMalay?"Mesej anda dihantar kepada pasukan Live Agent melalui saluran sokongan.":"Your messages are sent to the Live Agent support team.");
  }
  function renderModePicker(){
    messagesNode.replaceChildren();renderedIds.clear();
    messageInput.disabled=true;sendButton.disabled=true;tools.hidden=true;
    panel.querySelector("#knChatTurnstile").style.display="none";
    chatIdNode.textContent=isMalay?"Belum dipilih":"Not selected";
    const picker=document.createElement("div");picker.className="kn-mode-picker";
    const heading=document.createElement("strong");
    heading.textContent=isMalay?"Pilih jenis perbualan":"Choose a conversation type";
    picker.appendChild(heading);
    const live=document.createElement("button");live.type="button";live.className="kn-mode-option";
    const liveTitle=document.createElement("strong");liveTitle.textContent="LIVE AGENT";
    const liveDesc=document.createElement("span");liveDesc.textContent=isMalay?"Berbual terus dengan staf sokongan KasuhaNET.":"Chat directly with a KasuhaNET support agent.";
    live.append(liveTitle,liveDesc);
    live.addEventListener("click",()=>startChat("live"));
    const assistant=document.createElement("button");assistant.type="button";assistant.className="kn-mode-option";
    const assistantTitle=document.createElement("strong");assistantTitle.textContent="ASSISTANT";
    const assistantDesc=document.createElement("span");assistantDesc.textContent=isMalay?"Bantuan automatik untuk pertanyaan dan maklumat KasuhaNET.":"Automated help for KasuhaNET enquiries and information.";
    const staff=document.createElement("small");staff.textContent="MR.JAY (STAFF)";
    const auto=document.createElement("small");auto.textContent="AUTO REPLY";
    assistant.append(assistantTitle,assistantDesc,staff,auto);
    assistant.addEventListener("click",()=>startChat("assistant"));
    picker.append(live,assistant);messagesNode.appendChild(picker);
  }
  async function startChat(mode){
    if(session)return;
    selectedChatMode=mode;
    note.style.display="none";
    chatIdNode.textContent="Connecting...";
    const buttons=messagesNode.querySelectorAll("button");buttons.forEach(button=>button.disabled=true);
    try{
      const saved=localStorage.getItem(storageKey);
      if(saved){
        const previous=JSON.parse(saved);
        if(previous&&/^KN-[A-F0-9]{10}$/.test(previous.chatId)&&/^[a-f0-9]{64}$/.test(previous.sessionToken)){
          const check=await fetch("/api/chat/messages?chatId="+encodeURIComponent(previous.chatId),{
            headers:{Authorization:"Bearer "+previous.sessionToken},cache:"no-store"
          });
          if(check.ok){
            const oldData=await check.json();
            const previousMode=oldData.chatMode||previous.chatMode||"live";
            if(previousMode===mode){
              session={...previous,chatMode:previousMode};
              localStorage.setItem(storageKey,JSON.stringify(session));
              messagesNode.replaceChildren();renderedIds.clear();
              chatIdNode.textContent=session.chatId;enableChatControls();
              updateHandoffState(oldData);(oldData.messages||[]).forEach(showMessage);
              if(pollHandle)clearInterval(pollHandle);
              pollHandle=setInterval(pollMessages,5000);
              return;
            }
          }else{
            localStorage.removeItem(storageKey);
          }
        }else{
          localStorage.removeItem(storageKey);
        }
      }
      const recaptchaToken=await getChatTurnstileToken();
      const response=await fetch("/api/chat/start",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({recaptchaToken,chatMode:mode})});
      const data=await response.json();
      if(!response.ok||!data.chatId||!data.sessionToken)throw new Error(data.error||"Chat setup failed");
      session={chatId:data.chatId,sessionToken:data.sessionToken,chatMode:data.chatMode||mode};
      localStorage.setItem(storageKey,JSON.stringify(session));
      chatIdNode.textContent=session.chatId;
      enableChatControls();messagesNode.replaceChildren();renderedIds.clear();
      updateHandoffState({chatMode:session.chatMode,handoffState:"IDLE"});
      await pollMessages();
      if(pollHandle)clearInterval(pollHandle);
      pollHandle=setInterval(pollMessages,5000);
    }catch(error){
      selectedChatMode=null;
      renderModePicker();
      note.textContent=error.message||copy.notReady;note.style.display="block";
    }
  }
  async function connectChat(){
    if(session)return;
    renderModePicker();
  }
  function openPanel(){panel.classList.add("kn-open");launcher.hidden=true;connectChat();}
  function closePanel(){panel.classList.remove("kn-open","kn-maximized");launcher.hidden=false;maximizeButton.textContent="□";maximizeButton.title=copy.maximize;if(pollHandle)clearInterval(pollHandle);pollHandle=null;session=null;selectedChatMode=null;}
  function toggleMaximize(){
    const maximized=panel.classList.toggle("kn-maximized");
    maximizeButton.textContent=maximized?"❐":"□";
    maximizeButton.title=maximized?copy.restore:copy.maximize;
  }
  async function sendPayload(payload){
    if(!session)return;
    sendButton.disabled=true;
    try{
      const response=await fetch("/api/chat/messages",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.sessionToken},body:JSON.stringify({chatId:session.chatId,message:JSON.stringify(payload)})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Send failed");
      await pollMessages();note.style.display="none";
    }catch(error){note.textContent=error.message||copy.notReady;note.style.display="block";}
    finally{sendButton.disabled=false;}
  }
  async function imageAsData(file){
    if(!file||!file.type.startsWith("image/"))return;
    const img=new Image(),url=URL.createObjectURL(file);
    try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url;});
      const scale=Math.min(1,1280/Math.max(img.width,img.height)),canvas=document.createElement("canvas");
      canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      return canvas.toDataURL("image/jpeg",.72);
    }finally{URL.revokeObjectURL(url);}
  }
  launcher.addEventListener("click",openPanel);
  panel.querySelector('[data-action="close"]').addEventListener("click",closePanel);
  panel.querySelector('[data-action="minimize"]').addEventListener("click",closePanel);
  maximizeButton.addEventListener("click",toggleMaximize);
  panel.querySelector('[data-action="menu"]').addEventListener("click",()=>{tools.hidden=!tools.hidden;});
  attachButton.addEventListener("click",()=>{tools.hidden=!tools.hidden;});
  panel.querySelector('[data-action="image"]').addEventListener("click",()=>fileInput.click());
  fileInput.addEventListener("change",async()=>{const file=fileInput.files?.[0];fileInput.value="";if(!file)return;try{const data=await imageAsData(file);if(data)await sendPayload({kind:"image",name:file.name,data});}catch{note.textContent=copy.notReady;note.style.display="block";}});
  panel.querySelector('[data-action="location"]').addEventListener("click",()=>{
    if(!navigator.geolocation){note.textContent=copy.notReady;note.style.display="block";return;}
    navigator.geolocation.getCurrentPosition(pos=>sendPayload({kind:"location",lat:pos.coords.latitude,lng:pos.coords.longitude}),()=>{note.textContent=copy.notReady;note.style.display="block";},{enableHighAccuracy:true,timeout:15000});
  });
  panel.querySelector('[data-action="voice"]').addEventListener("click",async()=>{
    if(recorder&&recorder.state==="recording"){recorder.stop();return;}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){note.textContent=copy.notReady;note.style.display="block";return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});recordChunks=[];
      const preferred=["audio/ogg;codecs=opus","audio/webm;codecs=opus","audio/webm"];
      const mimeType=preferred.find(type=>MediaRecorder.isTypeSupported(type));
      recorder=mimeType?new MediaRecorder(stream,{mimeType}):new MediaRecorder(stream);
      recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data);};
      recorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(recordChunks,{type:recorder.mimeType||"audio/webm"});if(blob.size>850000){note.textContent=copy.notReady;note.style.display="block";return;}const reader=new FileReader();reader.onload=()=>sendPayload({kind:"voice",data:reader.result});reader.readAsDataURL(blob);panel.querySelector('[data-action="voice"]').textContent="● "+copy.voice;};
      recorder.start();panel.querySelector('[data-action="voice"]').textContent="■ "+copy.stop;
    }catch{note.textContent=copy.notReady;note.style.display="block";}
  });
  panel.querySelector('[data-action="clear"]').addEventListener("click",async()=>{
    if(!session||!window.confirm(copy.confirmClear))return;
    try{const response=await fetch("/api/chat/messages",{method:"DELETE",headers:{Authorization:"Bearer "+session.sessionToken,"Content-Type":"application/json"},body:JSON.stringify({chatId:session.chatId})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Clear failed");messagesNode.replaceChildren();renderedIds.clear();tools.hidden=true;note.style.display="none";}catch(error){note.textContent=error.message||copy.notReady;note.style.display="block";}
  });
  form.addEventListener("submit",async function(e){
    e.preventDefault();
    const message=messageInput.value.trim();
    if(!message || !session) return;
    messagesNode.querySelector(".kn-chat-checkout-card")?.remove();
    sendButton.disabled=true;
    try{
      const response=await fetch("/api/chat/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.sessionToken},
        body:JSON.stringify({chatId:session.chatId,message})
      });
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Message failed");
      messageInput.value="";
      await pollMessages();
      note.style.display="none";
    }catch(error){
      note.textContent=error.message||copy.notReady;
      note.style.display="block";
    }finally{sendButton.disabled=false;}
  });
})();