/* A separate prototype: never changes the original story's mode or save. */
var RIVER_GATE_ENTRY=(function(){
  function init(){
    const host=document.getElementById("homeNext");
    if(!host||document.getElementById("riverGateDemoLink"))return;
    const link=document.createElement("a");link.id="riverGateDemoLink";
    link.href="demos/river-gate.html";link.textContent="🐎 第2ストーリー体験版：渡し守の二つの灯";
    link.style.cssText="display:block;margin:8px auto;padding:12px 16px;max-width:420px;box-sizing:border-box;border:1px solid #ad8552;border-radius:6px;background:#1c3035;color:#f8ecd1;text-decoration:none;font-size:13px;line-height:1.6;text-align:center;";
    host.appendChild(link);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
  return {init};
})();
