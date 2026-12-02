(() => {
 const model=document.getElementById('mirage-model'), poster=document.getElementById('mirage-poster'), status=document.getElementById('mirage-status');
 if(!model||!poster||!status)return;
 const asset=new URL('../assets/Mirage_Delta_Canard.glb',document.baseURI);
 const fallback=()=>{model.hidden=true;model.style.display='none';poster.hidden=false;status.textContent='CAD-derived plan view · preliminary design';};
 (async()=>{try{
 const check=await fetch(asset,{method:'HEAD'});if(!check.ok)return;
 status.textContent='Loading 3D model…';
 if(!customElements.get('model-viewer'))await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL('../assets/model-viewer-4.3.1.js',document.baseURI);s.onload=resolve;s.onerror=reject;document.head.append(s);});
 if(!customElements.get('model-viewer'))throw Error('Viewer unavailable');
 model.addEventListener('load',()=>{poster.hidden=true;status.textContent='Drag to rotate · Scroll or pinch to zoom';},{once:true});
 model.addEventListener('error',fallback);model.hidden=false;model.style.display='block';model.src=asset.href;
 }catch{fallback();}})();
})();