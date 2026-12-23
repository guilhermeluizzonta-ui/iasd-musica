// Gerar PDF da partitura (folhas, rodapé, cores) e quem pode criar/editar.
// Uso: npm run build:web; cd www && python3 -m http.server 8765; cd testes/pauta-pdf && node testar.js [pasta para guardar os PDFs]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const saida = process.argv[2] || require('os').tmpdir();
let ok = 0, falhas = 0; const conf = (c, n) => { if (c) { ok++; console.log('OK   ', n); } else { falhas++; console.log('FALHA', n); } };
const mus = (id, linhas, extra) => Object.assign({ id, titulo: 'Teste ' + id, autor: 'Autor', clave: 'sol', tom: 'D', compasso: { num: 4, den: 4 }, unidade: { tipo: 'seminima' },
  linhas: Array.from({ length: linhas }, () => ({ pautas: ['sol', 'fa'] })),
  itens: Array.from({ length: linhas * 4 }, (_, i) => ({ id: 'n' + i, tipo: 'seminima', l: i >> 2, p: 0, x: 45 + (i % 4) * 20, s: i % 8, ss: [i % 8], dir: 'up' })),
  anot: [{ id: 'a1', l: 0, cor: '#D32F2F', texto: 'forte', x: 50, dy: 30 }] }, extra);
const paginas = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
(async () => {
  const b = await chromium.launch(); const pg = await (await b.newContext({ viewport: { width: 1024, height: 700 } })).newPage();
  await pg.route('https://script.google.com/**', r => r.abort());   // sem falar com o script de verdade
  const erros = []; pg.on('pageerror', e => erros.push(e.message));
  const prep = async (role, ms, prefs) => {
    await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(300);
    await pg.evaluate(([role, ms, prefs]) => { const d = JSON.parse(localStorage.getItem('repertorio.v1') || '{}'); d.role = role; d.user = { name: 'T', email: 't@t.t' }; d.acesso = { estado: 'aprovado', em: Date.now() }; d.tourDone = 1; d.prefs = Object.assign({}, d.prefs, prefs);
      localStorage.setItem('repertorio.v1', JSON.stringify(d)); localStorage.setItem('pauta-mao-livre.v2', JSON.stringify({ musicas: ms, atual: ms[0] && ms[0].id, guiaNaoMostrar: true })); }, [role, ms, prefs || {}]);
  };
  const abrir = async (q) => { await pg.goto('http://localhost:8765/pauta.html?app=1' + q); await pg.waitForTimeout(700); };
  // PDF: uma e várias folhas; margens do @page e margens dadas pelo Android
  for (const [nome, linhas, prefs] of [['uma', 2, { mode: 'claro' }], ['varias', 14, { mode: 'escuro' }]]) {
    await prep('musico', [mus(nome, linhas)], prefs); await abrir('&abrir=' + nome + '&ver=1');
    await pg.evaluate(() => { const c = document.getElementById('cVisAnot'); if (!c.checked) c.click(); window.print = () => { window.__imp = 1; }; });
    await pg.click('#bPdf'); conf(await pg.evaluate(() => window.__imp === 1), nome + ': o botão Gerar PDF chama a impressão');
    for (const [v, o] of [['css', { preferCSSPageSize: true }], ['android', { format: 'A4', margin: { top: '10mm', left: '10mm', right: '10mm', bottom: '8mm' } }], ['semmargem', { format: 'Letter' }]]) {
      const buf = await pg.pdf(o); fs.writeFileSync(path.join(saida, `pdf-${nome}-${v}.pdf`), buf);
      const st = await pg.evaluate(() => ({ folhas: document.querySelectorAll('.imp-pag').length, rod: [...document.querySelectorAll('.imp-rodape')].map(x => x.textContent), cor: document.querySelector('#impressao .anot-texto').getAttribute('fill') }));
      conf(paginas(buf) === st.folhas && (linhas > 5 ? st.folhas > 1 : st.folhas === 1), `${nome}/${v}: ${st.folhas} folha(s) e o PDF tem ${paginas(buf)}`);
      conf(st.rod.length === st.folhas && st.rod.every((r, i) => /Guilherme Zonta/.test(r) && /v0\.1\./.test(r) && r.endsWith(`página ${i + 1} de ${st.folhas}`)), `${nome}/${v}: rodapé em toda folha`);
      conf(st.cor.toUpperCase() === '#D32F2F', `${nome}/${v}: anotação na cor original`);
    }
  }
  // No APK: usa o plugin e passa o nome
  await pg.evaluate(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { Imprimir: { imprimir: async (o) => { window.__nome = o.nome; } } } }; });
  await pg.click('#bPdf'); await pg.waitForTimeout(100);
  conf(await pg.evaluate(() => window.__nome === 'Teste varias'), 'APK: chama o plugin Imprimir com o nome da partitura');
  // Permissões
  await prep('musico', [mus('dela', 2, { dono: 'outra@t.t' }), mus('minha', 2, { dono: 't@t.t' })]);
  await pg.reload(); await pg.waitForTimeout(400);
  await pg.evaluate(() => go('partituras')); await pg.waitForTimeout(300);
  const ed = await pg.evaluate(() => [...document.querySelectorAll('[data-pz-edit]')].map(x => x.dataset.pzEdit));
  conf(ed.length === 1 && ed[0] === 'pz-minha', 'músico: lápis só na partitura que criou (' + ed + ')');
  await pg.click('#fab'); await pg.waitForTimeout(200); conf(await pg.isVisible('#fab-score'), 'músico: vê Criar partitura');
  await pg.click('#fab-score'); await pg.fill('#sf-title', 'Nova do músico'); await pg.evaluate(() => document.getElementById('sf-form').requestSubmit());
  await pg.waitForURL('**/pauta.html**'); await pg.waitForTimeout(700);
  conf(await pg.evaluate(() => !document.body.classList.contains('so-ver') && !document.body.classList.contains('visualizar')), 'músico: a partitura nova abre para editar');
  conf(await pg.evaluate(() => JSON.parse(localStorage.getItem('pauta-mao-livre.v2')).musicas.some(m => m.titulo === 'Nova do músico' && m.dono === 't@t.t')), 'a partitura nova guarda quem criou');
  await pg.reload(); await pg.waitForTimeout(600); conf(await pg.evaluate(() => !document.body.classList.contains('so-ver')), 'músico: ao recarregar, continua editando a própria');
  await abrir('&abrir=dela'); conf(await pg.evaluate(() => document.body.classList.contains('so-ver')), 'músico: a de outra pessoa abre só para ver');
  await prep('editor', [mus('dela', 2, { dono: 'outra@t.t' })]); await abrir('&abrir=dela'); conf(await pg.evaluate(() => !document.body.classList.contains('so-ver')), 'editor: edita qualquer uma');
  // a edição Orquestra acabou: o app abre com o menu inteiro
  await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(400);
  conf(await pg.evaluate(() => ['inicio', 'cifras', 'letras', 'listas', 'partituras', 'devocional'].every(n => { const e = document.querySelector(`.nav-item[data-nav="${n}"]`); return e && getComputedStyle(e).display !== 'none'; })), 'app inteiro: todos os itens do menu');
  conf(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(`\n${ok} de ${ok + falhas}`); await b.close(); process.exit(falhas ? 1 : 0);
})();
