const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');

const origin = 'http://127.0.0.1:5175';
const widths = [360, 390, 768, 1024, 1440, 1920];
const output = path.resolve(process.argv[2] ?? 'docs/qa/premium-final-evidence');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(check, label) {
  for (let i = 0; i < 160; i++) {
    const result = await check();
    if (result) return result;
    await delay(75);
  }
  throw new Error('Tiempo agotado: ' + label);
}

async function audit(chromeDir) {
  const portFile = await waitFor(
    () => fs.readFile(path.join(chromeDir, 'DevToolsActivePort'), 'utf8').catch(() => null),
    'Chrome DevTools',
  );
  const cdpOrigin = 'http://127.0.0.1:' + portFile.split(/\r?\n/)[0];
  const pages = await (await fetch(cdpOrigin + '/json/list')).json();
  const page = pages.find(({ type }) => type === 'page');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map();
  const jsExceptions = new Set();
  const external = new Set();
  const statusByUrl = new Map();
  const findings = [];
  const records = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') jsExceptions.add(message.params.exceptionDetails.text);
    if (message.method === 'Network.requestWillBeSent') {
      const url = new URL(message.params.request.url);
      if (url.protocol.startsWith('http') && url.origin !== origin) external.add(url.origin);
    }
    if (message.method === 'Network.responseReceived') statusByUrl.set(message.params.response.url, message.params.response.status);
    const call = pending.get(message.id);
    if (!call) return;
    pending.delete(message.id);
    if (message.error) call.reject(new Error(message.error.message));
    else call.resolve(message.result);
  };
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function browser(fn, ...args) {
    const call = await send('Runtime.evaluate', {
      expression: '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')',
      awaitPromise: true, returnByValue: true,
    });
    if (call.exceptionDetails) throw new Error(call.exceptionDetails.exception?.description ?? call.exceptionDetails.text);
    return call.result.value;
  }

  const exists = (selector) => browser((s) => !!document.querySelector(s), selector);
  const has = (value) => browser((s) => document.body.innerText.includes(s), value);
  const textButton = (label, root = 'body') => browser((target, scope) => {
    const node = [...(document.querySelector(scope)?.querySelectorAll('button, a') ?? [])].find(
      (element) => element.getClientRects().length > 0 && !element.disabled &&
        (element.textContent.trim() === target || element.getAttribute('aria-label') === target),
    );

    if (!node) return false;
    node.scrollIntoView({block:'center',inline:'nearest'});
    const rect = node.getBoundingClientRect();
    return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
  }, label, root);
  async function click(label, root) {
    const point = await waitFor(() => textButton(label, root), label);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
  }
  const keyboard = async (key, keyCode) => {
    for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: keyCode });
  };
  async function fill(selector, value) {
    await waitFor(() => browser((s) => {
      const target = document.querySelector(s);
      if (!target) return false;
      target.focus();
      target.select();
      return true;
    }, selector), selector);
    await send('Input.insertText', { text: value });
  }
  async function select(selector, value) {
    await waitFor(() => browser((s, v) => {
      const node = document.querySelector(s);
      if (!node || node.disabled || ![...node.options].some((option) => option.value === v)) return false;
      node.value = v;
      node.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }, selector, value), selector + ' opción');
  }
  async function viewport(width, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: width < 500 ? 900 : 1000, deviceScaleFactor: 1, mobile });
  }
  async function go(route, ready = 'main h1') {
    await send('Page.navigate', { url: origin + route });
    await waitFor(() => browser((url, s) => location.pathname + location.search === url &&
      document.readyState === 'complete' && !!document.querySelector(s), route, ready), route);
  }
  async function screenshot(name) {
    const image = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, fromSurface: true });
    await fs.writeFile(path.join(output, name + '.jpg'), Buffer.from(image.data, 'base64'));
  }
  async function captureSection(name, selector) {
    await waitFor(() => exists(selector), selector);
    await browser((s) => document.querySelector(s).scrollIntoView({ block: 'start' }), selector);
    await delay(90);
    await screenshot(name);
  }
  async function login(email, password, route) {
    await go('/login');
    await fill('#login-email', email);
    await fill('#login-password', password);
    await click('Iniciar sesión', 'main form');
    await waitFor(() => browser((url) => location.pathname === url && !!document.querySelector('main h1'), route), 'entrar a ' + route);
    const cookies = (await send('Storage.getCookies')).cookies.filter((cookie) => ['127.0.0.1','localhost'].includes(cookie.domain));
    assert.ok(cookies.some((cookie) => cookie.httpOnly), 'Sesión HttpOnly');
    return cookies;
  }
  async function useSession(cookies) {
    await send('Storage.clearCookies');
    for (const { name, value, httpOnly, secure, sameSite } of cookies) {
      await send('Network.setCookie', { url: origin, name, value, httpOnly, secure, sameSite });
    }
  }

  async function inspect(id, route, ready) {
    for (const width of widths) {
      await viewport(width);
      await go(route, ready);
      const result = await browser(async () => {
        const main = document.querySelector('main') ?? document.body;
        const images = [...document.images].filter((image) => image.getClientRects().length);
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map((image) => image.decode().catch(() => null)));
        const visible = (node) => !!node.getClientRects().length && getComputedStyle(node).visibility !== 'hidden';
        const candidates = [...main.querySelectorAll('button, a[href], input:not([type=hidden]), textarea, select')].filter((node) => visible(node) && !node.closest('[aria-hidden="true"], [inert]'));
        const unlabelled = candidates.filter((node) => !(
          node.getAttribute('aria-label')?.trim() || node.getAttribute('aria-labelledby') ||
          node.labels?.length || node.textContent?.trim() || node.getAttribute('title')
        ));
        const controls = candidates.filter((node) => !node.closest('.market-chips, .overflow-x-auto'));
        const width = document.documentElement.clientWidth;
        const dock = document.querySelector('.workbench-dock');
        let bottomActionVisible = true;
        if (dock && visible(dock)) {
          window.scrollTo(0, document.documentElement.scrollHeight);
          const last = controls.at(-1);
          if (last) bottomActionVisible = last.getBoundingClientRect().bottom <= dock.getBoundingClientRect().top + 1;
          window.scrollTo(0, 0);
        }
        const labels = [...main.querySelectorAll('[id]')].filter(visible);
        return {
          h1: main.querySelectorAll('h1').length,
          overflow: document.documentElement.scrollWidth - width,
          controlOverflow: controls.filter((node) => {
            const r = node.getBoundingClientRect();
            return r.right > width + 1 || r.left < -1;
          }).length,
          unlabelled: unlabelled.map((node) => node.tagName + ':' + (node.id || node.className.toString().split(' ')[0])),
          duplicateIds: labels.length - new Set(labels.map((node) => node.id)).size,
          broken: images.filter((image) => !image.naturalWidth).length,
          bottomActionVisible,
          currentDock: dock && visible(dock) ? dock.querySelectorAll('[aria-current=page]').length : null,
        };
      });

      if (width === 390 && ['registro','tecnico-perfil'].includes(id)) {
        const { nodes } = await send('Accessibility.getFullAXTree');
        const controls = nodes.filter((node) => !node.ignored && ['checkbox','switch'].includes(node.role?.value));
        assert.ok(controls.length >= (id === 'registro' ? 1 : 4) && controls.every((node) => node.name?.value?.trim()),
          'Casillas y disponibilidad tienen nombres en el árbol de accesibilidad: ' + id);
      }
      records.push({ id, width, ...result });
      if (result.h1 !== 1 || result.overflow > 1 || result.controlOverflow || result.unlabelled.length ||
          result.duplicateIds || result.broken || !result.bottomActionVisible ||
          (result.currentDock !== null && result.currentDock !== 1)) findings.push({ id, width, ...result });
      if (width === 390 || width === 1440) {
        await browser(() => { window.scrollTo(0, 0); });
        await delay(75);
        await screenshot(id + '-' + width);
      }
    }
    console.log(id + ': ' + widths.length + ' anchos');
  }


  async function capturePublicStates() {
    for (const width of [390, 1440]) {
      await viewport(width);
      await go('/services','.market-geography');
      await captureSection('tecnicos-publicos-' + width,'.market-geography');
      await go('/services?q=term-no-coincide','.premium-empty');
      await captureSection('estado-vacio-' + width,'.premium-empty');
      await go('/login','#login-email');
      await click('Iniciar sesión','main form');
      await waitFor(() => exists('#login-email[aria-invalid="true"]'),'validación de inicio de sesión');
      await screenshot('formulario-invalido-' + width);

      for (const state of ['carga','error']) {
        const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument',{
          source: "(" + ((kind) => {
            const nativeFetch = window.fetch.bind(window);
            window.fetch = (input, options) => {
              const url = typeof input === 'string' ? input : input?.url;
              if (typeof url === 'string' && url.endsWith('/api/v1/categories')) {
                if (kind === 'error') return Promise.reject(new TypeError('Fallo simulado de conexión'));
                return new Promise((resolve) => setTimeout(resolve, 3500)).then(() => nativeFetch(input, options));
              }
              return nativeFetch(input, options);
            };
          }).toString() + ")(" + JSON.stringify(state) + ")",
        });
        try {
          const selector = state === 'carga' ? '.premium-loading' : '.premium-error';
          await go('/',selector);
          await captureSection('estado-' + state + '-' + width,selector);
        } finally {
          await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
        }
      }
    }
  }
  try {
    await send('Page.enable');
    await send('Network.enable');
    await send('Runtime.enable');
    await fs.mkdir(output, { recursive: true });
    if (process.env.FIXGO_VISUAL_STATES_ONLY === '1') {
      await capturePublicStates();
      console.log('Capturas auxiliares de estados listas.');
      return;
    }
    const get = async (route) => {
      const response = await fetch(origin + '/api/v1' + route);
      assert.equal(response.status, 200);
      const value = await response.json();
      return Array.isArray(value) ? value : (value.data ?? value);
    };
    assert.equal((await get('/health')).status, 'ok');
    const [categories, services, technicians] = await Promise.all(['/categories','/services','/technicians'].map(get));
    assert.ok(technicians.every((item) => item.bio?.includes('demostración')), 'Solo perfiles ficticios');
    assert.equal(services.length,12);
    const tech = technicians.find((item) => item.name === 'Sofía Demo Plomería');
    const category = categories.find((item) => item.slug === 'plomeria');
    const service = services.find((item) => item.categoryId === category.id);
    const seed = await fs.readFile('backend/src/scripts/seed.ts','utf8');
    const demoPassword = seed.match(/demoPasswordHash = await hashPassword\('([^']+)'\)/)?.[1];
    assert.ok(demoPassword && tech && service);
    const profile = '/technicians/' + tech.id;

    await inspect('inicio','/','.market-category');
    await inspect('servicios','/services','.market-service');
    await inspect('perfil-publico',profile,'.market-profile-heading h1');
    await inspect('ingreso','/login','#login-email');
    await inspect('registro','/register','#reg-name');
    await inspect('error-404','/ruta-inexistente');
    await viewport(390, true);
    await go('/','.market-category');
    await keyboard('Tab',9);
    assert.equal(await browser(() => document.activeElement.getAttribute('href')), '#main-content');
    assert.equal(await browser(() => getComputedStyle(document.activeElement).outlineStyle), 'solid');
    await click('Abrir menú');
    await keyboard('Escape',27);
    await waitFor(() => browser(() => document.querySelector('#public-mobile-menu').hidden &&
      document.activeElement.classList.contains('market-menu-button')), 'retorno del foco al menú');
    await send('Emulation.setEmulatedMedia',{ features:[{ name:'prefers-reduced-motion',value:'reduce' }] });
    assert.ok(await browser(() => matchMedia('(prefers-reduced-motion: reduce)').matches &&
      getComputedStyle(document.querySelector('.market-category')).transitionDuration.split(',').every((item)=>parseFloat(item)<=0.00001)));
    await send('Emulation.setEmulatedMedia',{ features:[] });

    const client = await login('cliente.demo@example.com', demoPassword, '/client');
    await inspect('cliente-panel','/client','main h1');
    await inspect('cliente-perfil','/client/profile','main h1');
    await inspect('cliente-historial','/client/requests','main h1');
    await inspect('cliente-solicitud','/client/requests/new','#request-service');
    const requestForm = '/client/requests/new?categoryId=' + category.id + '&serviceId=' + service.id;
    const privateAddress = 'Dirección ficticia QA 81, apartamento de muestra';
    await viewport(390);
    await go(requestForm,'#request-service');
    await select('#request-service',service.id);
    await fill('#request-description','Solicitud de prueba visual para revisar una fuga en el lavaplatos.');
    await select('#new-request-department','05');
    await select('#new-request-municipality','05001');
    await fill('#request-address',privateAddress);
    await click('Seleccionar técnico','main [role=radiogroup]');
    await captureSection('cliente-seleccion-390','main [role=radiogroup]');

    await captureSection('cliente-revision-390','.premium-request-checkout');
    await viewport(1440);
    await captureSection('cliente-seleccion-1440','main [role=radiogroup]');
    await captureSection('cliente-revision-1440','.premium-request-checkout');
    await viewport(390);
    await click('Confirmar solicitud','main form');
    await waitFor(() => has('Solicitud registrada correctamente'),'confirmación de solicitud');
    await screenshot('cliente-confirmacion-390');
    await viewport(1440);
    await screenshot('cliente-confirmacion-1440');
    const detail = await browser(() => document.querySelector('main a[href^="/client/requests/"]').getAttribute('href'));
    const id = detail.split('/').at(-1);
    assert.match(id,/^[a-f\d]{24}$/);
    await inspect('cliente-detalle',detail,'.premium-detail-heading h1');
    await send('Page.navigate',{url:origin+'/admin'});

    await waitFor(() => browser(() => location.pathname === '/client' && !!document.querySelector('main [role=alert]')), 'guarda de administrador');
    await viewport(390);
    await screenshot('acceso-restringido-390');
    await viewport(1440);
    await screenshot('acceso-restringido-1440');

    await useSession([]);
    const technician = await login('tecnico.plomeria@example.com',demoPassword,'/technician');
    await inspect('tecnico-panel','/technician','main h1');
    await inspect('tecnico-perfil','/technician/profile','main h1');
    await inspect('tecnico-solicitudes','/technician/requests','main h1');
    const job = '/technician/requests/' + id;
    await inspect('tecnico-detalle',job,'.premium-detail-heading h1');
    await viewport(390);
    await go(job,'.premium-detail-heading h1');
    assert.equal(await has(privateAddress),false,'Dirección protegida antes de aceptar');
    await click('Aceptar solicitud','main');
    await waitFor(() => has(privateAddress),'dirección visible después de aceptar');
    await click('Iniciar trabajo','main');
    await click('Finalizar trabajo','main');
    await waitFor(() => exists('[role=dialog]'),'diálogo finalización');

    await screenshot('tecnico-dialogo-390');
    await viewport(1440);
    await screenshot('tecnico-dialogo-1440');
    await click('Sí, finalizar trabajo','[role=dialog]');
    await waitFor(() => has('Finalizada'),'trabajo cerrado');
    await useSession(client);
    await go(detail,'#review-comment');
    await click('5 estrellas','main');
    await fill('#review-comment','Reseña ficticia del recorrido de aceptación.');

    await captureSection('cliente-calificacion-390','#review-comment');
    await viewport(1440);
    await captureSection('cliente-calificacion-1440','#review-comment');
    await click('Enviar calificación','main');
    await waitFor(async () => !(await exists('#review-comment')), 'calificación guardada');
    await go(profile,'.market-profile-heading h1');
    await waitFor(() => has('Reseña ficticia del recorrido de aceptación.'),'reseña pública');

    await useSession([]);
    assert.ok(process.env.FIXGO_VISUAL_ADMIN_PASSWORD,'Se necesita credencial del administrador de la instancia ficticia');
    await login('admin.premium@example.com',process.env.FIXGO_VISUAL_ADMIN_PASSWORD,'/admin');
    await inspect('admin-inicio','/admin','main h1');
    await inspect('admin-usuarios','/admin/users','main h1');
    await inspect('admin-catalogo','/admin/catalog','main [role=tab]');
    await inspect('admin-solicitudes','/admin/requests','main h1');
    for (const width of [390,1440]) {
      await viewport(width);
      await go('/admin/catalog','[role=tab]');
      await click('Servicios (12)','main');
      await waitFor(() => has('Nuevo servicio'),'pestaña servicios');
      await screenshot('admin-servicios-' + width);
      await click('Nuevo servicio','main');
      await waitFor(() => exists('[role=dialog] #svc-name'),'diálogo de servicio');
      assert.ok(await browser(() => document.querySelector('[role=dialog]').contains(document.activeElement)));
      await screenshot('admin-dialogo-' + width);
      await keyboard('Escape',27);

      await waitFor(async () => !(await exists('[role=dialog]')),'cerrar diálogo');
      await waitFor(() => browser(() => document.activeElement?.textContent.trim() === 'Nuevo servicio'), 'devolución del foco en diálogo');
    }
    await click('Cerrar sesión','.workbench-header');
    await waitFor(() => browser(() => location.pathname === '/login'),'cierre de sesión');
    assert.equal((await browser(async () => (await fetch('/api/v1/me')).status)),401);
    await useSession(technician);
    await go(job,'.premium-detail-heading h1');

    const report = { routes: new Set(records.map((record) => record.id)).size, viewports: widths, records: records.length, findings, jsExceptions: [...jsExceptions], external: [...external] };
    await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report));
    assert.deepEqual(findings, []);
    assert.deepEqual([...jsExceptions], []);

    assert.deepEqual([...external], []);
    assert.equal([...statusByUrl].some(([url]) => url.endsWith('/recommendations')),false);
    console.log('E2E cliente, técnico y administrador aprobados.');
  } finally {
    socket.close();
  }
}

(async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(),'fixgo-premium-chromium-'));
  const chromium = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const processHandle = spawn(chromium, ['--headless=new','--no-first-run','--disable-background-networking','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'], { windowsHide:true, stdio:'ignore' });
  try {
    await audit(temp);
  } finally {
    processHandle.kill();
  }
})().catch((error) => { console.error(error.stack); process.exitCode = 1; });
