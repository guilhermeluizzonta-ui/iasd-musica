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
  const le = async (pg, f) => { await pg.setInputFiles('#pac-file', f); await pg.waitForTimeout(250); return pg.isVisible('#pac-receber') ? pg.textContent('#pdf-box') : ''; };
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
  conf(await tab.locator('[data-pac]').count() === 3, 'enviar: lista as 2 da Pauta e o PDF importado, sem as do acervo');
  if (SHOTS) await tab.screenshot({ path: SHOTS + '/1-enviar.png' });
  const a1 = await envia(tab, 'meu'); const t1 = await le(cel, a1); await cel.waitForTimeout(500);
  conf(/3 partituras de Gui/.test(t1) && /3 novas/.test(t1) && /com anotações/.test(t1), 'receber: resumo antes de gravar'); conf((await banco(cel)).length === 0, 'nada é gravado antes de confirmar');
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
  await le(cel, a5); conf(await cel.isDisabled('#pac-receber') || /Receber as anotações/.test(await cel.textContent('#pac-receber')), 'mesmo conflito de novo não cria outra cópia'); await cel.click('#pac-cancel');
  conf((await cel.evaluate(() => db.scores.filter(s => s.kind === 'pauta').length)) === 3, 'lista de Partituras acompanha');

  // 5) Arquivo errado, cortado e sem espaço
  const ruim = path.join(dir, 'x.pdf'), corte = path.join(dir, 'corte.iasd'); fs.writeFileSync(ruim, pdf(2)); fs.writeFileSync(corte, fs.readFileSync(a1).subarray(0, -500));
  await col.setInputFiles('#pac-file', ruim); await col.waitForTimeout(150); conf(/não é um arquivo de partituras/.test(await col.textContent('#toast')), 'arquivo errado: avisa');
  await col.setInputFiles('#pac-file', corte); await col.waitForTimeout(150); conf(/incompleto/.test(await col.textContent('#toast')), 'arquivo cortado: avisa');
  const novo = await aparelho('Leo', 'leo@t.t', 'musico', { width: 412, height: 860 }); await abre(novo); await le(novo, a1);
  await novo.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'pauta-mao-livre.v2') throw new DOMException('cheio', 'QuotaExceededError'); return o.call(this, k, v); }; });
  await novo.click('#pac-receber'); await novo.waitForTimeout(400);
  conf(/falta espaço/.test(await novo.textContent('#toast')) && !(await novo.evaluate(() => idbGet('p1'))) && !(await novo.evaluate(() => db.scores.some(s => s.id === 'p1'))), 'sem espaço: avisa e não deixa pela metade');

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
