# O que o app faz (por área)

Atualizado em 14/10/2026 — versão v0.1.5 (+ melhorias de desempenho prontas no ramo `listas`).
Papéis: **Editor** (cadastra e organiza) e **Músico** (usa). O que vale só para o Editor está marcado.

## Entrada e Início
- **Pedir acesso** (uma vez por aparelho): nome, e-mail, "Você louva com" (Banda, Orquestra, Coral, Louvor) e instrumento ou voz. O líder recebe um e-mail e aprova na planilha, onde também define o papel. Depois de aprovado, abre sem internet. Sem senha. Ver `docs/ACESSO.md`.
- Início: logo da IASD, "Jaraguá do Sul - Central", data, saudação, versículo do dia, visualizadas recentemente, próximo culto.

## Tour do app
- **Primeiro acesso:** logo depois de entrar, o tour começa sozinho e o app só fica liberado no fim (32 passos, uns 3 minutos). Sem "Sair" nessa primeira vez; o botão voltar do Android volta um passo.
- **Menu › Tour do app:** para rever quando quiser, aí com "Sair do tour".
- Cada passo destaca um botão e explica para que serve. Nos passos com a mãozinha, o tour espera a pessoa tocar no destaque (abrir o menu, entrar em Cifras, subir o tom, anotar, abrir a letra, começar o modo culto).
- Ordem: Início e menu → cifra (tom, instrumento, simplificar, colunas, tamanho, tela cheia, anotar, favoritar) → letra → partituras → lista de culto e modo culto → claro/escuro.
- Usa uma cifra e uma lista de exemplo (ids `tour-*`), retiradas no fim junto com as anotações feitas nelas.

## Cifras
- **Biblioteca do ministério (Drive):** Cifras › + › Importar › Biblioteca. Pastas e músicas do Drive, sincroniza ao abrir e pelo botão; toque na música e baixe. Marcas Nova / Baixada / Nova versão. Filtro Todas · Minhas · Biblioteca. Detalhes em `docs/BIBLIOTECA.md`.
- Repertório com busca (título e artista), painéis de favoritas e recentes, lixeira (apagar volta pela lixeira).
- Cifra aberta: tom − / tom / + e grade para escolher o tom (só muda na tela de quem usa); **capotraste** (sem capo, 1ª a 9ª casa, com "formas de G" e formas fáceis) para quem toca violão, guitarra, ukulele, cavaquinho, viola caipira ou bandolim; simplificar acordes; colunas Auto/1–4; tamanho do texto; ajustar à tela; tela cheia com tela acesa; pinça para zoom; anotar à mão (cores, marca-texto, texto, borracha); favoritar; adicionar à lista (Editor); compartilhar em ChordPro; abrir partitura e letra ligadas.
- Editor de texto (Editor em todas; Músico nas que criou): colar/importar de sites (Cifra Club, Banana Cifras), ChordPro, importar vários de um .txt, tom sugerido pelos acordes.
- **Criar cifra** (todos; o Músico edita e apaga só as que criou, o Editor edita todas; Cifras › + › Criar cifra, ou Editar numa cifra aberta): letra por partes e acordes arrastados até a sílaba. Trocar o nome, a ordem ou apagar uma parte atualiza o roteiro da cifra e o dos cultos. Detalhes em `docs/criar-cifra.md`.

## Letras
- Saem da própria cifra (sem acordes); busca por título, artista ou trecho; favoritas e recentes próprias; tom para cantar, colunas, tamanho, pinça, tela cheia.

## Partituras
- Catálogo dos Adoradores (48 PDFs do Drive, só leitura), baixar no aparelho (uma ou todas), funciona sem internet depois.
- Pastas em níveis, organizadas por cada um no próprio aparelho; mover, renomear, excluir (o conteúdo sobe um nível).
- Importar PDF do aparelho (nome repetido vira "Cópia (1)"), ligar à cifra.
- **Enviar** (em Partituras ou em Cifras: + › Enviar; ou ⋯ da partitura, da pasta ou da cifra): junta o que estiver marcado, partituras e cifras, num arquivo `.iasd` e abre o compartilhar do Android (Quick Share, WhatsApp, pendrive). Vão as partituras criadas no app e os PDFs importados, com as pastas, e as cifras da pessoa. O que é do Drive cada aparelho baixa; cifra da biblioteca só vai se foi mudada ou tem anotação. "Para outro aparelho meu" leva também anotações, favoritas, tom, capotraste, instrumento e andamento; "Para um colega" não leva. Não vão as listas de culto.
- **Receber** (+ › Receber, nas duas telas): mostra o que é novo, o que atualiza e o que já está no aparelho antes de gravar. Não apaga nada; se faltar espaço, desfaz tudo. O dono da partitura continua sendo quem criou: músico só visualiza as dos outros. Mudou nos dois aparelhos: entra como cópia. Cifra que estava na lixeira volta.
- PDF aberto: zoom (botões e pinça), página atual, tela cheia com toque nas laterais para passar página, anotar à mão.
- **Criar partitura** (+ › Criar partitura): ficha com prévia desenhada (clave, armadura, compasso) e abre o editor da pauta.

## Editor da pauta (Pauta a Mão Livre)
- **Músico:** cria partituras e edita as que ele mesmo criou (a partitura guarda a conta de quem criou). As outras abrem só para ver (Visualizar), sem Editar e sem mudar o nome. O editor edita todas.
- **Gerar PDF** (em Visualizar): abre a tela de impressão do Android, para salvar como PDF ou imprimir. Sai uma folha A4 por página, preto no branco, com o rodapé (app, quem desenvolveu, versão, data e página). As anotações e os nomes das notas saem se estiverem marcados.
- Escrever notas à mão com a S Pen (semibreve a semicolcheia, acordes, pausas, acidentes, ponto/staccato, ligaduras, barra de compasso, barra de colcheias) ou arrastar da Biblioteca.
- Ficha da música (formação **Melodia / Harmonia / Melodia + Harmonia**, com a clave de cada pauta: Sol, Fá ou Dó; tom, compasso, unidade, andamento). Tocar na clave no começo de uma pauta troca a clave **só daquela pauta** (ex.: piano com clave de Sol nas duas mãos) ou a formação da linha, nome das notas e cifra dos acordes, conferência do compasso (✓ / falta / passou).
- Linhas (+)/(−), páginas A4 automáticas, clave por linha, sistema de piano.
- Ferramentas: Ponteiro, Caneta, Mover, Anotar, Borracha que varre (um Desfazer devolve o risco), Ajustar espaçamento, Desfazer, Biblioteca (favoritos, recentes, acordes prontos), Ensinar meu desenho, Editar/Visualizar, tela cheia, sol/lua da folha.
- **Estudo** (botão etiqueta; em Visualizar, "Nomes das notas"): nota sozinha mostra o nome embaixo, todos na mesma linha (Fá♯ pela armadura e pelos acidentes do compasso); acorde mostra só a cifra em cima (C, G7, F♯°, Am/C); intervalo de 2 notas mostra os dois nomes em cima. Liga/desliga como as anotações e decide se sai no PDF.
- **Copiar, colar e repetir** (Ponteiro): toque num espaço vazio do compasso para selecionar; barra com Copiar, Colar (troca o conteúdo do trecho), Repetir logo depois (vai para o próximo compasso vazio, no espaço livre da linha ou na linha seguinte; nunca escreve por cima de notas), Linha inteira (copiar/colar/repetir a linha; repetir cria uma linha igual embaixo), Apagar. Ligaduras e barras de colcheia vão junto. Delete apaga o trecho; Desfazer volta.

## Listas de culto
- Criar (título, data, hora, responsável, observação), escolher músicas, tom do culto por música, reordenar, clonar, "Abrir em" cifra/partitura/letra, modo culto com próxima/anterior, próximo culto no Início.
- **Slides** (botão na lista aberta, todos podem gerar): PowerPoint (.pptx) para o computador da projeção. Letra que sai da cifra, **na ordem do roteiro** (refrão repetido gera os slides de novo; Solo/Interlúdio no meio viram tela vazia; intro fica no slide do título). Até 2 / 4 linhas ou parte inteira por slide (a estrofe longa divide igual: 6 → 3 + 3), slide de título, tela vazia no começo e entre as músicas, nome da parte no canto, maiúsculas. **5 modelos** pensados para projetor fraco e sala clara (fundo muito escuro ou muito claro atrás da letra, letra em negrito, cor e enfeite só nas bordas): Clássico, Manhã, Noite, Igreja, Aurora (fontes que o Windows já tem; sem logo). Botão **Simular projetor fraco** na prévia. Prévia de todos os slides, slide grande com setas, notas do apresentador ("Refrão (2ª vez) · Depois: 2ª Estrofe"). No APK abre a janela de enviar; no navegador baixa o arquivo. O editor guarda as escolhas na lista; a última escolha vira o padrão.

## Slides › Enviar pelo WhatsApp
- Na tela de Slides, o botão **WhatsApp** gera o .pptx e abre o WhatsApp direto na escolha do contato (plugin nativo `WhatsApp`).
- **WhatsApp da sonoplastia** (opcional, guardado no aparelho): com o número, o WhatsApp tenta abrir já na conversa.
- Sem WhatsApp no aparelho (ou no navegador), abre o compartilhar comum / baixa o arquivo.

## Roteiro do arranjo
- Ordem das partes (Intro, estrofes, refrão quantas vezes, Final) na cifra (`{x_roteiro: …}`) ou só num culto.
- **A cifra e a letra aparecem na ordem do roteiro** (começar pelo refrão, repetir, pular partes). Parte com letra repetida aparece **por extenso**, marcada "2ª vez"; parte só instrumental repetida em seguida fica com ×N; parte sem letra escrita (Solo, Final) vira uma marca no lugar. Em cifra importada, o parágrafo sem nome depois de uma linha em branco continua na mesma parte. Botão das setas: **como está escrita**. Tocar no chip rola até aquela vez da parte.
- As anotações feitas na ordem do roteiro ficam separadas das feitas na cifra como está escrita (os trechos mudam de lugar). Mudou o roteiro: aparece o aviso de que a cifra mudou desde as anotações.
- Os slides seguem o mesmo roteiro. A partitura vai seguir a mesma lógica depois.

## Configurações
- Meu instrumento; Modo (claro, escuro, seguir o aparelho); Estilo (Simples, Moderno, Retrô); Contorno; Folha da partitura (Clássica, Creme, Suave, Palco, Retrô); Fonte; Cor de destaque; Salvar / Restaurar padrão.

## Android (APK)
- Botão voltar inteligente, compartilhar, tela acesa, tela cheia imersiva, ícone e nome "IASD Música".

## Ainda não (planejado)
- Importar foto/PDF de partitura (OMR); sincronizar e publicar no Drive; acervo de cifras; publicar os slides na pasta Slides do Drive; grade do maestro e partes com transposição; letra na pauta.
