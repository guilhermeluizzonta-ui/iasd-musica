// Modo Estudo (nomes embaixo, cifra em cima) e copiar/colar/repetir compasso e linha
// Uso: node testar17.js ../../src/pauta/pauta-mao-livre.html
const fs = require('fs'); const { JSDOM } = require('jsdom');
const html = fs.readFileSync(process.argv[2], 'utf8').replace('  // ---------- Início ----------',
  '  window.__t = { M, renderizar, selecionarTrecho, copiarTrecho, colarTrecho, repetirTrecho, apagarTrecho2, segmentosDaLinha, segmentos, trechoEm, desfazer, aplicarEstudo, get LAYOUT() { return LAYOUT; }, get sel() { return selTrecho; } };\n  // ---------- Início ----------');
let ok = 0, tot = 0; const chk = (n, c, info) => { tot++; if (c) ok++; console.log((c ? 'OK   ' : 'FALHA') + ' ' + n + (info ? ' → ' + info : '')); };
const itens = [
  { id: 'a1', tipo: 'seminima', l: 0, p: 0, x: 30, s: 1, ss: [1], dir: 'up' },          // Fá♯ (Sol maior)
  { id: 'a2', tipo: 'seminima', l: 0, p: 0, x: 37, s: 3, ss: [3], dir: 'up' },          // Lá
  { id: 'a3', tipo: 'seminima', l: 0, p: 0, x: 44, s: -2, ss: [-2, 0, 2], dir: 'up' },  // acorde Dó-Mi-Sol = C
  { id: 'a4', tipo: 'colcheia', l: 0, p: 0, x: 50, s: 4, ss: [4], dir: 'down' },
  { id: 'a5', tipo: 'colcheia', l: 0, p: 0, x: 54, s: 5, ss: [5], dir: 'down' },
  { id: 'v1', tipo: 'viga', ns: ['a4', 'a5'], l: 0, p: 0 },
  { id: 'lg', tipo: 'ligadura', a: 'a1', b: 'a2', l: 0, p: 0 },
  { id: 'b1', tipo: 'barra', l: 0, p: 0, x: 60 }
];
const banco = { musicas: [{ id: 'm', titulo: 'Estudo', clave: 'sol', tom: 'G', compasso: { num: 4, den: 4, simbolo: '' }, unidade: { tipo: 'seminima', ponto: false }, linhas: [{ pautas: ['sol'] }, { pautas: ['sol'] }], itens, anot: [] }], atual: 'm', guiaNaoMostrar: true };
const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', beforeParse(w) {
  w.localStorage.setItem('pauta-mao-livre.v2', JSON.stringify(banco));
  w.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 1, height: 1 }); w.Element.prototype.setPointerCapture = () => {};
} });
const t = dom.window.__t, d = dom.window.document;
// ---- Estudo ----
chk('Estudo desligado: nada escrito', !d.querySelectorAll('.estudo text').length);
d.getElementById('bEstudo').click();
const nomes = [...d.querySelectorAll('.estudo-nome')].map(e => e.textContent), cifras = [...d.querySelectorAll('.estudo-cifra')].map(e => e.textContent);
chk('notas sozinhas com o nome embaixo (Fá♯ pela armadura de Sol)', nomes.join(',') === 'Fá♯,Lá,Si,Dó', nomes.join(','));
chk('acorde mostra só a cifra em cima', cifras.join(',') === 'C', cifras.join(','));
const ys = [...d.querySelectorAll('.estudo-nome')].map(e => e.getAttribute('y'));
chk('nomes numa linha só (mesma altura)', new Set(ys).size === 1, ys.join(','));
const base = t.LAYOUT[0].topos[0] + 10;
chk('nomes embaixo da pauta e cifra em cima', +ys[0] > base && +d.querySelector('.estudo-cifra').getAttribute('y') < t.LAYOUT[0].topos[0], `nomes y=${ys[0]} base=${base}`);
chk('botão Estudo marcado e Visualizar acompanha', d.getElementById('bEstudo').getAttribute('aria-pressed') === 'true' && d.getElementById('cVisEstudo').checked && d.body.classList.contains('vis-estudo'));
// ---- Copiar / colar / repetir ----
const s0 = t.segmentosDaLinha(0)[0];
t.selecionarTrecho({ tipo: 'compasso', l: 0, a: s0.a, b: s0.b, i: 0 });
chk('compasso selecionado mostra a barra', !d.getElementById('barraSel').hidden && /Compasso 1/.test(d.getElementById('selTxt').textContent) && d.querySelector('.sel-trecho rect'));
t.copiarTrecho();
t.repetirTrecho();
const doSeg2 = t.M().itens.filter(n => n.l === 0 && n.x > 60 && n.x < 128);
chk('Repetir põe a cópia logo depois, com barra no fim', doSeg2.filter(n => n.tipo !== 'barra').length === 5 && t.M().itens.filter(n => n.tipo === 'barra' && n.l === 0).length === 2, doSeg2.map(n => n.tipo).join(','));
const lig2 = t.M().itens.filter(n => n.tipo === 'ligadura'), vig2 = t.M().itens.filter(n => n.tipo === 'viga');
chk('ligadura e barra de colcheias copiadas com as notas novas', lig2.length === 2 && vig2.length === 2 && vig2[1].ns.every(id => doSeg2.some(n => n.id === id)));
chk('a seleção passa para o compasso novo (repetir de novo continua)', t.sel && t.sel.a > 59 && /Compasso 2/.test(d.getElementById('selTxt').textContent), d.getElementById('selTxt').textContent);
// o compasso 3 já tem nota: repetir não escreve por cima, vai para o próximo vazio
t.M().itens.push({ id: 'ocupa', tipo: 'semibreve', l: 1, p: 0, x: 40, s: 2, ss: [2], dir: 'up' }, { id: 'bb', tipo: 'barra', l: 1, p: 0, x: 60 }); t.renderizar();
t.repetirTrecho(); t.repetirTrecho();
chk('repetir não apaga compasso que já tem notas', t.M().itens.some(n => n.id === 'ocupa'));
const l1 = t.M().itens.filter(n => n.l === 1 && n.tipo !== 'barra');
chk('sem espaço na linha, o repetir vai para a próxima linha', l1.length >= 5, `linha 2 tem ${l1.length} itens; linhas: ${t.M().linhas.length}`);
// colar num compasso que já tem notas troca o conteúdo
const sA = t.segmentosDaLinha(0)[0];
t.M().itens.push({ id: 'z', tipo: 'minima', l: 1, p: 0, x: 100, s: 7, ss: [7], dir: 'down' });
t.renderizar();
const alvo = t.trechoEm({ x: 100, y: t.LAYOUT[1].topos[0] + 4 });
t.selecionarTrecho(alvo); t.colarTrecho();
chk('Colar troca o que havia no compasso', !t.M().itens.some(n => n.id === 'z') && t.M().itens.filter(n => n.l === 1 && n.x >= alvo.a && n.x <= alvo.b && n.tipo === 'seminima').length >= 2);
// linha inteira: repetir cria linha nova embaixo
const nLinhas = t.M().linhas.length;
t.selecionarTrecho({ tipo: 'linha', l: 0, a: t.LAYOUT[0].inicio, b: 128 }); t.repetirTrecho();
chk('Repetir linha cria uma linha igual logo abaixo', t.M().linhas.length === nLinhas + 1 && t.M().itens.filter(n => n.l === 1).length === t.M().itens.filter(n => n.l === 0).length, `${t.M().itens.filter(n => n.l === 0).length} x ${t.M().itens.filter(n => n.l === 1).length}`);
// apagar e desfazer
const antes = t.M().itens.length; t.apagarTrecho2();
chk('Apagar tira as notas da linha', t.M().itens.length < antes);
t.desfazer(); chk('Desfazer devolve', t.M().itens.length === antes);
// Estudo continua certo depois das cópias
const n2 = [...d.querySelectorAll('.estudo-cifra')].length;
chk('cifras do estudo acompanham as cópias', n2 >= 4, n2 + ' cifras');
console.log(`\n${ok} de ${tot}`);
