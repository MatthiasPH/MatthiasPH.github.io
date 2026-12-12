/* Optional December 12 media: preserve existing content until the files are published. */
document.querySelectorAll('[data-dec12-image]').forEach(el => {
  const next = new Image();
  next.onload = () => {
    el.src = next.src;
    if (el.dataset.dec12Alt) el.alt = el.dataset.dec12Alt;
    const cap = el.closest('figure')?.querySelector('figcaption');
    if (cap && el.dataset.dec12Caption) cap.textContent = el.dataset.dec12Caption;
    el.closest('.photo-thumb')?.classList.remove('photo-thumb--cad');
  };
  next.src = el.dataset.dec12Image;
});
document.querySelectorAll('[data-dec12-video]').forEach(async figure => {
  const src = figure.dataset.dec12Video;
  try {
    const response = await fetch(src, {method:'HEAD'});
    if (!response.ok || !/video\//i.test(response.headers.get('content-type') || '')) return;
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.src = src;
    video.setAttribute('aria-label', figure.querySelector('figcaption').textContent);
    video.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:9/16;max-height:520px;object-fit:contain;background:#111';
    figure.prepend(video);
    figure.hidden = false;
    figure.style.removeProperty('display');
    const gallery = figure.closest('[data-dec12-gallery]');
    gallery.hidden = false;
    gallery.style.removeProperty('display');
  } catch (_) { /* Keep unpublished footage hidden. */ }
});
