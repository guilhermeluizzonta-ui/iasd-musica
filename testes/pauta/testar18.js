// Formação Melodia / Harmonia / Melodia + Harmonia e clave de cada pauta (ex.: piano com Sol nas duas mãos)
// Uso: node testar18.js ../../src/pauta/pauta-mao-livre.html
const fs = require('fs'); const { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync(process.argv[2], 'utf8').replace('  // ---------- Início ----------',
  '  window.__t = { M, renderizar, abrirMenuClave, escolherClave, escolherClavePauta, nomeNota, rotuloLinha, adicionarLinha, desfazer, get LAYOUT() { return LAYOUT; } };\n  // ---------- Início ----------');
let ok = 0, tot = 0; const chk = (n, c, info) => { tot++; if (c) ok++; console.log((c ? 'OK   ' : 'FALHA') + ' ' + n + (info ? ' → ' + info : '')); };
const abrir = banco => { const vc = new VirtualConsole(); const d = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/', virtualConsole: vc, beforeParse(w) {
  if (banco) w.localStorage.setItem('pauta-mao-livre.v2', JSON.stringify(banco));
  w.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 1, height: 1 }); w.Element.prototype.setPointerCapture = () => {}; } }); return d.window; };
// 1) Ficha nova: Melodia + Harmonia com Sol nas duas
let w = abrir({ musicas: [], guiaNaoMostrar: true }), d = w.document;
const forms = [...d.querySelectorAll('input[name="fForm"]')].map(r => r.value).join(',');
chk('ficha oferece Melodia, Harmonia, Melodia + Harmonia', forms === 'melodia,harmonia,mh', forms);
const cl = i => (d.querySelector(`input[name="fClave${i}"]:checked`) || {}).value;
chk('Melodia: uma clave, Sol por padrão', d.getElementById('fClaveRot1').hidden && cl(0) === 'sol');
const mh = d.querySelector('input[name="fForm"][value="mh"]'); mh.checked = true; mh.dispatchEvent(new w.Event('change'));
chk('Melodia + Harmonia: duas claves, Sol e Fá por padrão', !d.getElementById('fClaveRot1').hidden && cl(0) === 'sol' && cl(1) === 'fa');
d.querySelector('input[name="fClave1"][value="sol"]').checked = true;
d.getElementById('fTitulo').value = 'Hino com Sol nas duas mãos';
d.getElementById('ficha').dispatchEvent(new w.Event('submit', { cancelable: true }));
let t = w.__t;
chk('música criada com duas pautas em clave de Sol', JSON.stringify(t.M().linhas[0].pautas) === '["sol","sol"]', JSON.stringify(t.M().linhas[0]));
chk('desenha duas claves de Sol e a chave', t.LAYOUT[0].topos.length === 2 && d.querySelectorAll('.toque-clave').length === 2 && d.querySelector('.chave'));
// nota na pauta de baixo em clave de Sol tem nome de Sol
t.M().itens.push({ id: 'n1', tipo: 'seminima', l: 0, p: 1, x: 40, s: 4, ss: [4], dir: 'down' }); t.renderizar();
chk('nota na harmonia em clave de Sol se chama Si', t.nomeNota(t.M().itens[0]) === 'Si', t.nomeNota(t.M().itens[0]));
// 2) trocar só a clave da pauta de baixo para Fá
t.abrirMenuClave(0, 100, 100, 1);
chk('menu mostra que é a clave da harmonia', /harmonia/.test(d.getElementById('menuClaveTit').textContent), d.getElementById('menuClaveTit').textContent);
t.escolherClavePauta('fa');
chk('só a pauta de baixo mudou para Fá', JSON.stringify(t.M().linhas[0].pautas) === '["sol","fa"]');
chk('a nota ficou no lugar e mudou de nome (Ré)', t.M().itens[0].s === 4 && t.nomeNota(t.M().itens[0]) === 'Ré', t.nomeNota(t.M().itens[0]));
// 3) nova linha repete a formação e as claves
t.adicionarLinha(); chk('nova linha repete Melodia + Harmonia', JSON.stringify(t.M().linhas[1].pautas) === '["sol","fa"]');
// 4) Melodia + Harmonia → Harmonia: fica a pauta de baixo (com a nota), que sobe
t.abrirMenuClave(0, 100, 100, 0); t.escolherClave('harmonia');
chk('Harmonia guarda a pauta de baixo com as notas', JSON.stringify(t.M().linhas[0].pautas) === '["fa"]' && t.M().linhas[0].papel === 'harmonia' && t.M().itens[0].p === 0, JSON.stringify(t.M().linhas[0]) + ' p=' + t.M().itens[0].p);
chk('rótulo da linha', t.rotuloLinha(t.M().linhas[0]) === 'Harmonia · clave de Fá', t.rotuloLinha(t.M().linhas[0]));
// 5) Harmonia → Melodia + Harmonia: a pauta atual vai para baixo e entra a melodia em cima
t.escolherClave('mh');
chk('voltar para Melodia + Harmonia põe a harmonia embaixo', JSON.stringify(t.M().linhas[0].pautas) === '["sol","fa"]' && t.M().itens[0].p === 1);
// 6) Melodia + Harmonia → Melodia com notas embaixo pede confirmação
t.escolherClave('melodia');
chk('pede confirmação antes de apagar a harmonia', !d.getElementById('menuClaveAviso').hidden && t.M().linhas[0].pautas.length === 2, d.getElementById('menuClaveAviso').textContent);
t.escolherClave('melodia');
chk('confirmado: só a melodia, nota da harmonia apagada', t.M().linhas[0].pautas.length === 1 && !t.M().itens.some(i => i.id === 'n1'));
t.desfazer(); chk('Desfazer devolve', t.M().linhas[0].pautas.length === 2 && t.M().itens.some(i => i.id === 'n1'));
// 7) pedido vindo do app com a lista de pautas
const pedido = { req: 'r1', titulo: 'Do app', tom: 'G', pautas: ['sol', 'sol'] };
const w2 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/?app=1&nova=r1', virtualConsole: new VirtualConsole(), beforeParse(ww) { ww.localStorage.setItem('pauta.pedido', JSON.stringify(pedido)); ww.localStorage.setItem('pauta-mao-livre.v2', JSON.stringify({ musicas: [], guiaNaoMostrar: true })); ww.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 1, height: 1 }); } }).window;
chk('ficha do app com Sol + Sol cria a partitura assim', w2.__t.M() && JSON.stringify(w2.__t.M().linhas[0].pautas) === '["sol","sol"]', w2.__t.M() && JSON.stringify(w2.__t.M().linhas[0]));
console.log(`\n${ok} de ${tot}`);
