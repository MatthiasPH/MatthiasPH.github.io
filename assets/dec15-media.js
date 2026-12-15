/* December 15 media: show only files available on the deployed site. */
document.querySelectorAll('[data-dec15-media]').forEach(async figure => {
  const src = figure.dataset.dec15Media;
  const caption = figure.querySelector('figcaption');
  const reveal = () => {
    figure.hidden = false;
    figure.style.removeProperty('display');
    const gallery = figure.closest('[data-dec15-gallery]');
    if (gallery) { gallery.hidden = false; gallery.style.removeProperty('display'); }
  };
  if (figure.dataset.kind === 'video') {
    try {
      const response = await fetch(src, {method: 'HEAD'});
      if (!response.ok || !/video\//i.test(response.headers.get('content-type') || '')) return;
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.src = src;
      video.setAttribute('aria-label', caption.textContent);
      video.style.cssText = 'width:100%;height:auto;aspect-ratio:9/16;max-height:520px;object-fit:contain;background:#111';
      figure.prepend(video);
      reveal();
    } catch (_) {}
  } else {
    const img = new Image();
    img.alt = figure.dataset.alt || caption.textContent;
    img.decoding = 'async';
    img.style.cssText = 'width:100%;height:auto;aspect-ratio:3/4;object-fit:contain;background:#111';
    img.onload = () => { figure.prepend(img); reveal(); };
    img.src = src;
  }
});
