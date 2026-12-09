// Dashboard interactions: size/colour rows, image upload.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const testBtn = $('[data-test-notify]');
  if (testBtn) {
    testBtn.addEventListener('click', async () => {
      const out = testBtn.parentElement.querySelector('[data-test-result]');
      out.textContent = '...';
      try {
        const res = await fetch('/admin/notifications/test', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ csrf: testBtn.dataset.csrf }),
        });
        const json = await res.json();
        out.textContent = json.results.map((r) => r.channel + ': ' + (r.ok ? 'ok' : (r.error || 'fail'))).join(' · ');
      } catch (e) { out.textContent = e.message; }
    });
  }

  const form = $('[data-product-form]');
  if (!form) return;

  const csrf = $('input[name="csrf"]', form)?.value || '';

  // remove a size / colour row
  form.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-row]');
    if (btn) {
      const row = btn.closest('.size-row, .color-row');
      if (row) row.remove();
    }
    const rmImg = e.target.closest('[data-remove-image]');
    if (rmImg) {
      const row = rmImg.closest('.img-row');
      if (row) row.remove();
    }
    const mv = e.target.closest('[data-move-image]');
    if (mv) {
      const row = mv.closest('.img-row');
      const up = mv.dataset.moveImage === 'up';
      const sib = up ? row.previousElementSibling : row.nextElementSibling;
      if (sib) {
        if (up) row.parentNode.insertBefore(row, sib);
        else row.parentNode.insertBefore(sib, row);
      }
    }
  });

  // add size
  const addSize = $('[data-add-size]', form);
  if (addSize) {
    addSize.addEventListener('click', () => {
      const box = $('[data-sizes]', form);
      const row = document.createElement('div');
      row.className = 'size-row';
      row.innerHTML = `<input name="size" placeholder="M"><input name="stock" type="number" min="0" step="1" placeholder="0" value="0"><button type="button" class="link-btn" data-remove-row>×</button>`;
      box.appendChild(row);
      row.querySelector('input').focus();
    });
  }

  // add colour
  const addColor = $('[data-add-color]', form);
  if (addColor) {
    addColor.addEventListener('click', () => {
      const box = $('[data-colors]', form);
      const row = document.createElement('div');
      row.className = 'color-row';
      row.innerHTML = `<input name="color_ar" placeholder="أسود"><input name="color_en" placeholder="Black"><input name="color_hex" type="color" value="#111111"><button type="button" class="link-btn" data-remove-row>×</button>`;
      box.appendChild(row);
    });
  }

  // image upload
  const fileInput = $('[data-upload]', form);
  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const files = [...fileInput.files];
      const list = $('[data-images]', form);
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await new Promise((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.readAsDataURL(file);
        });
        try {
          const res = await fetch('/admin/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ csrf, dataUrl }),
          });
          const json = await res.json();
          if (!json.ok) { alert('Upload failed: ' + (json.error || 'unknown')); continue; }
          const row = document.createElement('div');
          row.className = 'img-row';
          row.innerHTML = `<img src="${json.url}" alt=""><span class="muted small" dir="ltr">${json.url}</span><span class="img-move"><button type="button" data-move-image="up" aria-label="up">↑</button><button type="button" data-move-image="down" aria-label="down">↓</button></span><button type="button" class="link-btn" data-remove-image>×</button>`;
          const hidden = document.createElement('input');
          hidden.type = 'hidden';
          hidden.name = 'image';
          hidden.value = json.url;
          row.insertBefore(hidden, row.lastElementChild);
          list.appendChild(row);
        } catch (err) {
          alert('Upload failed: ' + err.message);
        }
      }
      fileInput.value = '';
    });
  }
})();
