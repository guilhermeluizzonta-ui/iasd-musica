// Enviar e receber partituras por arquivo: dois aparelhos (dois contextos do navegador) trocando o arquivo .iasd de verdade.
// Uso: npm run build:web; cd www && python3 -m http.server 8765; cd testes/enviar && node testar.js   (SHOTS=pasta guarda as telas)
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'enviar-')), SHOTS = process.env.SHOTS || '';
let ok = 0, falhas = 0; const conf = (c, n) => { if (c) { ok++; console.log('OK   ', n); } else { falhas++; console.log('FALHA', n); } };
const URL0 = 'http://localhost:8765/';
const mus = (id, titulo, extra) => Object.assign({ id, titulo, autor: '', clave: 'sol', tom: 'D', compasso: { num: 4, den: 4 }, unidade: { tipo: 'seminima' },
  itens: [0, 1, 2, 3].map(i => ({ id: 'n' + i, tipo: 'seminima', x: 45 + i * 20, s: i, ss: [i], dir: 'up' })), anot: [{ id: 'a1', l: 0, cor: '#D32F2F', texto: 'forte', x: 50, dy: 30 }] }, extra);
const pdf = (n) => '%PDF-1.4\n' + String(n).repeat(3000) + '\n%%EOF';
(async () => {
  const b = await chromium.launch(), erros = [];
  const aparelho = async (nome, email, role, tela) => {
    const ctx = await b.newContext({ viewport: tela, acceptDownloads: true });
    await ctx.route('https://script.google.com/**', r => r.abort());
    const pg = await ctx.newPage(); pg.on('pageerror', e => erros.push(nome + ': ' + e.message));
    await pg.goto(URL0 + 'index.html'); await pg.waitForTimeout(300);
    await pg.evaluate(([nome, email, role]) => { const d = JSON.parse(localStorage.getItem('repertorio.v1') || '{}'); Object.assign(d, { role, user: { name: nome, email }, tourDone: 1, acesso: { estado: 'aprovado', em: Date.now() } });
      window.onbeforeunload = null; window.saveNow = () => {}; localStorage.setItem('repertorio.v1', JSON.stringify(d)); }, [nome, email, role]);
    return pg;
  };
  const abre = async (pg) => { await pg.goto(URL0 + 'index.html'); await pg.waitForTimeout(400); await pg.evaluate(() => go('partituras')); await pg.waitForTimeout(200); };
  const banco = (pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('pauta-mao-livre.v2') || '{"musicas":[]}').musicas);
  const muda = (pg, id, fn) => pg.evaluate(([id, fn]) => { const k = 'pauta-mao-livre.v2', d = JSON.parse(localStorage.getItem(k)); (0, eval)(fn)(d.musicas.find(m => m.id === id)); localStorage.setItem(k, JSON.stringify(d)); syncPautas(); }, [id, fn.toString()]);
  let nArq = 0;
  const envia = async (pg, modo) => { const [d] = await Promise.all([pg.waitForEvent('download'), pg.click(`[data-pac-go="${modo}"]`)]); const f = path.join(dir, `${++nArq}-` + d.suggestedFilename()); await d.saveAs(f); await pg.waitForTimeout(150); return f; };
  const tudo = async (pg, modo) => { await pg.click('#fab'); await pg.click('#fab-enviar'); return envia(pg, modo); };
  const le = async (pg, f) => { await pg.setInputFiles('#pac-file', f); await pg.waitForTimeout(250); return pg.isVisible('#pac-receber') ? pg.textContent('#pac-box') : ''; };
  const recebe = async (pg, f) => { const t = await le(pg, f); await pg.click('#pac-receber'); await pg.waitForTimeout(400); return t; };

  const tab = await aparelho('Gui', 'gui@t.t', 'editor', { width: 1024, height: 768 }), cel = await aparelho('Gui', 'gui@t.t', 'editor', { width: 412, height: 860 }), col = await aparelho('Ana', 'ana@t.t', 'musico', { width: 1024, height: 768 });
  await tab.evaluate((ms) => localStorage.setItem('pauta-mao-livre.v2', JSON.stringify({ musicas: ms, guiaNaoMostrar: true })), [mus('m1', 'Coral'), mus('m2', 'Violino', { dono: 'gui@t.t' })]);
  for (const pg of [tab, cel, col]) await abre(pg);
  await tab.evaluate(async (corpo) => {
    const f = ensureFolder(['Orquestra', 'Cordas']); const m = pautaBanco(); m.musicas[0].pasta = f; localStorage.setItem('pauta-mao-livre.v2', JSON.stringify(m)); db.scores.find(s => s.pautaId === 'm1').folderId = f;
    await idbPut('p1', new Blob([corpo], { type: 'application/pdf' })); db.scores.push({ id: 'p1', title: 'Hino', file: 'hino.pdf', size: corpo.length, pages: 1, folderId: f, songId: null, local: true, mine: true, added: 1 });
    notes['p:p1'] = { s: [{ pg: 1, p: [1, 2, 3, 4], c: '#E53935' }] }; const c = db.scores.find(s => s.catId); notes['p:' + c.id] = { s: [{ pg: 1, p: [9, 9], c: '#000' }] }; saveNotes(); saveNow(); renderPdfList();
  }, pdf(1));

  // 1) Tablet → celular da mesma pessoa
  await tab.click('#fab'); if (SHOTS) await tab.screenshot({ path: SHOTS + '/0-menu.png' }); await tab.click('#fab-enviar'); await tab.waitForTimeout(500);
  conf(await tab.locator('[data-pac]:checked').count() === 3 && /Partituras \(3\)/.test(await tab.textContent('#pac-box')), 'enviar: marca as 2 da Pauta e o PDF importado, sem as do acervo e sem marcar cifras');
  if (SHOTS) await tab.screenshot({ path: SHOTS + '/1-enviar.png' });
  const a1 = await envia(tab, 'meu'); const t1 = await le(cel, a1); await cel.waitForTimeout(500);
  conf(/3 partituras de Gui/.test(t1) && /3 novas/.test(t1) && /com as suas anotações/.test(t1), 'receber: resumo antes de gravar'); conf((await banco(cel)).length === 0, 'nada é gravado antes de confirmar');
  if (SHOTS) await cel.screenshot({ path: SHOTS + '/2-receber.png' });
  await cel.click('#pac-receber'); await cel.waitForTimeout(400);
  let r = await cel.evaluate(async () => ({ sc: db.scores.filter(s => !s.catId).map(s => [s.title, folderLabel(s.folderId)].join('|')).sort(), pdf: await (await idbGet('p1')).text(), nota: !!notes['p:p1'], cat: Object.keys(notes).some(k => k.startsWith('p:cat-')), ed: db.scores.filter(s => s.kind === 'pauta').every(podeEditarPauta) }));
  conf(r.sc.join() === 'Coral|Orquestra › Cordas,Hino|Orquestra › Cordas,Violino|', 'celular: partituras nas mesmas pastas (' + r.sc + ')');
  conf(r.pdf === pdf(1) && r.nota && r.cat, 'celular: PDF inteiro, anotações do PDF e as do acervo'); conf(r.ed && (await banco(cel)).every(m => m.anot.length === 1 && m.dono === 'gui@t.t'), 'celular: mesmo dono, edita, anotações da Pauta foram');
  conf(await le(cel, a1).then(t => /3 sem mudança/.test(t)), 'receber de novo: sem mudança'); await cel.click('#pac-cancel');

  // 2) Para um colega músico
  const a2 = await tudo(tab, 'colega'); conf(!/forte|E53935/.test(fs.readFileSync(a2, 'latin1')), 'colega: o arquivo não leva anotações');
  await recebe(col, a2);
  conf(await col.evaluate(() => db.scores.filter(s => s.kind === 'pauta').length === 2 && !db.scores.some(podeEditarPauta)), 'colega músico: recebe e só visualiza');
  await col.goto(URL0 + 'pauta.html?app=1&abrir=m1&ver=1'); await col.waitForTimeout(700); conf(await col.evaluate(() => document.body.classList.contains('so-ver')), 'colega músico: a Pauta abre só para ver'); await abre(col);

  // 3) O editor de verdade regrava a partitura sem mudar nada: continua igual
  await cel.goto(URL0 + 'pauta.html?app=1&abrir=m1'); await cel.waitForTimeout(700); await cel.evaluate(() => document.getElementById('bEstudo') && document.getElementById('bEstudo').click()); await cel.waitForTimeout(200); await abre(cel);
  conf((await banco(cel))[0].itens[0].l === 0 && /3 sem mudança/.test(await le(cel, a1)), 'abrir e regravar no editor não conta como mudança'); await cel.click('#pac-cancel');

  // 4) Versões
  await muda(tab, 'm1', m => { m.titulo = 'Coral v2'; m.itens.pop(); }); await muda(cel, 'm1', m => { m.anot.push({ id: 'zz', texto: 'só aqui' }); });
  const a3 = await tudo(tab, 'meu'); const t3 = await recebe(cel, a3); let m = (await banco(cel)).find(x => x.id === 'm1');
  conf(/1 para atualizar/.test(t3) && m.titulo === 'Coral v2' && m.itens.length === 3 && m.anot.length === 2 && (await banco(cel)).length === 2, 'mudou no tablet: atualiza no celular, sem duplicar e sem perder anotação');
  conf(await cel.evaluate(() => folderLabel(db.scores.find(s => s.pautaId === 'm1').folderId)) === 'Orquestra › Cordas', 'atualizada continua na pasta');
  conf(/A deste aparelho é mais nova/.test(await le(cel, a1)), 'arquivo antigo não volta a versão'); await cel.click('#pac-cancel');
  await muda(cel, 'm2', x => { x.titulo = 'Violino do celular'; }); const a4 = await tudo(cel, 'meu'); await recebe(tab, a4);
  conf((await banco(tab)).find(x => x.id === 'm2').titulo === 'Violino do celular', 'mudou no celular: volta para o tablet');
  await muda(tab, 'm2', x => { x.tom = 'G'; }); await muda(cel, 'm2', x => { x.tom = 'A'; }); const a5 = await tudo(tab, 'meu'); const t5 = await recebe(cel, a5); let ms = await banco(cel);
  conf(/entra como cópia/.test(t5) && ms.length === 3 && ms.find(x => x.id === 'm2').tom === 'A' && ms.find(x => x.copiaDe === 'm2').tom === 'G', 'mudou nos dois: ficam as duas');
  await le(cel, a5); conf(await cel.isDisabled('#pac-receber') || /anotações/.test(await cel.textContent('#pac-receber')), 'mesmo conflito de novo não cria outra cópia'); await cel.click('#pac-cancel');
  conf((await cel.evaluate(() => db.scores.filter(s => s.kind === 'pauta').length)) === 3, 'lista de Partituras acompanha');

  // 4b) Cifras
  const cif = (pg) => pg.evaluate(() => db.songs.map(s => ({ ...s, fav: isFav(s.id), v: db.view[s.id], n: notes['c:' + s.id] })));
  const naCifras = async (pg) => { await pg.evaluate(() => go('cifras')); await pg.waitForTimeout(150); };
  for (const pg of [tab, cel, col]) await naCifras(pg);
  await tab.evaluate(() => {
    const t = Date.now(), add = (id, title, x) => db.songs.push({ id, title, artist: 'Autor', source: '', text: `{title: ${title}}\n{artist: Autor}\n{key: C}\n[C]Letra de [G]${title}\n`, archived: false, created: t, updated: t, ...x });
    add('c1', 'Minha cifra', { dono: 'gui@t.t' }); add('c2', 'Na lixeira', { archived: true, trashedAt: t }); add('c3', 'Da biblioteca', { lib: { id: 'drv1', at: t } }); add('c4', 'Biblioteca mudada', { lib: { id: 'drv2', at: t - 9e6 } }); add('c5', 'Biblioteca anotada', { lib: { id: 'drv3', at: t } });
    db.favs.push('c1'); viewFor('c1').shift = 2; db.view.c1.zoom = 1.7; notes['c:c1'] = { h: 'x', s: [{ p: [1, 2], c: '#E53935' }] }; notes['c:c5'] = { h: 'y', s: [{ p: [3, 4], c: '#000' }] }; saveNotes(); saveNow(); renderList();
  });
  const nIni = (await cif(cel)).length;
  await tab.click('#fab'); await tab.click('#fab-enviar'); await tab.waitForTimeout(500); if (SHOTS) await tab.screenshot({ path: SHOTS + '/3-cifras.png' });
  const nomes = await tab.locator('#pac-box .pac-list').first().textContent();
  conf(/Minha cifra/.test(nomes) && /Biblioteca mudada/.test(nomes) && /Biblioteca anotada/.test(nomes) && !/Na lixeira|Da biblioteca/.test(nomes) && !(await tab.locator('.pac-list').nth(1).locator('input:checked').count()), 'cifras: vão as da pessoa e as da biblioteca que ela mudou ou anotou; partituras desmarcadas');
  await tab.click('[data-pac-g="p"][data-on]'); conf(/partituras e 5 cifras/.test(await tab.textContent('#pac-soma')), 'tudo num arquivo só');
  const c1 = await envia(tab, 'meu'); const tc = await le(cel, c1); if (SHOTS) { await cel.waitForTimeout(500); await cel.screenshot({ path: SHOTS + '/4-receber.png' }); } await cel.click('#pac-receber'); await cel.waitForTimeout(400);
  let cs = await cif(cel), x1 = cs.find(s => s.id === 'c1');
  conf(cs.length === nIni + 3 && /Já está neste aparelho/.test(tc), 'celular: entram 3; as de exemplo, iguais nos dois, não duplicam'); conf(x1.fav && x1.v.shift === 2 && x1.v.zoom === 1 && x1.n.s.length === 1 && cs.find(s => s.id === 'c5').n.s.length === 1, 'celular: favorita, tom e anotações foram; zoom da tela não');
  conf(/Minha cifra/.test(await cel.textContent('#list-songs')), 'a lista de Cifras já mostra');
  await naCifras(tab); const c2 = await tudo(tab, 'colega'); conf(!/E53935|"eu"/.test(fs.readFileSync(c2, 'latin1')), 'colega: sem anotações, favoritas nem tom'); await recebe(col, c2);
  conf((await cif(col)).some(s => s.id === 'c1' && !s.fav && !s.n && s.dono === 'gui@t.t'), 'colega músico: recebe a cifra, que continua de quem criou');
  const mudaC = (pg, txt) => pg.evaluate((txt) => { const s = songById('c1'); s.text += txt + '\n'; s.updated = Date.now(); saveNow(); }, txt);
  await mudaC(tab, 'nova linha'); const c3 = await tudo(tab, 'colega'); const t6 = await recebe(col, c3); conf(/1 para atualizar/.test(t6) && /nova linha/.test((await cif(col)).find(s => s.id === 'c1').text), 'cifra mudada: atualiza no colega');
  await cel.evaluate(() => { const s = songById('c1'); s.archived = true; s.trashedAt = 1; saveNow(); }); await recebe(cel, c1); conf(!(await cif(cel)).find(s => s.id === 'c1').archived, 'estava na lixeira: volta');
  await mudaC(cel, 'do celular'); const t7 = await recebe(cel, c3); cs = await cif(cel); const cp = cs.find(s => s.copiaDe === 'c1');
  conf(/entra como cópia/.test(t7) && cp && cp.title === 'Minha cifra - Cópia (1)' && /\{title: Minha cifra - Cópia \(1\)\}/.test(cp.text) && /do celular/.test(cs.find(s => s.id === 'c1').text), 'cifra mudada nos dois: ficam as duas'); conf(/Nada novo/.test((await le(cel, c3)) && await cel.textContent('#pac-receber')), 'mesmo conflito de novo não repete'); await cel.click('#pac-cancel');
  for (const pg of [tab, cel, col]) await abre(pg);
  conf((await cif(cel)).some(s => s.copiaDe === 'c1'), 'continua depois de fechar e abrir');

  // 5) Arquivo errado, cortado e sem espaço
  const ruim = path.join(dir, 'x.pdf'), corte = path.join(dir, 'corte.iasd'); fs.writeFileSync(ruim, pdf(2)); fs.writeFileSync(corte, fs.readFileSync(a1).subarray(0, -500));
  await col.setInputFiles('#pac-file', ruim); await col.waitForTimeout(150); conf(/não é um arquivo do app/.test(await col.textContent('#toast')), 'arquivo errado: avisa');
  await col.setInputFiles('#pac-file', corte); await col.waitForTimeout(150); conf(/incompleto/.test(await col.textContent('#toast')), 'arquivo cortado: avisa');
  const novo = await aparelho('Leo', 'leo@t.t', 'musico', { width: 412, height: 860 }); await abre(novo); await le(novo, a1);
  await novo.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'pauta-mao-livre.v2') throw new DOMException('cheio', 'QuotaExceededError'); return o.call(this, k, v); }; });
  await novo.click('#pac-receber'); await novo.waitForTimeout(400);
  conf(/falta espaço/.test(await novo.textContent('#toast')) && !(await novo.evaluate(() => idbGet('p1'))) && !(await novo.evaluate(() => db.scores.some(s => s.id === 'p1'))), 'sem espaço: avisa e não deixa pela metade');

  const lota = await aparelho('Bia', 'bia@t.t', 'musico', { width: 412, height: 860 }); await abre(lota); const antesL = await lota.evaluate(() => db.songs.length); await le(lota, c1);
  await lota.evaluate(() => { const o = Storage.prototype.setItem; let n = 0; Storage.prototype.setItem = function (k, v) { if (k === 'repertorio.v1' && !n++) throw new DOMException('cheio', 'QuotaExceededError'); return o.call(this, k, v); }; });
  await lota.click('#pac-receber'); await lota.waitForTimeout(400); conf(await lota.evaluate(async (n) => db.songs.length === n && !db.scores.some(s => s.kind === 'pauta') && !Object.keys(notes).length && !(JSON.parse(localStorage.getItem('pauta-mao-livre.v2') || '{}').musicas || []).length && !(await idbGet('p1')), antesL), 'sem espaço no fim: desfaz partituras, cifras e anotações');

  // 6) APK: grava em pedaços e abre o compartilhar; escolha pelo menu ⋯
  await tab.evaluate(async () => {
    const g = new Uint8Array(4000000).map((_, i) => i * 7 % 251); g.set(new TextEncoder().encode('%PDF-')); await idbPut('p2', new Blob([g])); db.scores.push({ id: 'p2', title: 'Grande', file: 'g.pdf', size: g.length, folderId: null, songId: null, local: true, mine: true });
    window.__f = []; window.Capacitor = { isNativePlatform: () => true, Plugins: { Filesystem: { rmdir: async () => {}, writeFile: async (o) => { window.__f = [o.data]; return { uri: 'file:///cache/' + o.path }; }, appendFile: async (o) => { window.__f.push(o.data); } }, Share: { share: async (o) => { window.__s = o; } } } }; renderPdfList();
  });
  await tab.click('[data-pmore="p2"]'); await tab.click('[data-pm-env="p2"]'); await tab.waitForTimeout(200);
  conf(/^1 partitura · cerca de 3,8 MB/.test(await tab.textContent('#pac-soma')), '⋯ › Enviar: só a escolhida vem marcada'); await tab.click('[data-pac-go="colega"]'); await tab.waitForTimeout(1500);
  const ap = await tab.evaluate(() => ({ f: window.__f, s: window.__s })); const ab = path.join(dir, 'apk.iasd'); fs.writeFileSync(ab, Buffer.concat(ap.f.map(x => Buffer.from(x, 'base64'))));
  conf(ap.f.length === 3 && /^file:.*\.iasd$/.test(ap.s.files[0]), 'APK: arquivo em pedaços e janela de compartilhar'); await recebe(col, ab);
  conf(await col.evaluate(async () => { const u = new Uint8Array(await (await idbGet('p2')).arrayBuffer()); return u.length === 4000000 && u.every((x, i) => i < 5 || x === i * 7 % 251); }), 'APK: o arquivo emendado chega idêntico');
  conf(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(`\n${ok} de ${ok + falhas}`); await b.close(); fs.rmSync(dir, { recursive: true, force: true }); process.exit(falhas ? 1 : 0);
})();
