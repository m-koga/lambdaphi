<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manual do usuário do LambdaPhi

Simulador de controle moderno

<!-- BEGIN:version -->
**Versão 1.34.4** (2026-12-24)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | [Español](manual.es.md) | Português | [Русский](manual.ru.md)
<!-- END:langs -->

> Este manual é o que o botão **Ajuda** do simulador abre. Os nomes da tela são os que a página em português mostra. As capturas de tela estão apenas na versão exibida no GitHub.

## Índice

<!-- BEGIN:toc -->
- [1. Introdução](#1-introdução)
  - [1.1 O que é o LambdaPhi](#11-o-que-é-o-lambdaphi)
  - [1.2 O que é preciso](#12-o-que-é-preciso)
  - [1.3 Como os nomes são escritos](#13-como-os-nomes-são-escritos)
- [2. Início rápido](#2-início-rápido)
- [3. A tela](#3-a-tela)
  - [3.1 Cabeçalho e barra de ferramentas](#31-cabeçalho-e-barra-de-ferramentas)
  - [3.2 Painel de configurações](#32-painel-de-configurações)
  - [3.3 Painéis](#33-painéis)
  - [3.4 Mover os painéis e mudar seu tamanho](#34-mover-os-painéis-e-mudar-seu-tamanho)
- [4. Configurar o sistema](#4-configurar-o-sistema)
  - [4.1 Sistemas de exemplo](#41-sistemas-de-exemplo)
  - [4.2 Escrever matrizes](#42-escrever-matrizes)
  - [4.3 Entrar com uma função de transferência](#43-entrar-com-uma-função-de-transferência)
  - [4.4 Estado inicial, referência (entrada) e tempo final](#44-estado-inicial-referência-entrada-e-tempo-final)
- [5. Ler os painéis](#5-ler-os-painéis)
  - [5.1 Resposta temporal e movimento](#51-resposta-temporal-e-movimento)
  - [5.2 Plano de fase](#52-plano-de-fase)
  - [5.3 Autovalores e estabilidade](#53-autovalores-e-estabilidade)
  - [5.4 Função de transferência](#54-função-de-transferência)
  - [5.5 Controlabilidade e observabilidade](#55-controlabilidade-e-observabilidade)
  - [5.6 Modos](#56-modos)
  - [5.7 Resposta em frequência (diagrama de Bode)](#57-resposta-em-frequência-diagrama-de-bode)
  - [5.8 Passos do cálculo (à mão)](#58-passos-do-cálculo-à-mão)
  - [5.9 Mudança de coordenadas x = Tz](#59-mudança-de-coordenadas-x--tz)
  - [5.10 Função de Lyapunov V(x) = xᵀPx](#510-função-de-lyapunov-vx--xᵀpx)
- [6. Projetar o controle](#6-projetar-o-controle)
  - [6.1 Realimentação de estados e alocação de polos](#61-realimentação-de-estados-e-alocação-de-polos)
  - [6.2 Controle ótimo (LQR)](#62-controle-ótimo-lqr)
  - [6.3 Servossistemas](#63-servossistemas)
  - [6.4 Perturbação e erro de modelo](#64-perturbação-e-erro-de-modelo)
  - [6.5 Observador](#65-observador)
  - [6.6 Controle digital](#66-controle-digital)
  - [6.7 Várias entradas e várias saídas](#67-várias-entradas-e-várias-saídas)
  - [6.8 Especificações de projeto](#68-especificações-de-projeto)
  - [6.9 Polos dominantes (aproximação de segunda ordem)](#69-polos-dominantes-aproximação-de-segunda-ordem)
  - [6.10 Lugar dos polos quando um parâmetro varia](#610-lugar-dos-polos-quando-um-parâmetro-varia)
  - [6.11 Varredura de parâmetros](#611-varredura-de-parâmetros)
- [7. Escrever as entradas: resumo](#7-escrever-as-entradas-resumo)
- [8. Tarefas de projeto e exercícios de autoavaliação](#8-tarefas-de-projeto-e-exercícios-de-autoavaliação)
  - [8.1 As tarefas](#81-as-tarefas)
  - [8.2 Fazer uma tarefa](#82-fazer-uma-tarefa)
  - [8.3 Projeto de referência](#83-projeto-de-referência)
  - [8.4 Em aula](#84-em-aula)
  - [8.5 Exercícios de autoavaliação](#85-exercícios-de-autoavaliação)
- [9. Salvar e compartilhar](#9-salvar-e-compartilhar)
- [10. O livro](#10-o-livro)
<!-- END:toc -->

## 1. Introdução

### 1.1 O que é o LambdaPhi

O LambdaPhi (λΦ: o autovalor λ e a matriz de transição de estados Φ) é um simulador de equações de estado que funciona no navegador. Escolhe-se um sistema

dx/dt = A x + B u,   y = C x + D u

entre exemplos (motor de corrente contínua, massa-mola-amortecedor, pêndulo invertido sobre carrinho, sistema de quatro tanques) ou escrevem-se as matrizes A, B, C, D, e vê-se sua resposta, seus autovalores, sua função de transferência, sua controlabilidade e sua observabilidade. Projetam-se realimentação de estados (alocação de polos e LQR), servossistemas, observadores, controle digital e o controle de sistemas com várias entradas e várias saídas, e vê-se a resposta na hora. As tarefas de projeto dão um problema diferente para cada número e avaliam se um projeto atende às especificações.

Foi feito para um curso de controle moderno e para o livro *Hands-On Modern Control*; é o aplicativo irmão do SigmaOmega, o simulador de controle clássico.

### 1.2 O que é preciso

Um único arquivo HTML, que funciona sem instalação em um Chrome, Edge, Firefox ou Safari recente. Tudo é calculado no navegador; as configurações não são enviadas a lugar nenhum. Os links da edição web do livro abrem o simulador com as configurações de um exemplo ou de um problema. As fórmulas dos painéis (matrizes, funções de transferência, …) são compostas pelo MathJax quando há rede, e mostradas como texto quando não há.

### 1.3 Como os nomes são escritos

Os nomes que aparecem na tela são escritos em **negrito**. Os itens das configurações são escritos “subtítulo › item” (por exemplo **Controle › Tipo**), ou “grupo › item” em um grupo sem subtítulo (por exemplo **Perturbação › Tipo**).

## 2. Início rápido

1. Escolha **Pêndulo invertido sobre carro** em **Tipo › Modelo**, escreva `[0; 0.1; 0; 0]` em **Estado inicial › x(0)**, mostre **Referência (entrada)** com **Sistema** e escolha **Nenhuma (resposta livre)** em **Tipo**: o pêndulo parte inclinado 0,1 rad.
2. Veja a **Resposta temporal** e a **Animação**: a posição vertical é instável e o pêndulo cai. **Polos e zeros** mostra um autovalor de A com parte real positiva.
3. Mostre **Controlador** com **Sistema**, escolha **Realimentação de estados u = −Kx + v** em **Controle › Tipo** e escreva `-2, -3, -2±1j` em **Polos**. O ganho K que coloca ali os polos da malha fechada é calculado, e o pêndulo volta a ficar em pé.
4. Volte a **Planta** (**Sistema**) e marque **Tipo › Comparar com o modelo antes da linearização** para traçar pontilhada a resposta das próprias equações do movimento. Incline mais o pêndulo para ver onde ela se afasta do modelo linear.
5. **Arquivo › Copiar link** dá um link que abre essas configurações.

<!-- shot: overview -->
![Resposta livre do pêndulo invertido](img/overview.pt.png)

## 3. A tela

### 3.1 Cabeçalho e barra de ferramentas

O cabeçalho traz o nome, a escolha do idioma (os dez idiomas do SigmaOmega: 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; este manual está escrito em cada um deles) e a versão (num celular, apenas o nome e o idioma). Os botões da barra de ferramentas:

| Botão | O que faz |
|---|---|
| **Arquivo** | Menu: **Abrir arquivo** (abre as configurações de um arquivo salvo), **Salvar em arquivo** (salva as configurações num arquivo JSON), **Copiar link** (copia um link cujo endereço contém as configurações), **Nome e enunciado do cenário** (capítulo 9), **Comparar e redefinir** (guarda respostas para comparar; capítulo 9), **Restaurar padrões** (volta todas as configurações aos primeiros valores) e **Exportar resultados** (resposta temporal, autovalores e polos, resposta em frequência, diagrama de blocos e matrizes em arquivos; capítulo 9) |
| **Gráficos** | Escolhe os outros painéis exibidos: **Diagrama de blocos**, **Equação de estado**, **Função de transferência**, **Resposta temporal**, **Resposta em frequência (diagrama de Bode)**, **Plano de fase**, **Animação** e **Lugar dos polos quando um parâmetro varia** (a lista fica aberta enquanto você escolhe vários). No início só **Resposta temporal**, **Diagrama de blocos** e **Equação de estado** são exibidos. Um painel que as configurações não usam só aparece quando é usado. Os painéis escolhidos ficam no link e no arquivo, e **Restaurar padrões** traz de volta os primeiros. Os painéis dos exercícios não estão neste menu: um exercício escolhido em **Exercícios** exibe seu painel |
| **Sistema** | Escolhe a parte exibida no painel de configurações (planta, controlador, referência (entrada), perturbação, ruído de medição, saturação do atuador, especificações de projeto) (3.2) |
| **Análise e projeto** | Escolhe os painéis de análise e projeto: **Polos e zeros**, **Modos (modos próprios)**, **Controlabilidade e observabilidade**, **Realimentação de estados**, **Observador**, **Controle digital**, **Especificações de projeto**, **Polos dominantes (aproximação de segunda ordem)**, **Varredura de parâmetro**, **Mudança de coordenadas x = Tz**, **Função de Lyapunov V(x) = xᵀPx** e **Passos do cálculo (à mão)** (a lista fica aberta enquanto você escolhe vários). Um painel que as configurações não usam só aparece quando é usado |
| **Exercícios** | Menu: os exercícios de autoavaliação (quinze tipos) e as tarefas de projeto (quatro tipos) sob títulos numerados na ordem dos capítulos do livro (**1. Modelos e suas soluções** a **9. Tarefas de projeto**); escolha um, ou **Nenhum (sem exercício)**. Numa janela pequena há menos colunas e o resto rola; uma tarefa de projeto configura sua planta e condições (o controle é apagado) e exibe o painel **Tarefa de projeto**, um exercício de autoavaliação exibe o painel **Exercício de autoavaliação** (capítulo 8) |
| **Exibição** | Menu: os arranjos **1 coluna**, **2 colunas** e **Lado a lado**, e **Redefinir o layout** (volta o arranjo e o tamanho dos painéis, e a largura das configurações, ao primeiro estado) (3.4) |
| **Ajuda** | Abre este manual |

### 3.2 Painel de configurações

Como no SigmaOmega, **≪** na faixa acima das configurações as recolhe num botão estreito **≫ Configurações** (os painéis ficam mais largos), e esse botão as mostra de novo; **⇔** as alarga para meia janela, e um segundo clique devolve a primeira largura. Com as configurações recolhidas, escolher uma parte em **Sistema** ou clicar numa parte do diagrama de blocos também as mostra. O painel de configurações à esquerda mostra uma das partes do sistema de controle; como no SigmaOmega, escolhe-se com **Sistema** na barra de ferramentas: **Planta** (com os subtítulos **Sistema**, **Estado inicial** e **Planta simulada**), **Controlador** (**Controle**, **Observador**, **Controle digital**), **Referência (entrada)**, **Perturbação**, **Ruído de medição** e **Saturação do atuador**. No início, **Planta** é exibido. A parte exibida também fica no link e no arquivo, e clicar numa parte do diagrama de blocos mostra sua parte das configurações. Por quanto tempo a resposta é calculada (o tempo final) ajusta-se no painel **Resposta temporal**. Tudo é recalculado a cada mudança. Quando uma expressão ou matriz não pode ser lida, o motivo aparece em vermelho abaixo dela.

### 3.3 Painéis

Os painéis à direita; alguns aparecem com a função que os usa.

| Painel | O que mostra |
|---|---|
| **Tarefa de projeto n: …** | O número da tarefa de projeto, os botões **Iniciar a tarefa** e **Projeto de referência**, o problema, os requisitos e especificações com sua avaliação (capítulo 8) |
| **Exercício de autoavaliação n: …** | O número do exercício de autoavaliação, o problema, as caixas de resposta, Verificar, os passos, Experimentar no simulador (8.5) |
| **Especificações de projeto** | Cada especificação de projeto com seu valor e ✓ ou ✗, e se todas são atendidas (6.8) |
| **Lugar dos polos** | Os polos quando um parâmetro varia de 1/100 a 100 vezes seu valor, o valor apontado, um clique o coloca nas configurações (6.10) |
| **Varredura de parâmetro** | As respostas para vários valores de um parâmetro traçadas juntas, e uma tabela de polos, estabilidade, sobressinal, tempo de acomodação, maior \|u\| e especificações; um clique numa linha coloca seu valor nas configurações (6.11) |
| **Polos dominantes (aproximação de segunda ordem)** | Os polos dominantes, os valores pelas fórmulas e medidos na resposta, se a aproximação vale, polos a partir de ζ e ωn (6.9) |
| **Resposta temporal** | Estados, saídas e entradas em função do tempo; as caixas acima escolhem o que é traçado |
| **Animação** | Uma imagem do sistema de exemplo em movimento; **Reproduzir** e o controle deslizante movem o tempo |
| **Diagrama de blocos** | O diagrama de blocos de todo o sistema: a planta (A, B, C, D), o controlador (realimentação de estados, observador), a referência, a perturbação, o ruído e o segurador de ordem zero. Só as partes usadas pelas configurações são traçadas; com controle digital o controlador fica num quadro tracejado. Clicar numa parte mostra suas configurações |
| **Plano de fase** | A trajetória de dois estados (escolhidos em **Horizontal** e **Vertical**) |
| **Polos e zeros** | Num mesmo plano complexo, os autovalores de A (com controle, os polos da malha fechada) e os zeros da função de transferência escolhida; uma tabela dos autovalores com a estabilidade, e outra dos zeros |
| **Resposta em frequência (diagrama de Bode)** | Ganho e fase da planta, da malha fechada ou da malha, com as margens de ganho e de fase da malha (5.7) |
| **Modos** | Uma tabela de autovalores, autovetores e coeficientes; o movimento em cada modo e sua soma; x(0) colocado sobre um autovetor (5.6) |
| **Realimentação de estados** | O ganho K, o polinômio característico da malha fechada, o maior \|u\|, os valores medidos de um servossistema, P e o custo do LQR |
| **Observador** | O ganho L do observador, seus polos, o erro de estimação |
| **Controle digital** | A_d, B_d, o plano z, a função de transferência pulsada, o controlador como programa |
| **Função de transferência** | Apenas a função de transferência de uma entrada para uma saída; com várias entradas e saídas, também a matriz de transferência |
| **Controlabilidade e observabilidade** | Os postos das matrizes de controlabilidade e de observabilidade, o teste para cada autovalor, as formas canônicas |
| **Equação de estado** | As A, B, C, D em uso |

Todos os gráficos se manuseiam do mesmo jeito:

- **Zoom**: gire a roda sobre um gráfico (em torno do ponteiro; <kbd>Shift</kbd>: só na horizontal, <kbd>Alt</kbd>: só na vertical; o plano complexo e o plano de fase mantêm a mesma escala nos dois eixos).
- **Mover**: arraste o gráfico (no gráfico dos autovalores, um polo agarrado é movido no lugar).
- **Gráfico inteiro**: dê um clique duplo nele. Uma faixa ampliada é mantida quando as configurações mudam, até que o gráfico inteiro seja mostrado de novo.
- **Botões**: com o ponteiro sobre um gráfico, aparecem no canto superior direito **＋**, **−**, **Ajustar** e **PNG** (salvar como imagem; capítulo 9). **Ajustar** fica destacado enquanto o gráfico está ampliado.
- **Dica**: o ponteiro perto de um ponto de uma curva ou de um polo × mostra seus valores (eixo horizontal e vertical; no plano complexo, parte real e imaginária) e o nome da curva.

### 3.4 Mover os painéis e mudar seu tamanho

Como no SigmaOmega, os painéis se movem e mudam de tamanho. Ficam em linhas, até quatro lado a lado; no primeiro arranjo o diagrama de blocos fica no alto.

- **Fechar**: o **×** no canto superior direito de um painel o fecha (escolha-o em **Gráficos** ou **Análise e projeto** para mostrá-lo de novo).
- **Arranjos predefinidos**: **1 coluna** (um painel por linha), **2 colunas** (dois por linha) e **Lado a lado** (até quatro por linha) em **Exibição**. O diagrama de blocos, quando exibido, fica na linha de cima, e os painéis não exibidos vêm depois. As larguras são igualadas; as alturas são mantidas.
- **Mover**: arraste o ⠿ no canto superior esquerdo de um painel. Solto ao lado de outro painel, entra na linha dele; solto entre duas linhas (perto da borda superior ou inferior de um painel), forma sua própria linha. Uma linha azul mostra onde vai cair. Com ⠿ selecionado, as setas também o movem (← → dentro da linha, ↑ ↓ para a linha de cima ou de baixo).
- **Telas estreitas**: quando a janela estreita, os painéis ficam à direita das configurações o máximo possível (as configurações estreitam primeiro, até 220 px); com 640 px de largura ou menos, uma faixa embaixo alterna entre configurações e gráficos.
- **Abaixo das configurações**: como no SigmaOmega, o **⇤** à direita do título de um painel o coloca abaixo do painel de configurações, na largura dele. Arrastar o ⠿ sobre o painel de configurações faz o mesmo, entre os painéis que já estão lá. Ali, **⇥** o devolve ao seu lugar entre os gráficos, como arrastá-lo de volta (↑↓ mudam sua ordem abaixo das configurações). Entre os gráficos fica sempre pelo menos um painel (o **⇤** do último fica indisponível). Recolher as configurações oculta os painéis abaixo delas. O painel do exercício escolhido no menu **Exercícios** (tarefa de projeto ou exercício de autoavaliação) aparece sozinho no alto dos gráficos à direita; movido para outro lugar, fica lá até que outro exercício seja escolhido.
- **Numa janela separada**: como no SigmaOmega, o **⧉** à direita do título de um painel o move para uma nova janela do navegador; as partes do painel de configurações (planta, controlador, referência, …) se movem do mesmo modo com o **⧉** no canto superior direito, e este manual com o **⧉** da sua faixa (**↩** os traz de volta). Cada um deixa no painel de configurações um aviso (visível quando sua parte está escolhida em Sistema) com botões para mostrar a janela ou trazê-lo de volta. Na nova janela ele a ocupa inteira (largura e altura), é redesenhado quando as configurações mudam, e seus gráficos se ampliam, se movem e têm dicas como na página. **↩** na janela, ou fechar a janela, o devolve ao seu lugar (o mesmo se for ocultado ou se as configurações deixarem de usá-lo). Entre os gráficos fica sempre pelo menos um painel. As janelas fecham com a página; as que estavam abertas então reabrem no seu lugar com **Exibição › Reabrir as janelas separadas** (o navegador pode abrir só uma por clique: escolha de novo para as demais). Uma mensagem avisa se o navegador bloquear janelas pop-up.
- **Altura**: arraste a borda inferior de um painel para mudar sua altura: a do desenho (inclusive o diagrama de blocos), ou do corpo de um painel de texto e tabelas, que rola por dentro se for mais curto que seu conteúdo.
- **Largura**: arraste a divisória entre dois painéis lado a lado para repartir a largura. Cada painel tem sua largura mínima (seu gráfico ou tabela continua legível, ou a largura do seu conteúdo, se maior) e não fica mais estreito. Quando a janela é estreita demais para os painéis de uma linha na largura mínima, só essa linha os empilha. Ao mover um painel, a página rola perto do alto ou do pé da janela. A borda direita das configurações, ou o **⇔** acima dela, fixa a largura das configurações.

Bordas e divisórias também se movem com as setas, e um clique duplo devolve o primeiro tamanho; Esc durante um arrasto desfaz tudo. O arranjo fica guardado no navegador para a próxima visita; **Exibição › Redefinir o layout** traz de volta o primeiro. Numa tela estreita os painéis ficam numa só coluna.

**Barra de menus**: os menus seguem a ordem do SigmaOmega. Cada menu mostra um ícone quando todos cabem numa linha com o ícone; senão os ícones somem, e se ainda assim os nomes não couberem, os menus tomam nomes curtos (**Sistema**, **Análise**, **Gráficos**, **Exibição**). Na janela mais estreita, **Ajuda** é só o ícone ?.

**Celular** (640 px de largura ou menos): uma faixa embaixo com **Configurações** e **Gráficos** mostra o painel de configurações ou os painéis. Escolher uma parte em **Sistema** mostra as configurações; escolher um painel em **Gráficos** ou **Análise e projeto** mostra os gráficos. O ⠿ e as bordas não são exibidos.

## 4. Configurar o sistema

### 4.1 Sistemas de exemplo

Escolha em **Tipo › Modelo**. Os parâmetros começam nos valores da tabela e se mudam abaixo. Mais abaixo, **Estados** diz o que é fisicamente cada estado x₁, x₂, …, com sua unidade.

| Modelo | Estados | Entradas | Saídas | Parâmetros |
|---|---|---|---|---|
| Motor CC | ω, i | v | ω | J, b, K, R, L |
| Massa-mola-amortecedor | x, v | f | x | m, c, k |
| Pêndulo invertido sobre carro | x, θ, ẋ, θ̇ | f | x, θ | M, m, l, g |
| Sistema de quatro tanques | h1 … h4 | v1, v2 | h1, h2 | S, a, k, γ1, γ2, v0, g |

O pêndulo invertido sobre carrinho é linearizado em torno da posição vertical, e o sistema de quatro tanques em torno do seu ponto de operação. Para os dois, **Comparar com o modelo antes da linearização** traça pontilhada a resposta das equações do movimento antes da linearização (Runge–Kutta). Com realimentação de estados ou um servossistema, o mesmo controlador age também sobre esse modelo. Os estados e saídas do sistema de quatro tanques são desvios do ponto de operação, e seu **Tempo final** começa em 300 s.

**Editar como matrizes** passa para o sistema **Matrizes (digitar A, B, C, D)** copiando as matrizes do exemplo, para editá-las.

### 4.2 Escrever matrizes

Com **Matrizes (digitar A, B, C, D)** escrevem-se A, B, C, D:

- espaços ou vírgulas entre os elementos de uma linha, ponto e vírgula entre linhas: `[0 1; -2 -3]` (os `[ ]` externos podem ser omitidos);
- um elemento pode ser uma expressão (`2*pi`, `sqrt(2)`, `1e-3`), mas não o símbolo de um parâmetro;
- uma D vazia é a matriz nula. Até 20 estados.

### 4.3 Entrar com uma função de transferência

Com **Função de transferência N(s)/D(s)** escrevem-se os coeficientes do numerador e do denominador em potências decrescentes de s, por exemplo `[1 3 2]`. **Realização** escolhe a **Forma canônica controlável** ou a **Forma canônica observável** para A, B, C, D.

### 4.4 Estado inicial, referência (entrada) e tempo final

- **Estado inicial › x(0)**: por exemplo `[1; 0]` (linha ou coluna). Vazio: zero.
- **Referência (entrada) › Tipo**: **Nenhuma (resposta livre)**, **Degrau**, **Impulso**, **Seno**, **Rampa**. Com várias entradas, **Aplicada a** escolhe uma. Num servossistema a entrada é a referência r.
- **Tempo final (s)** no painel **Resposta temporal**: por quanto tempo a resposta é calculada.

A resposta nos instantes de amostragem é exata: é calculada com a exponencial de matriz do sistema ampliado com o sistema que gera a entrada.

## 5. Ler os painéis

### 5.1 Resposta temporal e movimento

A **Resposta temporal** traça as grandezas escolhidas (**Estados**, **Saídas**, **Entradas**) em função do tempo. A resposta do modelo antes da linearização e a estimativa do observador são sobrepostas; a legenda diz o tipo de cada linha. A **Animação** desenha o sistema de exemplo no estado do instante do controle deslizante.

### 5.2 Plano de fase

A trajetória com dois estados como eixos. Para um sistema de dois estados, setas mostram a direção de dx/dt e retas a dos autovetores: partindo sobre um autovetor de um autovalor real, o estado se aproxima (ou se afasta) da origem ao longo dessa direção.

### 5.3 Autovalores e estabilidade

**Polos e zeros** traça os autovalores como × no plano complexo e dá suas partes real e imaginária numa tabela. O sistema é assintoticamente estável quando todas as partes reais são negativas. Com controle, os polos da malha fechada são os × vermelhos e os autovalores de A ficam em outra cor; com um observador, seus polos são × azuis e a tabela dá os polos de toda a malha. No mesmo plano, os zeros da função de transferência escolhida no painel **Função de transferência** são traçados como ○, e uma segunda tabela dá suas partes real e imaginária.

### 5.4 Função de transferência

A **Função de transferência** dá apenas a função de transferência da entrada escolhida para a saída (com várias entradas e saídas, também a matriz de transferência). Seus zeros (○) são traçados com os autovalores no painel **Polos e zeros** e listados ali; quando um polo e um zero coincidem, esse painel diz que uma parte do sistema não é excitada por esta entrada ou não é vista nesta saída (capítulo 6 do livro). Os valores medidos da resposta ao degrau estão nos painéis **Especificações de projeto** e **Polos dominantes (aproximação de segunda ordem)**.

### 5.5 Controlabilidade e observabilidade

As matrizes de controlabilidade e de observabilidade, seus postos e a conclusão, e o teste para cada autovalor (teste PBH). Para uma entrada e uma saída, também as formas canônicas controlável e observável; **Usar estas matrizes** passa para essa forma.

Um autovalor não controlável fica onde está seja qual for K, e um não observável seja qual for o ganho L do observador; o gráfico de **Polos e zeros** envolve os primeiros com um quadrado tracejado e os segundos com um losango tracejado. A alocação de polos (e o observador) os mantém: escreva-os entre os polos e os da parte controlável (observável) são alocados com os demais; senão o texto dos polos os nomeia. Um polo envolvido não pode ser arrastado; pressioná-lo diz o motivo.

### 5.6 Modos

O painel **Análise e projeto › Modos (modos próprios)** escreve o movimento livre ẋ = F x a partir de x(0) (F = A sem controle, A − BK com realimentação de estados, a malha com o integrador e z(0) = 0 para um servossistema com integrador; referência nula) como uma soma de modos x(t) = Σ cᵢ e^{λᵢt} vᵢ. A tabela dá para cada modo o autovalor λᵢ (com a constante de tempo τ se real, ζ e ωn para um par complexo), o autovetor vᵢ (de comprimento um, seu maior elemento real positivo) e o coeficiente c = V⁻¹ x(0) (V: os autovetores lado a lado). Um par complexo é um único modo 2 Re(c e^{λt} v), que oscila.

O gráfico traça, para o estado ou a saída escolhidos em **Mostrar**, o movimento em cada modo (tracejado) e sua soma (contínuo, e^{Ft} x(0)). **x(0) = v** numa linha coloca esse autovetor (sua parte real para um par) em x(0), de modo que o movimento livre tenha só esse modo (não oferecido com integrador). Quando um autovalor múltiplo tem menos autovetores independentes que sua multiplicidade (um bloco de Jordan, por exemplo dois polos iguais alocados num sistema de uma entrada), o movimento tem termos t e^{λt} e não é uma soma de modos: só os autovalores são dados. Com um observador, o painel mostra os modos da realimentação de estados (o erro x − x̂ tem os de A − LC); com controle digital, os do projeto em tempo contínuo.

### 5.7 Resposta em frequência (diagrama de Bode)

O painel **Gráficos › Resposta em frequência (diagrama de Bode)** traça o ganho (dB) e a fase (°) de G(jω) = C(jωI − A)⁻¹B + D em dois gráficos, um acima do outro, em função da frequência angular ω num eixo logarítmico, de duas décadas abaixo dos autovalores a duas décadas acima. **De** escolhe:

- **Planta P(s)**: da entrada para a saída escolhidas em **Da entrada** e **Para a saída** (a mesma escolha do painel da função de transferência).
- **Malha fechada** (com controle): da entrada v da realimentação de estados, ou da referência r de um servossistema, para a saída. Um servossistema tem 0 dB nas baixas frequências (sem erro em regime permanente).
- **Malha L(s) (aberta na entrada)** (planta de uma entrada com controle): a malha aberta na entrada da planta, L(s) = K(sI − A)⁻¹B; com integrador, [K Kz] do sistema ampliado; com observador, −C(s)P(s) com o controlador C(s) da saída para a entrada. Os zeros de 1 + L(s) são os polos da malha fechada. Dá a **Margem de ganho** (−|L| em dB onde a fase é −180°) e a **Margem de fase** (180° + ∠L onde |L| = 0 dB) com seu ω, e traça tracejados 0 dB, −180° e os cruzamentos. ∞ quando não há cruzamento (a malha de um LQR tem pelo menos 60° de margem de fase e margem de ganho infinita).

Com controle digital só a planta é traçada. A dica do gráfico dá ω em rad/s.

### 5.8 Passos do cálculo (à mão)

O painel **Análise e projeto › Passos do cálculo (à mão)** mostra passo a passo como os resultados dos outros painéis são obtidos à mão, com os números do sistema das configurações (com erro de modelo, os do modelo de projeto). Escolha o cálculo em **Cálculo**:

- **Polinômio característico e autovalores**: a matriz sI − A, seu determinante det(sI − A) (para dois estados, via tr A e det A), suas raízes e o que dizem sobre a estabilidade.
- **Função de transferência C(sI − A)⁻¹B + D**: o denominador det(sI − A), a matriz adjunta adj(sI − A) (uma matriz de polinômios), o numerador C adj(sI − A) B e G(s) com D somada; com várias entradas ou saídas, da entrada para a saída escolhidas no painel da função de transferência. As raízes comuns ao numerador e ao denominador são indicadas: elas se cancelam, e esses autovalores não são controláveis por essa entrada ou não são observáveis nessa saída.
- **Matriz de controlabilidade e seu posto**, **Matriz de observabilidade e seu posto**: cada bloco (AB, A²B, …; CA, CA², …) como produto, a matriz montada, seu determinante quando quadrada, o posto e a conclusão.
- **Alocação de polos (fórmula de Ackermann)** (realimentação de estados, ou servossistema com pré-compensação, de uma entrada com K pelos polos): α(s) a partir dos polos, U<sub>c</sub> e sua inversa, α(A), K = [0 ⋯ 0 1] U<sub>c</sub><sup>−1</sup> α(A) e a verificação det(sI − A + BK) = α(s).
- **Ganho do observador (fórmula de Ackermann)** (observador de ordem completa de uma saída): o mesmo com U<sub>o</sub>, L = α(A) U<sub>o</sub><sup>−1</sup> [0 ⋯ 0 1]<sup>T</sup> e det(sI − A + LC).

Os números são os que os outros painéis mostram, de modo que os passos servem para conferir um cálculo à mão. Fórmulas largas rolam de lado.

### 5.9 Mudança de coordenadas x = Tz

O painel **Análise e projeto › Mudança de coordenadas x = Tz** escreve o sistema num novo estado z com x = Tz: ż = T⁻¹AT z + T⁻¹B u, y = CT z + Du. Escolha T em **Coordenadas**:

- **Forma modal (autovetores)**: os autovetores como colunas de T, de modo que T⁻¹AT seja diagonal; um par complexo σ ± jω dá suas partes real e imaginária, e um bloco [σ ω; −ω σ]. Um autovalor múltiplo com autovetores de menos não tem forma modal.
- **Forma canônica controlável**, **Forma canônica observável** (uma entrada e uma saída, controlável ou observável): a T que dá essa forma.
- **Uma matriz T escrita**: qualquer matriz inversível n × n escrita em **T =**.

O painel dá T e as matrizes em z, e põe lado a lado o que não muda: os autovalores, a função de transferência (a escolhida no painel da função de transferência) e os postos das matrizes de controlabilidade e de observabilidade, cada um com um ✓. O gráfico mostra os estados z(t) = T⁻¹x(t) da resposta temporal: diferem de x(t), mas a saída y(t) é a mesma. **Usar estas matrizes** passa o sistema para as matrizes em z.

### 5.10 Função de Lyapunov V(x) = xᵀPx

O painel **Análise e projeto › Função de Lyapunov V(x) = xᵀPx** resolve a equação de Lyapunov FᵀP + PF = −Q para a matriz F do movimento livre (A sem controle; a malha fechada com realimentação de estados ou um servossistema, a F do painel dos modos) e uma Q definida positiva escrita em **Q =** (vazia: a identidade; basta uma linha dos seus elementos diagonais). Dá P, seus autovalores e a conclusão: P é definida positiva exatamente quando o sistema é assintoticamente estável, e então V(x) = xᵀPx decresce ao longo de todo movimento (dV/dt = −xᵀQx). Traça V(x(t)) ao longo do movimento livre a partir de x(0) e, com dois estados, curvas de nível V = c tracejadas com o movimento, que as cruza para dentro.

## 6. Projetar o controle

### 6.1 Realimentação de estados e alocação de polos

Escolha **Realimentação de estados u = −Kx + v** em **Controle › Tipo**. O **Ganho K** é obtido de três maneiras:

- **Alocação de polos**: escreva os polos da malha fechada em **Polos**, por exemplo `-2, -3, -1±2j` (± dá um par conjugado). Com uma entrada, K é obtido pela fórmula de Ackermann. Os polos também se arrastam: os × vermelhos do gráfico dos autovalores.
- **Digitar K**: escreva K como uma matriz.
- **LQR (ponderações Q, R)**: seção 6.2.

A entrada configurada em **Referência (entrada)** torna-se v, somada a −Kx. O painel **Realimentação de estados** dá K, o polinômio característico det(sI − A + BK) da malha fechada e o maior \|u\|.

Com várias entradas, **Várias entradas** escolhe **O menor ganho encontrado** (entre ganhos obtidos de várias maneiras, o de menor norma de Frobenius) ou **Unir as entradas com pesos g** (u = g w junta as entradas numa só, e K = g k: o método do livro).

<!-- shot: feedback -->
![Realimentação de estados do pêndulo invertido](img/feedback.pt.png)

### 6.2 Controle ótimo (LQR)

Escolha **LQR (ponderações Q, R)** em **Ganho K** e escreva os pesos do custo J = ∫(xᵀQx + uᵀRu)dt: Q dos estados e R das entradas, como matrizes ou linhas dos seus elementos diagonais (`[1 10 1 1]`). O painel dá a solução P da equação de Riccati, o custo mínimo J = x(0)ᵀP x(0) a partir de x(0) e, para uma entrada, a menor diferença de retorno |1 + K(jωI − A)⁻¹B| (pelo menos 1: a condição do círculo). Num servossistema com integrador, Q tem n + 1 linhas, a última para a integral do erro.

### 6.3 Servossistemas

Escolha **Servo: pré-compensação** ou **Servo: integrador** em **Controle › Tipo**. A entrada configurada em **Referência (entrada)** torna-se a referência r, que a saída escolhida em **Saída seguida** segue.

- Pré-compensação: u = −Kx + N r, com N que faz o ganho estático igual a 1. Um erro de modelo ou uma perturbação deixa um erro em regime permanente.
- Integrador: u = −Kx + kI∫(r − y)dt, com K e kI pelos n + 1 polos do sistema ampliado (ou por LQR). Uma perturbação em degrau ou um erro de modelo não deixa erro em regime permanente.

O painel dá o valor final, o erro no fim, o sobressinal (em relação ao valor final), o tempo de subida, o tempo de acomodação e o maior \|u\|, medidos antes do início da perturbação. Os limites escritos em **Sistema › Especificações de projeto** recebem ✓ quando atendidos e ✗ quando não (6.8).

Com várias saídas, **Todas as saídas** em **Saída seguida** faz cada saída seguir sua própria referência (pré-compensação com a inversa do ganho estático, ou um integrador por saída).

### 6.4 Perturbação e erro de modelo

- **Perturbação**: d é somada à entrada da planta (a planta recebe u + d): seu **Tipo** (degrau, senoide), **Amplitude**, instante de início (**A partir do instante**) e, para uma senoide, **Frequência angular**.
- **Planta simulada › A planta difere do modelo usado no projeto**: a planta simulada recebe parâmetros próprios enquanto o projeto mantém o modelo, para testar a robustez do projeto.
- **Saturação do atuador**: com **Limitar cada entrada a |u| ≤ u_max**, a entrada calculada pelo controlador é limitada a ±**Maior entrada u_max** em cada entrada antes de chegar à planta. O observador e a resposta usam a entrada limitada. Não há anti-windup: um integrador continua integrando enquanto a entrada está limitada (vê-se seu windup).

### 6.5 Observador

Escolha **Observador de ordem completa** (n polos) ou **Observador de ordem reduzida** (n − p polos, p o número de saídas) em **Observador › Tipo** e escreva seus **Polos**. O observador estima o estado a partir da saída y e da entrada u; com controle, o controlador usa a estimativa x̂ em vez de x. **x̂(0)** é a estimativa inicial (vazia: zero). **Ruído de medição › Desvio padrão do ruído de medição** soma um ruído gaussiano à saída medida (mesmas configurações, mesmo ruído).

A resposta temporal traça também a estimativa. A tabela de polos dá os de toda a malha: os polos do controle e os do observador juntos (o princípio da separação). O painel **Observador** dá o ganho L, os polos, o erro de estimação no fim e a função de transferência do controlador que usa a estimativa. Os polos do observador se arrastam: os × azuis.

Abaixo, o painel traça o erro de estimação e = x − x̂ de cada estado em função do tempo. Para um observador de ordem completa ele segue ė = (A − LC)e: tende a zero com os polos do observador, sejam quais forem o controle e a entrada (com ruído ou erro de modelo não tende a zero). Com controle, a linha **Separação** verifica que os polos de toda a malha são os do controle e os do observador, de modo que os dois se projetam separadamente.

<!-- shot: observer -->
![Estimativa do observador](img/observer.pt.png)

### 6.6 Controle digital

Marque **Controle digital › Amostrar com um segurador de ordem zero**: o controlador mede nos instantes de amostragem t = kT, calcula a entrada e a mantém até a amostra seguinte, enquanto a planta se move em tempo contínuo.

- **Período de amostragem T**.
- **Projeto**: **Em tempo contínuo, depois amostrado** (os polos ou o K do projeto em tempo contínuo como estão) ou **Para o modelo em tempo discreto (polos em z)** (polos escritos em z, 0 para controle deadbeat; LQR com o custo Σ(xᵀQx + uᵀRu); observador preditor de ordem completa). Mudar de projeto reescreve os polos entre s e z por z = e^{sT}.
- **Atraso de uma amostra**: a entrada calculada é aplicada na amostra seguinte.
- **Resolução da conversão A/D**: a saída medida é arredondada aos seus passos.

O painel **Controle digital** dá A_d, B_d, o plano z com o círculo unitário (os autovalores de A_d e os polos da malha amostrada) e a função de transferência pulsada. A malha é estável quando todos os polos estão dentro do círculo unitário. Com um projeto em tempo contínuo, a resposta temporal traça também a resposta do controle em tempo contínuo. **Equações de atualização do controlador** escreve o controlador como programa em C ou Python (**Copiar**).

<!-- shot: digital -->
![Painel do controle digital](img/digital.pt.png)

### 6.7 Várias entradas e várias saídas

Para um sistema com várias entradas ou saídas (o sistema de quatro tanques, ou matrizes), o painel **Função de transferência** dá a matriz de transferência G(s), e o painel **Polos e zeros** seu ganho estático G(0) e a matriz de ganhos relativos Λ: uma diagonal perto de 1 significa pouca interação, e elementos fora da diagonal longe de 0 e de 1 uma interação forte. A alocação de polos é como em 6.1, os servossistemas como em 6.3.

<!-- shot: mimo -->
![Matriz de transferência do sistema de quatro tanques](img/mimo.pt.png)

### 6.8 Especificações de projeto

Escreva as especificações em **Sistema › Especificações de projeto** e veja sua verificação no painel **Análise e projeto › Especificações de projeto** (uma especificação deixada vazia não é verificada).

| Especificação | O que é medido |
| --- | --- |
| Sobressinal ≤ (%), tempo de subida ≤ (s), tempo de acomodação ≤ (s) | Num servossistema, a resposta da saída seguida (antes do início da perturbação); senão, a resposta ao degrau da entrada para a saída escolhida no painel **Função de transferência** (a da malha fechada com controle) |
| Erro \|r − y\| no fim ≤ | O erro do servossistema no tempo final |
| Maior \|u\| ≤ | Todas as entradas na resposta exibida |
| Amortecimento ζ ≥ | O menor amortecimento dos polos da malha fechada (de toda a malha com observador; trazidos de volta por s = ln z / T com controle digital) |
| Parte real ≤ −σ | A maior parte real dos mesmos polos |

O painel dá cada valor com ✓ ou ✗, e se todas são atendidas. O gráfico dos autovalores de **Polos e zeros** traça em verde tracejado a fronteira da região que ζ e σ permitem (duas semirretas a partir da origem e uma vertical), e a resposta temporal de um servossistema traça também tracejados o nível do maior sobressinal permitido e o tempo de acomodação quando traça saídas.

### 6.9 Polos dominantes (aproximação de segunda ordem)

O painel **Análise e projeto › Polos dominantes (aproximação de segunda ordem)** mostra os polos da malha fechada (sem controle, os autovalores de A) mais próximos do eixo imaginário como polos dominantes (um par complexo com ζ e ωn, ou um polo real com sua constante de tempo τ), e põe o sobressinal, o tempo de pico, o tempo de acomodação (2 %) e o tempo de subida (10–90 %) que as fórmulas do sistema de segunda ordem ωn²/(s² + 2ζωn s + ωn²) (ou de primeira ordem) preveem ao lado dos da resposta (a que serve para medir as especificações, 6.8). Diz que a aproximação vale quando os demais polos estão pelo menos 5 vezes mais longe que a parte real dos dominantes, que é grosseira entre 2 e 5 vezes, e que não vale abaixo disso; não leva em conta os zeros. O gráfico traça a resposta e a aproximação, ambas com valor final 1.

Abaixo, **Polos a partir de ζ e ωn** dá o par dominante −ζωn ± jωn√(1 − ζ²) e os demais polos de que o controle precisa (reais, em −5σ, −6σ, …). **A partir das especificações de projeto** toma ζ do sobressinal e ωn do tempo de acomodação escritos ali. **Alocar estes polos** os escreve como polos da realimentação de estados (passando para realimentação de estados se ainda não houver controle, como z = e^{sT} num projeto pelo modelo de tempo discreto).

### 6.10 Lugar dos polos quando um parâmetro varia

O painel **Gráficos › Lugar dos polos quando um parâmetro varia** traça como pontos os polos da malha fechada (sem controle, os autovalores de A) quando um parâmetro varia de 1/100 a 100 vezes seu valor atual (o equivalente do lugar das raízes paramétrico do SigmaOmega). Os pontos são claros para valores pequenos e escuros para grandes; os polos atuais são × vermelhos. **Parâmetro** oferece três tipos:

- **Ganho K × k**: o K projetado (e o ganho do integrador de um servossistema com integrador) vezes k, mantendo o projeto
- **Ponderação R × ρ (LQR)**: o R do LQR vezes ρ, reprojetado para cada ρ (um R menor poupa menos a entrada e leva os polos para a esquerda)
- os parâmetros do modelo de exemplo: o controlador é mantido e um parâmetro da planta muda (a robustez do projeto)

Aponte o lugar para ler abaixo do gráfico o valor (o fator) e seus polos; clique para colocar o valor nas configurações (K × k como K com **Digitar K**, R × ρ como R, um parâmetro do modelo como seu valor). Com controle digital, traça os polos no plano s do projeto em tempo contínuo.

### 6.11 Varredura de parâmetros

O painel **Análise e projeto › Varredura de parâmetro** dá até 8 valores a um parâmetro e executa as configurações com cada um para compará-los (o equivalente da varredura de parâmetros do SigmaOmega). **Parâmetro** oferece os mesmos tipos que o lugar dos polos (6.10): escreva em **Valores**, separados por vírgulas, os fatores de **Ganho K × k** e de **Ponderação R × ρ (LQR)** (do valor atual) ou os valores de um parâmetro do modelo de exemplo (no início 0,5, 1, 2 e 4 vezes seu valor atual).

O gráfico traça a resposta temporal da saída ou da entrada escolhida em **Mostrar** para cada valor na sua cor, e a tabela dá para cada valor os polos, a estabilidade, o sobressinal e o tempo de acomodação (da resposta que serve para medir as especificações, 6.8), o maior |u| e se todas as especificações são atendidas (✓/✗; — sem especificações). A linha do valor atual traz (atual). Um clique numa linha coloca seu valor nas configurações (como um clique no lugar dos polos). O parâmetro e os valores pertencem ao painel: não ficam nas configurações nem no link.

## 7. Escrever as entradas: resumo

| Campo | Escrita | Exemplo |
|---|---|---|
| Matrizes A, B, C, D, K | Espaços ou vírgulas numa linha, ponto e vírgula entre linhas | `[0 1; -2 -3]` |
| Vetores x(0), x̂(0) | Linha ou coluna | `[1; 0]`, `[1 0]` |
| Polos | Separados por vírgulas; ± para um par conjugado; z em projeto de tempo discreto | `-2, -3, -1±2j`, `0.5, 0` |
| Pesos Q, R | Matriz, ou linha dos elementos diagonais | `[1 10 1 1]`, `[0.1]` |
| Peso g | Um elemento por entrada | `[1 2]` |
| Números | Podem ser expressões | `2*pi`, `sqrt(2)`, `1e-3` |

## 8. Tarefas de projeto e exercícios de autoavaliação

### 8.1 As tarefas

Escolha um tipo de **Tarefa de projeto** em **Exercícios** na barra de ferramentas: a planta e as condições da tarefa são configuradas na hora, e o painel **Tarefa de projeto** aparece. Seu **Número** muda o número, e um número novo configura a tarefa desse número. Cada número sorteia os parâmetros da planta e as condições (referência, perturbação, estado inicial, ruído, período de amostragem), e o mesmo número dá sempre a mesma tarefa: dê um número a cada estudante, e cada um recebe sua própria tarefa.

| Tarefa | Objetivo | Requisitos | Livro |
|---|---|---|---|
| Servo com integrador de um motor CC | A velocidade angular segue uma referência em degrau e rejeita uma perturbação em degrau | Servossistema integral | Cap. 8 |
| Realimentação de estados com um observador | Levar de volta a 0 um massa-mola-amortecedor do qual só a posição é medida, com ruído | Realimentação de estados e observador | Cap. 9, 10 |
| Pêndulo invertido sobre carro (servo com integrador) | Levar o carrinho a uma posição mantendo o pêndulo em pé; o modelo antes da linearização também deve atender às especificações | Servossistema integral que segue x | Cap. 8, 11 |
| Controle digital de um motor CC | A primeira tarefa com um controlador digital com atraso de uma amostra | Servossistema integral, controle digital | Cap. 13 |

### 8.2 Fazer uma tarefa

1. Escolha uma tarefa em **Exercícios** e, se preciso, mude o **Número** no painel **Tarefa de projeto**: a planta e as condições são configuradas, e o controle é apagado.
2. O painel **Tarefa de projeto n: …** dá o problema, os parâmetros da planta e uma tabela de requisitos e especificações.
3. Projete um controlador nas configurações com as funções do capítulo 6. Cada mudança é avaliada de novo: ✓ para o que é atendido, ✗ para o que não é. Quando tudo é atendido, o painel diz “Todos os requisitos e especificações são cumpridos.”.

Todas as especificações são limites superiores:

| Especificação | Como é medida |
|---|---|
| Sobressinal (%) | O sobressinal da saída seguida, em relação ao seu valor final (antes do início da perturbação) |
| Tempo de acomodação (2 %) (s) | O instante após o qual ela fica dentro de ±2 % do valor final (antes do início da perturbação) |
| Maior |u| | O maior valor absoluto da entrada em toda a resposta |
| Erro |r − y| no final | A diferença entre a referência e a saída no tempo final |
| Maior |θ| (rad) | O maior valor absoluto do ângulo do pêndulo |
| Tempo até |x| ficar dentro de 5 % de x(0) (s) | O instante após o qual vale \|x\| ≤ 0,05 \|x(0)\| |

Se os parâmetros da planta ou as condições da tarefa (entrada, perturbação, estado inicial, ruído, tempo final, amostragem) forem mudados, o painel avisa e a tarefa não é atendida. **Iniciar a tarefa** os configura de novo (e apaga o controle). Para sair da tarefa, escolha **Nenhum (sem exercício)** em **Exercícios**.

### 8.3 Projeto de referência

**Projeto de referência** no painel **Tarefa de projeto** substitui seu projeto por um que atende à tarefa (alocação de polos ou LQR, com observador ou amostragem quando a tarefa pede). As especificações são o desempenho desse projeto de referência mais uma pequena margem, de modo que toda tarefa pode ser atendida. É só uma resposta: mude os polos ou os pesos para achar um projeto que atenda às especificações com mais margem, ou com um \|u\| menor.

<!-- shot: task -->
![Painel de uma tarefa de projeto](img/task.pt.png)

### 8.4 Em aula

- Dê um tipo de tarefa e um número. Os estudantes entregam seu projeto com **Copiar link** ou **Salvar em arquivo** do menu **Arquivo**: o link ou o arquivo contém a tarefa (tipo e número) e todo o projeto, e ao abri-lo aparece a mesma avaliação.
- A avaliação é feita no navegador; nenhuma nota é guardada ou enviada a lugar nenhum.

### 8.5 Exercícios de autoavaliação

Escolha um tipo sob **Exercício de autoavaliação** em **Exercícios**: o painel **Exercício de autoavaliação** aparece. Ao contrário de uma tarefa de projeto, as configurações não mudam (um exercício e uma tarefa de projeto não podem ser escolhidos juntos: escolher um retira o outro).

| Tipo | Problema | Respostas |
| --- | --- | --- |
| Linearização em torno de um equilíbrio | ẍ + cẋ + a sin x = bu e um equilíbrio (x = 0 ou π) | a₂₁, a₂₂ de A e b₂ de B do sistema linearizado |
| A exponencial de matriz e a resposta livre | A 2 × 2, x(0), um instante t | x₁(t), x₂(t) de x(t) = e^(At)x(0) |
| Autovalores e estabilidade | A 2 × 2 | Autovalores (separados por vírgulas, em qualquer ordem), assintoticamente estável ou não (1/0) |
| Função de transferência de uma equação de estado | A, B, C | b₁, b₀, a₁, a₀ de G(s) = (b₁s + b₀)/(s² + a₁s + a₀) |
| Especificações de um sistema de segunda ordem | ζ, ωₙ | Sobressinal M_p (%), tempo de pico t_p, tempo de acomodação t_s ≈ 4/(ζωₙ) |
| Controlabilidade e observabilidade | A, B, C | Postos de [B AB] e [C; CA] |
| Alocação de polos por realimentação de estados | A, B = (0 1)ᵀ, polos desejados | K = (k₁ k₂) |
| Ganhos de um servossistema com integrador | ẋ = ax + bu, y = x, polos desejados | k, k_I de u = −kx + k_I z |
| Ganho de um observador | A, C = (1 0), polos desejados | L = (l₁, l₂)ᵀ |
| Polos da malha com um observador | A, B, C, K, L | Os polos de toda a malha (quatro) |
| LQR de um sistema de primeira ordem | ẋ = ax + bu, q, r | Solução P da equação de Riccati, ganho K, polo da malha fechada |
| Discretização com um segurador de ordem zero | ẋ = ax + bu, T | a_d, b_d |
| Estabilidade de um sistema em tempo discreto | A 2 × 2, T | Autovalores de A_d = e^(AT), assintoticamente estável ou não (1/0) |
| Controle deadbeat | ẋ₁ = x₂, ẋ₂ = bu, T | K = (k₁ k₂) que coloca os dois polos em 0 |
| Matriz de ganhos relativos | Matriz de ganhos estáticos G(0) | λ₁₁, λ₁₂, o pareamento com menos interação (1/2) |

1. O número dá o problema, e o mesmo número dá sempre o mesmo problema (inteiros pequenos, para que se resolva à mão). Mude-o em **Número**, ou pressione **Novo problema** para um número aleatório.
2. Digite as respostas e pressione **Verificar**: cada resposta recebe ✓ ou ✗, e o número de acertos é mostrado (uma resposta com decimais é certa com erro de até 1 %).
3. **Mostrar os passos** mostra a resolução passo a passo com os números do problema (**Próximo passo**); **Mostrar a resposta** mostra os valores corretos.
4. **Experimentar no simulador** coloca o sistema do problema (com seus polos, pesos ou período de amostragem) nas configurações e mostra o painel que tem a resposta (autovalores, função de transferência, controlabilidade e observabilidade, realimentação de estados, observador, controle digital): compare a resposta achada à mão com a do simulador.

## 9. Salvar e compartilhar

- **Arquivo › Copiar link**: um link cujo endereço contém as configurações, na forma `#lang=…&s=…`. Abri-lo começa com as mesmas configurações. Os links da edição web do livro têm a mesma forma.
- **Arquivo › Salvar em arquivo**, **Arquivo › Abrir arquivo**: as configurações num arquivo JSON.
- **Arquivo › Comparar e redefinir**: abre esta parte no painel de configurações, como no SigmaOmega. **Manter a resposta atual** guarda a resposta temporal do momento com o rótulo escrito acima (vazio: **Mantida 1**, **Mantida 2**, …), até quatro, descartando a mais antiga. A resposta temporal traça cada resposta guardada no seu cinza abaixo da atual (estados contínuos, saídas e entradas tracejadas, para os tipos de séries exibidos), com uma entrada na legenda, para comparar uma mudança de ganho ou de parâmetro com o que havia antes. O rótulo de uma resposta guardada muda-se no seu campo, **Apagar as mantidas** as esquece, e **Restaurar padrões** volta todas as configurações aos primeiros valores. As respostas guardadas não são salvas no arquivo nem no link.
- **Arquivo › Nome e enunciado do cenário**: abre esta parte no painel de configurações para escrever o **Nome** e a **Enunciado** do cenário (uma linha vazia separa parágrafos). Quando algum não está vazio, aparecem num aviso no alto da página, acima do painel de configurações e dos painéis. Ficam com as configurações no arquivo e no link, de modo que um cenário com seu problema é dado aos estudantes como arquivo ou link. **Editar** no aviso abre esta parte, **×** oculta o aviso (volta quando o nome ou a tarefa mudam), e **Apagar o nome e o enunciado** apaga os dois.
- **Arquivo › Restaurar padrões**: todas as configurações voltam aos primeiros valores (o nome e a tarefa também são apagados).
- **Arquivo › Exportar resultados**: os resultados das configurações atuais num arquivo.
  - **Resposta temporal (CSV)**: o tempo t e uma coluna para cada estado x, saída y e entrada u (marcada `x:símbolo`); com um servossistema, a referência r e a perturbação d; com um observador, a estimativa x̂; com um modelo não linear, a saída antes da linearização. Uma planilha o abre como está (UTF-8 com BOM).
  - **Autovalores e polos (CSV)**: os autovalores de A, os polos da malha fechada, do observador, de toda a malha e os polos em z do controle digital, com partes real e imaginária, |λ|, ζ e ωn.
  - **Resposta em frequência (CSV)**: a frequência angular ω (rad/s), o ganho (dB) e a fase (°) do que o painel **Resposta em frequência (diagrama de Bode)** mostra (planta, malha fechada ou malha), uma linha por frequência do gráfico.
  - **Diagrama de blocos (PNG)**, **Diagrama de blocos (SVG)**: o diagrama de blocos das configurações como imagem (PNG em tamanho dobrado sobre branco, ou SVG ampliável sem perda), esteja seu painel exibido ou não.
  - **Matrizes (MATLAB/Octave)**, **Matrizes (Python/NumPy)**: A, B, C, D, x(0) e os K, Kz, Nm, L, Q, R, P do projeto e Ts, Ad, Bd, Kd, Ld do controle digital (os que são usados) como script.
- **Um gráfico como PNG**: com o ponteiro sobre um gráfico, aparece um botão **PNG** no canto superior direito (3.3). Ele salva o gráfico como imagem PNG sobre branco.
- Num artefato, o visualizador pergunta antes de salvar um arquivo.
- Escolha o idioma no cabeçalho; as configurações são mantidas.

## 10. O livro

Cada capítulo de *Hands-On Modern Control* tem quadros “experimente no LambdaPhi”; na edição web eles têm um link que abre o LambdaPhi com suas configurações.

| Livro | Funções do LambdaPhi |
|---|---|
| Cap. 1–3 | Sistemas de exemplo, matrizes, resposta temporal, plano de fase, autovalores |
| Cap. 4 | Função de transferência, realizações em forma canônica |
| Cap. 5, 6 | Controlabilidade e observabilidade, formas canônicas |
| Cap. 7 | Realimentação de estados, alocação de polos |
| Cap. 8 | Servossistemas, perturbação, erro de modelo, tarefas de projeto |
| Cap. 9, 10 | Observadores, sistema completo, ruído de medição |
| Cap. 11 | LQR |
| Cap. 12, 13 | Amostragem, controle digital |
| Cap. 14 | Várias entradas e várias saídas |
