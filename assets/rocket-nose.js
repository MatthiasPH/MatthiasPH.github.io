(() => {
  const section = document.getElementById('nose-assembly');
  const model = section.querySelector('model-viewer');
  const buttons = section.querySelectorAll('[data-view]');
  const message = section.querySelector('.nose-status');
  const reset = section.querySelector('.nose-reset');
  const views = {
    full: ['14deg 83deg 110%', 'Complete nose cone with a side opening for the camera'],
    electronics: ['27deg 78deg 109%', 'Exposed sled with camera, motion sensor, voltage converter and battery']
  };
  let active = 'full';

  function home() {
    model.cameraOrbit = views[active][0];
    model.cameraTarget = 'auto auto auto';
    model.fieldOfView = '26deg';
    model.jumpCameraToGoal();
  }
  function fallback() {
    message.textContent = '3D unavailable. Download the GLB to view it.';
    message.hidden = false;
    reset.hidden = true;
  }
  const timeout = setTimeout(() => {
    if (!customElements.get('model-viewer')) fallback();
  }, 12000);
  customElements.whenDefined('model-viewer').then(() => clearTimeout(timeout));

  model.addEventListener('error', fallback);
  model.addEventListener('load', () => {
    home();
    message.hidden = true;
    reset.hidden = false;
  });
  if (model.loaded) {
    message.hidden = true;
    reset.hidden = false;
  }
  reset.addEventListener('click', home);
  buttons.forEach(button => button.addEventListener('click', () => {
    if (active === button.dataset.view && model.loaded) return;
    active = button.dataset.view;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    message.hidden = false;
    message.textContent = 'Loading 3D model…';
    reset.hidden = true;
    model.setAttribute('alt', views[active][1]);
    model.setAttribute('camera-orbit', views[active][0]);
    model.setAttribute('src', '../assets/nose-' + active + '.glb');
    if (!customElements.get('model-viewer')) fallback();
  }));
})();
