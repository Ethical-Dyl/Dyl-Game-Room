'use strict';
window.FaceCrop = (() => {
  function controls() {
    const sliders = [['zoom','Zoom',1,4,1,.05], ['pan-x','Horizontal',0,100,50,1], ['pan-y','Vertical',0,100,50,1]];
    return `<label for="face-file">Choose a photo</label><input id="face-file" type="file" accept="image/*">
      <fieldset id="face-adjust" disabled><legend>Adjust your crop</legend>
      ${sliders.map(([id,label,min,max,value,step]) => `<label>${label}<input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`).join('')}</fieldset>
      <p id="crop-status" role="status">Only the cropped face is saved on the game laptop.</p>`;
  }
  function mount(root, changed) {
    const find = id => root.querySelector('#' + id);
    const file = find('face-file'), canvas = find('crop-face'), adjust = find('face-adjust'), status = find('crop-status');
    let image = null, loading = false, revision = 0;
    function draw() {
      if (!image) return;
      const size = Math.min(image.naturalWidth, image.naturalHeight) / Number(find('zoom').value);
      const x = (image.naturalWidth-size) * Number(find('pan-x').value)/100;
      const y = (image.naturalHeight-size) * Number(find('pan-y').value)/100;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffead0'; ctx.fillRect(0,0,160,160);
      ctx.drawImage(image,x,y,size,size,0,0,160,160);
    }
    function report() { adjust.disabled = loading || !image; canvas.hidden = !image; changed(Boolean(image), loading); }
    file.onchange = async () => {
      const selected = file.files[0];
      if (!selected) return;
      const current = ++revision;
      loading = true; report(); status.textContent = 'Opening photo…';
      try {
        const reader = new FileReader(), next = new Image();
        next.src = await new Promise((resolve,reject) => {
          reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(selected);
        });
        await next.decode();
        if (current !== revision || !root.isConnected) return;
        image = next; find('zoom').value = 1; find('pan-x').value = find('pan-y').value = 50;
        draw(); status.textContent = 'Adjust the crop to center your face.';
      } catch {
        if (current === revision) status.textContent = 'Choose a JPEG, PNG or WebP photo this browser can open.';
      } finally {
        if (current === revision) { loading = false; report(); }
      }
    };
    adjust.oninput = draw;
    return {
      data() {
        if (!image) return null;
        const jpeg = canvas.toDataURL('image/jpeg', .72).split(',')[1];
        return jpeg.length <= 23000 ? jpeg : canvas.toDataURL('image/jpeg', .5).split(',')[1];
      },
      reset() {
        revision++; image = null; loading = false; file.value = ''; report();
        status.textContent = 'Your initials will appear on your player card.';
      }
    };
  }
  return {controls, mount};
})();
