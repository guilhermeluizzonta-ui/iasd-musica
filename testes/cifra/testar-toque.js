// Criar cifra no navegador de verdade: toque e arrastar, tablet e celular, com capturas opcionais.
// Uso: npm run build:web (na raiz) · cd www && python3 -m http.server 8765 · node testar-toque.js [pasta das capturas]
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8765', pasta = process.argv[2];
let bad = 0; const chk = (n, c, i) => { if (!c) bad++; console.log((c ? 'OK    ' : 'FALHA ') + n + (i !== undefined && !c ? ' → ' + JSON.stringify(i) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  for (const [nome, w, h] of [['tablet', 1000, 1400], ['celular', 360, 760]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 2 }), pg = await ctx.newPage();
    await pg.route('https://script.google.com/**', r => r.abort());
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    const foto = async (n) => { if (pasta) await pg.screenshot({ path: `${pasta}/${nome}-${n}.png` }); };
    await pg.goto(URL + '/index.html'); await pg.waitForTimeout(300);
    await pg.evaluate(() => { db.user = { name: 'Teste', email: 'eu@x' }; db.acesso = { estado: 'aprovado', em: Date.now() }; db.role = 'editor'; db.tourDone = Date.now(); save(); enterApp(); go('cifras'); });
    await pg.click('#fab'); await pg.waitForTimeout(250); await foto('1-mais'); await pg.click('#fab-create');
    await pg.fill('#cc-f-title', 'Minha música'); await pg.click('[data-f-key="7"]'); await foto('2-ficha'); await pg.click('[data-f="ok"]');
    const tas = pg.locator('textarea.cc-lyr');
    await tas.nth(0).fill('Senhor meu Deus, quando eu maravilhado\nContemplo a tua imensa criação'); await tas.nth(1).fill('Então minh\'alma canta a ti, Senhor');
    await foto('3-letra'); await pg.click('#cc-m-chd'); await pg.waitForTimeout(200);
    chk(nome + ': letra em 2 partes e paleta de G', await pg.evaluate(() => !$('cc-palette').hidden && !!document.querySelector('#cc-pal [data-ch="Em"]')));
    // arrastar com o dedo: paleta → sílaba "meu"
    const cdp = await ctx.newCDPSession(pg);
    const meio = async (sel) => { const r = await pg.locator(sel).first().boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const arrasta = async (de, para) => {
      const t = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
      await t('touchStart', de); await t('touchMove', { x: de.x, y: de.y - 20 });
      for (let i = 1; i <= 8; i++) await t('touchMove', { x: de.x + (para.x - de.x) * i / 8, y: de.y - 20 + (para.y - de.y + 20) * i / 8 });
      if (pasta && !arrasta.f) { arrasta.f = 1; await foto('4-arrastando'); }
      await t('touchEnd'); await pg.waitForTimeout(100);
    };
    await pg.evaluate(() => window.scrollTo(0, 0));
    const alvo = await meio('#cc-doc .cc-ch[data-s="1"][data-i="7"]');
    await arrasta(await meio('#cc-pal [data-ch="C"]'), alvo);
    const onde = await pg.evaluate(() => CC.st.song.sections[1].chords);
    chk(nome + ': arrastar com o dedo põe o acorde perto da sílaba', onde.length === 1 && onde[0].ch === 'C' && Math.abs(onde[0].at - 7) <= 2, onde);
    await pg.tap('#cc-pal [data-ch="G"]'); await pg.tap('#cc-doc .cc-ch[data-s="1"][data-i="0"]'); await pg.tap('#cc-doc .cc-islot');
    chk(nome + ': tocar no acorde e na sílaba', await pg.evaluate(() => CC.st.song.sections[1].chords[0].ch === 'G' && CC.st.song.sections[0].chords[0] === 'G'));
    await pg.tap('#cc-pal [data-ch="G"]'); await foto('5-acordes');
    const vis = await pg.evaluate(() => { const r = $('cc-save').getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && document.documentElement.scrollWidth <= innerWidth; });
    chk(nome + ': Salvar visível, sem rolagem para o lado', vis);
    await pg.click('#cc-save'); await pg.waitForTimeout(300); await foto('6-salva');
    chk(nome + ': salvou e abriu a cifra', await pg.evaluate(() => route.name === 'cifra' && songById(route.id).dono === 'eu@x' && /\[C\]/.test(songById(route.id).text)));
    await pg.reload(); await pg.waitForTimeout(400);
    chk(nome + ': continua lá depois de fechar o app', await pg.evaluate(() => activeSongs().some(s => s.title === 'Minha música')));
    chk(nome + ': sem erros', !errs.length, errs); await ctx.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
