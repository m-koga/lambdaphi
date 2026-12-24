<!-- SPDX-License-Identifier: Apache-2.0 -->
<!-- Copyright 2026 Masanobu Koga -->
# Manual de usuario de LambdaPhi

Simulador de control moderno

<!-- BEGIN:version -->
**Versión 1.34.4** (2026-12-24)
<!-- END:version -->

Masanobu Koga, Kyushu Institute of Technology

<!-- BEGIN:langs -->
[日本語](manual.ja.md) | [English](manual.en.md) | [中文（简体）](manual.zh.md) | [한국어](manual.ko.md) | [ไทย](manual.th.md) | [Français](manual.fr.md) | [Deutsch](manual.de.md) | Español | [Português](manual.pt.md) | [Русский](manual.ru.md)
<!-- END:langs -->

> Este manual es el que abre el botón **Ayuda** del simulador. Los nombres de la pantalla son los que muestra la página en español. Las capturas de pantalla solo están en la versión que se ve en GitHub.

## Índice

<!-- BEGIN:toc -->
- [1. Introducción](#1-introducción)
  - [1.1 Qué es LambdaPhi](#11-qué-es-lambdaphi)
  - [1.2 Qué se necesita](#12-qué-se-necesita)
  - [1.3 Cómo se escriben los nombres](#13-cómo-se-escriben-los-nombres)
- [2. Inicio rápido](#2-inicio-rápido)
- [3. La pantalla](#3-la-pantalla)
  - [3.1 Cabecera y barra de herramientas](#31-cabecera-y-barra-de-herramientas)
  - [3.2 Panel de ajustes](#32-panel-de-ajustes)
  - [3.3 Paneles](#33-paneles)
  - [3.4 Mover paneles y cambiar su tamaño](#34-mover-paneles-y-cambiar-su-tamaño)
- [4. Ajustar el sistema](#4-ajustar-el-sistema)
  - [4.1 Sistemas de ejemplo](#41-sistemas-de-ejemplo)
  - [4.2 Escribir matrices](#42-escribir-matrices)
  - [4.3 Introducir una función de transferencia](#43-introducir-una-función-de-transferencia)
  - [4.4 Estado inicial, referencia (entrada) y tiempo final](#44-estado-inicial-referencia-entrada-y-tiempo-final)
- [5. Leer los paneles](#5-leer-los-paneles)
  - [5.1 Respuesta temporal y movimiento](#51-respuesta-temporal-y-movimiento)
  - [5.2 Plano de fase](#52-plano-de-fase)
  - [5.3 Valores propios y estabilidad](#53-valores-propios-y-estabilidad)
  - [5.4 Función de transferencia](#54-función-de-transferencia)
  - [5.5 Controlabilidad y observabilidad](#55-controlabilidad-y-observabilidad)
  - [5.6 Modos](#56-modos)
  - [5.7 Respuesta en frecuencia (diagrama de Bode)](#57-respuesta-en-frecuencia-diagrama-de-bode)
  - [5.8 Pasos del cálculo (a mano)](#58-pasos-del-cálculo-a-mano)
  - [5.9 Cambio de coordenadas x = Tz](#59-cambio-de-coordenadas-x--tz)
  - [5.10 Función de Lyapunov V(x) = xᵀPx](#510-función-de-lyapunov-vx--xᵀpx)
- [6. Diseñar el control](#6-diseñar-el-control)
  - [6.1 Realimentación de estado y asignación de polos](#61-realimentación-de-estado-y-asignación-de-polos)
  - [6.2 Control óptimo (LQR)](#62-control-óptimo-lqr)
  - [6.3 Servosistemas](#63-servosistemas)
  - [6.4 Perturbación y error de modelo](#64-perturbación-y-error-de-modelo)
  - [6.5 Observador](#65-observador)
  - [6.6 Control digital](#66-control-digital)
  - [6.7 Varias entradas y varias salidas](#67-varias-entradas-y-varias-salidas)
  - [6.8 Especificaciones de diseño](#68-especificaciones-de-diseño)
  - [6.9 Polos dominantes (aproximación de segundo orden)](#69-polos-dominantes-aproximación-de-segundo-orden)
  - [6.10 Lugar de los polos al variar un parámetro](#610-lugar-de-los-polos-al-variar-un-parámetro)
  - [6.11 Barrido de parámetros](#611-barrido-de-parámetros)
- [7. Escribir las entradas: resumen](#7-escribir-las-entradas-resumen)
- [8. Tareas de diseño y ejercicios de autoevaluación](#8-tareas-de-diseño-y-ejercicios-de-autoevaluación)
  - [8.1 Las tareas](#81-las-tareas)
  - [8.2 Hacer una tarea](#82-hacer-una-tarea)
  - [8.3 Diseño de referencia](#83-diseño-de-referencia)
  - [8.4 En clase](#84-en-clase)
  - [8.5 Ejercicios de autoevaluación](#85-ejercicios-de-autoevaluación)
- [9. Guardar y compartir](#9-guardar-y-compartir)
- [10. El libro](#10-el-libro)
<!-- END:toc -->

## 1. Introducción

### 1.1 Qué es LambdaPhi

LambdaPhi (λΦ: el valor propio λ y la matriz de transición de estados Φ) es un simulador de ecuaciones de estado que funciona en el navegador. Se elige un sistema

dx/dt = A x + B u,   y = C x + D u

entre ejemplos (motor de corriente continua, masa-resorte-amortiguador, péndulo invertido sobre carro, sistema de cuatro tanques) o se escriben las matrices A, B, C, D, y se ven su respuesta, sus valores propios, su función de transferencia, su controlabilidad y su observabilidad. Se diseñan realimentación de estado (asignación de polos y LQR), servosistemas, observadores, control digital y el control de sistemas de varias entradas y varias salidas, y se ve la respuesta al instante. Las tareas de diseño plantean un problema distinto para cada número y califican si un diseño cumple las especificaciones.

Se hizo para un curso de control moderno y para el libro *Hands-On Modern Control*; es la aplicación hermana de SigmaOmega, el simulador de control clásico.

### 1.2 Qué se necesita

Un único archivo HTML, que funciona sin instalación en un Chrome, Edge, Firefox o Safari reciente. Todo se calcula en el navegador; los ajustes no se envían a ningún sitio. Los enlaces de la edición web del libro abren el simulador con los ajustes de un ejemplo o un problema. Las fórmulas de los paneles (matrices, funciones de transferencia, …) se componen con MathJax si hay red, y se muestran como texto si no.

### 1.3 Cómo se escriben los nombres

Los nombres que aparecen en la pantalla se escriben en **negrita**. Los elementos de los ajustes se escriben «subtítulo › elemento» (por ejemplo **Control › Tipo**), o «grupo › elemento» en un grupo sin subtítulo (por ejemplo **Perturbación › Tipo**).

## 2. Inicio rápido

1. Elija **Péndulo invertido sobre carro** en **Tipo › Modelo**, escriba `[0; 0.1; 0; 0]` en **Estado inicial › x(0)**, muestre **Referencia (entrada)** con **Sistema** y elija **Ninguna (respuesta libre)** en **Tipo**: el péndulo parte inclinado 0,1 rad.
2. Mire la **Respuesta temporal** y la **Animación**: la posición vertical es inestable y el péndulo cae. **Polos y ceros** muestra un valor propio de A con parte real positiva.
3. Muestre **Controlador** con **Sistema**, elija **Realimentación de estado u = −Kx + v** en **Control › Tipo** y escriba `-2, -3, -2±1j` en **Polos**. Se calcula la ganancia K que pone allí los polos del lazo cerrado, y el péndulo se endereza.
4. Vuelva a **Planta** (**Sistema**) y marque **Tipo › Comparar con el modelo antes de linealizar** para trazar con puntos la respuesta de las propias ecuaciones del movimiento. Incline más el péndulo para ver dónde se aparta del modelo lineal.
5. **Archivo › Copiar enlace** da un enlace que abre estos ajustes.

<!-- shot: overview -->
![Respuesta libre del péndulo invertido](img/overview.es.png)

## 3. La pantalla

### 3.1 Cabecera y barra de herramientas

La cabecera lleva el nombre, la elección del idioma (los diez idiomas de SigmaOmega: 日本語, English, 中文（简体）, 한국어, ไทย, Français, Deutsch, Español, Português, Русский; este manual está escrito en cada uno de ellos) y la versión (en un teléfono, solo el nombre y el idioma). Los botones de la barra de herramientas:

| Botón | Qué hace |
|---|---|
| **Archivo** | Menú: **Abrir archivo** (abre los ajustes de un archivo guardado), **Guardar en archivo** (guarda los ajustes en un archivo JSON), **Copiar enlace** (copia un enlace cuya dirección contiene los ajustes), **Nombre y enunciado del escenario** (capítulo 9), **Comparar y restablecer** (conserva respuestas para comparar; capítulo 9), **Restablecer valores predeterminados** (devuelve todos los ajustes a sus primeros valores) y **Exportar resultados** (respuesta temporal, valores propios y polos, respuesta en frecuencia, diagrama de bloques y matrices en archivos; capítulo 9) |
| **Gráficas** | Elige los demás paneles mostrados: **Diagrama de bloques**, **Ecuación de estado**, **Función de transferencia**, **Respuesta temporal**, **Respuesta en frecuencia (diagrama de Bode)**, **Plano de fase**, **Animación** y **Lugar de los polos al variar un parámetro** (la lista queda abierta mientras elige varios). Al principio solo se muestran **Respuesta temporal**, **Diagrama de bloques** y **Ecuación de estado**. Un panel que los ajustes no usan solo aparece cuando se usa. Los paneles elegidos se guardan en el enlace y el archivo, y **Restablecer valores predeterminados** devuelve los primeros. Los paneles de los ejercicios no están en este menú: un ejercicio elegido en **Ejercicios** muestra su panel |
| **Sistema** | Elige la parte que se muestra en el panel de ajustes (planta, controlador, referencia (entrada), perturbación, ruido de medida, saturación del actuador, especificaciones de diseño) (3.2) |
| **Análisis y diseño** | Elige los paneles de análisis y diseño: **Polos y ceros**, **Modos (modos propios)**, **Controlabilidad y observabilidad**, **Realimentación de estado**, **Observador**, **Control digital**, **Especificaciones de diseño**, **Polos dominantes (aproximación de segundo orden)**, **Barrido de parámetro**, **Cambio de coordenadas x = Tz**, **Función de Lyapunov V(x) = xᵀPx** y **Pasos del cálculo (a mano)** (la lista queda abierta mientras elige varios). Un panel que los ajustes no usan solo aparece cuando se usa |
| **Ejercicios** | Menú: los ejercicios de autoevaluación (quince tipos) y las tareas de diseño (cuatro tipos) bajo títulos numerados en el orden de los capítulos del libro (**1. Modelos y sus soluciones** a **9. Tareas de diseño**); elija uno, o **Ninguno (sin ejercicio)**. En una ventana pequeña hay menos columnas y el resto se desplaza; una tarea de diseño ajusta su planta y sus condiciones (el control se borra) y muestra el panel **Tarea de diseño**, un ejercicio de autoevaluación muestra el panel **Ejercicio de autoevaluación** (capítulo 8) |
| **Visualización** | Menú: las disposiciones **1 columna**, **2 columnas** y **Lado a lado**, y **Restablecer la disposición** (devuelve la disposición y el tamaño de los paneles, y la anchura de los ajustes, a su primer estado) (3.4) |
| **Ayuda** | Abre este manual |

### 3.2 Panel de ajustes

Como en SigmaOmega, **≪** en la banda sobre los ajustes los pliega en un botón estrecho **≫ Ajustes** (los paneles se ensanchan), y ese botón los vuelve a mostrar; **⇔** los ensancha a media ventana, y un segundo clic les devuelve su primera anchura. Con los ajustes plegados, elegir una parte en **Sistema** o hacer clic en una parte del diagrama de bloques también los muestra. El panel de ajustes de la izquierda muestra una de las partes del sistema de control; como en SigmaOmega, se elige con **Sistema** en la barra de herramientas: **Planta** (con los subtítulos **Sistema**, **Estado inicial** y **Planta simulada**), **Controlador** (**Control**, **Observador**, **Control digital**), **Referencia (entrada)**, **Perturbación**, **Ruido de medición** y **Saturación del actuador**. Al principio se muestra **Planta**. La parte mostrada también se guarda en el enlace y el archivo, y hacer clic en una parte del diagrama de bloques muestra su parte de los ajustes. Cuánto tiempo se calcula la respuesta (el tiempo final) se ajusta en el panel **Respuesta temporal**. Todo se recalcula con cada cambio. Cuando una expresión o una matriz no se puede leer, el motivo aparece en rojo debajo.

### 3.3 Paneles

Los paneles de la derecha; algunos aparecen con la función que los usa.

| Panel | Qué muestra |
|---|---|
| **Tarea de diseño n: …** | El número de la tarea de diseño, los botones **Empezar la tarea** y **Diseño de referencia**, el problema, los requisitos y especificaciones con su calificación (capítulo 8) |
| **Ejercicio de autoevaluación n: …** | El número del ejercicio de autoevaluación, el problema, las casillas de respuesta, Comprobar, los pasos, Probar en el simulador (8.5) |
| **Especificaciones de diseño** | Cada especificación de diseño con su valor y ✓ o ✗, y si se cumplen todas (6.8) |
| **Lugar de los polos** | Los polos cuando un parámetro varía de 1/100 a 100 veces su valor, el valor señalado, un clic lo pone en los ajustes (6.10) |
| **Barrido de parámetro** | Las respuestas para varios valores de un parámetro trazadas juntas, y una tabla de polos, estabilidad, sobreimpulso, tiempo de establecimiento, mayor \|u\| y especificaciones; un clic en una fila pone su valor en los ajustes (6.11) |
| **Polos dominantes (aproximación de segundo orden)** | Los polos dominantes, los valores según las fórmulas y medidos en la respuesta, si la aproximación vale, polos a partir de ζ y ωn (6.9) |
| **Respuesta temporal** | Estados, salidas y entradas frente al tiempo; las casillas de arriba eligen qué se traza |
| **Animación** | Una imagen del sistema de ejemplo en movimiento; **Reproducir** y el deslizador mueven el tiempo |
| **Diagrama de bloques** | El diagrama de bloques de todo el sistema: la planta (A, B, C, D), el controlador (realimentación de estado, observador), la referencia, la perturbación, el ruido y el retenedor de orden cero. Solo se trazan las partes que usan los ajustes; con control digital el controlador está en un recuadro discontinuo. Un clic en una parte muestra sus ajustes |
| **Plano de fase** | La trayectoria de dos estados (elegidos en **Horizontal** y **Vertical**) |
| **Polos y ceros** | En un mismo plano complejo, los valores propios de A (con control, los polos del lazo cerrado) y los ceros de la función de transferencia elegida; una tabla de los valores propios con la estabilidad, y otra de los ceros |
| **Respuesta en frecuencia (diagrama de Bode)** | Ganancia y fase de la planta, del lazo cerrado o del lazo, con los márgenes de ganancia y de fase del lazo (5.7) |
| **Modos** | Una tabla de valores propios, vectores propios y coeficientes; el movimiento en cada modo y su suma; x(0) puesto sobre un vector propio (5.6) |
| **Realimentación de estado** | La ganancia K, el polinomio característico del lazo cerrado, el mayor \|u\|, los valores medidos de un servosistema, P y el coste del LQR |
| **Observador** | La ganancia L del observador, sus polos, el error de estimación |
| **Control digital** | A_d, B_d, el plano z, la función de transferencia de pulsos, el controlador como programa |
| **Función de transferencia** | Solo la función de transferencia de una entrada a una salida; con varias entradas y salidas, también la matriz de transferencia |
| **Controlabilidad y observabilidad** | Los rangos de las matrices de controlabilidad y observabilidad, la prueba para cada valor propio, las formas canónicas |
| **Ecuación de estado** | Las A, B, C, D en uso |

Todos los gráficos se manejan igual:

- **Zoom**: gire la rueda sobre un gráfico (alrededor del puntero; <kbd>Shift</kbd>: solo horizontal, <kbd>Alt</kbd>: solo vertical; el plano complejo y el plano de fase mantienen la misma escala en ambos ejes).
- **Mover**: arrastre el gráfico (en el gráfico de valores propios, un polo agarrado se mueve en su lugar).
- **Gráfico completo**: haga doble clic en él. Un rango ampliado se conserva al cambiar los ajustes, hasta que se vuelve a mostrar el gráfico completo.
- **Botones**: con el puntero sobre un gráfico, aparecen arriba a la derecha **＋**, **−**, **Ajustar** y **PNG** (guardar como imagen; capítulo 9). **Ajustar** se resalta mientras el gráfico está ampliado.
- **Información emergente**: el puntero cerca de un punto de una curva o de un polo × muestra sus valores (eje horizontal y vertical; en el plano complejo, parte real e imaginaria) y el nombre de la curva.

### 3.4 Mover paneles y cambiar su tamaño

Como en SigmaOmega, los paneles se mueven y cambian de tamaño. Se disponen en filas, hasta cuatro lado a lado; en la primera disposición el diagrama de bloques está arriba.

- **Cerrar**: la **×** arriba a la derecha de un panel lo cierra (elíjalo en **Gráficas** o **Análisis y diseño** para volver a mostrarlo).
- **Disposiciones predefinidas**: **1 columna** (un panel por fila), **2 columnas** (dos por fila) y **Lado a lado** (hasta cuatro por fila) en **Visualización**. El diagrama de bloques, si se muestra, está en la fila superior, y los paneles no mostrados van detrás. Las anchuras se igualan; las alturas se conservan.
- **Mover**: arrastre el ⠿ de arriba a la izquierda de un panel. Soltado junto a otro panel, se une a su fila; soltado entre dos filas (cerca del borde superior o inferior de un panel), forma su propia fila. Una línea azul muestra dónde caerá. Con ⠿ seleccionado, las flechas también lo mueven (← → dentro de la fila, ↑ ↓ a la fila de arriba o de abajo).
- **Pantallas estrechas**: al estrecharse la ventana, los paneles se quedan a la derecha de los ajustes tanto como sea posible (los ajustes se estrechan primero, hasta 220 px); con 640 px de ancho o menos, una banda inferior cambia entre ajustes y gráficos.
- **Bajo los ajustes**: como en SigmaOmega, el **⇤** a la derecha del título de un panel lo coloca bajo el panel de ajustes, a su anchura. Arrastrar el ⠿ sobre el panel de ajustes hace lo mismo, entre los paneles que ya están allí. Allí, **⇥** lo devuelve a su sitio entre los gráficos, igual que arrastrarlo de vuelta (↑↓ cambian su orden bajo los ajustes). Entre los gráficos queda siempre al menos un panel (el **⇤** del último no está disponible). Plegar los ajustes oculta los paneles que tiene debajo. El panel del ejercicio elegido en el menú **Ejercicios** (tarea de diseño o ejercicio de autoevaluación) se muestra solo arriba de los gráficos de la derecha; movido a otro sitio, se queda allí hasta que se elige otro ejercicio.
- **En una ventana aparte**: como en SigmaOmega, el **⧉** a la derecha del título de un panel lo mueve a una nueva ventana del navegador; las partes del panel de ajustes (planta, controlador, referencia, …) se mueven igual con el **⧉** de arriba a la derecha, y este manual con el **⧉** de su banda (**↩** las devuelve). Cada uno deja en el panel de ajustes un aviso (visible cuando su parte está elegida en Sistema) con botones para mostrar la ventana o devolverlo. En la nueva ventana la ocupa entera (ancho y alto), se redibuja cuando cambian los ajustes, y sus gráficos se amplían, se mueven y tienen información emergente como en la página. **↩** en la ventana, o cerrar la ventana, lo devuelve a su sitio (igual si se oculta o si los ajustes dejan de usarlo). Entre los gráficos queda siempre al menos un panel. Las ventanas se cierran con la página; las que estaban abiertas entonces se reabren en su sitio con **Visualización › Volver a abrir las ventanas aparte** (el navegador puede abrir solo una por clic: elíjalo de nuevo para las demás). Un mensaje lo indica si el navegador bloquea las ventanas emergentes.
- **Altura**: arrastre el borde inferior de un panel para cambiar su altura: la del dibujo (también el diagrama de bloques), o la del cuerpo de un panel de texto y tablas, que se desplaza por dentro si es más corto que su contenido.
- **Anchura**: arrastre la separación entre dos paneles lado a lado para repartir la anchura. Cada panel tiene su anchura mínima (su gráfico o tabla sigue legible, o la anchura de su contenido si es mayor) y no se hace más estrecho. Si la ventana es demasiado estrecha para los paneles de una fila a su anchura mínima, solo esa fila los apila. Al mover un panel, la página se desplaza cerca de la parte superior o inferior de la ventana. El borde derecho de los ajustes, o el **⇔** encima, fija la anchura de los ajustes.

Bordes y separaciones también se mueven con las flechas, y un doble clic devuelve el primer tamaño; Esc durante un arrastre lo deshace todo. La disposición se guarda en el navegador para la próxima visita; **Visualización › Restablecer la disposición** devuelve la primera. En una pantalla estrecha los paneles están en una sola columna.

**Barra de menús**: los menús siguen el orden de SigmaOmega. Cada menú muestra un icono cuando todos caben en una línea con su icono; si no, los iconos desaparecen, y si aun así los nombres no caben, los menús toman nombres cortos (**Sistema**, **Análisis**, **Gráficas**, **Vista**). En la ventana más estrecha, **Ayuda** es solo el icono ?.

**Teléfono** (640 px de ancho o menos): una banda inferior con **Ajustes** y **Gráficas** muestra el panel de ajustes o los paneles. Elegir una parte en **Sistema** muestra los ajustes; elegir un panel en **Gráficas** o **Análisis y diseño** muestra los gráficos. El ⠿ y los bordes no se muestran.

## 4. Ajustar el sistema

### 4.1 Sistemas de ejemplo

Elija en **Tipo › Modelo**. Los parámetros empiezan en los valores de la tabla y se cambian debajo. Más abajo, **Estados** dice qué es físicamente cada estado x₁, x₂, …, con su unidad.

| Modelo | Estados | Entradas | Salidas | Parámetros |
|---|---|---|---|---|
| Motor de corriente continua | ω, i | v | ω | J, b, K, R, L |
| Masa-resorte-amortiguador | x, v | f | x | m, c, k |
| Péndulo invertido sobre carro | x, θ, ẋ, θ̇ | f | x, θ | M, m, l, g |
| Sistema de cuatro tanques | h1 … h4 | v1, v2 | h1, h2 | S, a, k, γ1, γ2, v0, g |

El péndulo invertido sobre carro está linealizado alrededor de la posición vertical, y el sistema de cuatro tanques alrededor de su punto de operación. Para ambos, **Comparar con el modelo antes de linealizar** traza con puntos la respuesta de las ecuaciones del movimiento antes de linealizar (Runge–Kutta). Con realimentación de estado o un servosistema, el mismo controlador actúa también sobre ese modelo. Los estados y salidas del sistema de cuatro tanques son desviaciones del punto de operación, y su **Tiempo final** empieza en 300 s.

**Editar como matrices** pasa al sistema **Matrices (introducir A, B, C, D)** copiando las matrices del ejemplo, para editarlas.

### 4.2 Escribir matrices

Con **Matrices (introducir A, B, C, D)** se escriben A, B, C, D:

- espacios o comas entre los elementos de una fila, puntos y coma entre filas: `[0 1; -2 -3]` (los `[ ]` exteriores pueden omitirse);
- un elemento puede ser una expresión (`2*pi`, `sqrt(2)`, `1e-3`), pero no el símbolo de un parámetro;
- una D vacía es la matriz nula. Hasta 20 estados.

### 4.3 Introducir una función de transferencia

Con **Función de transferencia N(s)/D(s)** se escriben los coeficientes del numerador y del denominador en potencias decrecientes de s, por ejemplo `[1 3 2]`. **Realización** elige la **Forma canónica controlable** o la **Forma canónica observable** para A, B, C, D.

### 4.4 Estado inicial, referencia (entrada) y tiempo final

- **Estado inicial › x(0)**: por ejemplo `[1; 0]` (fila o columna). Vacío: cero.
- **Referencia (entrada) › Tipo**: **Ninguna (respuesta libre)**, **Escalón**, **Impulso**, **Seno**, **Rampa**. Con varias entradas, **Aplicada a** elige una. En un servosistema la entrada es la referencia r.
- **Tiempo final (s)** en el panel **Respuesta temporal**: cuánto tiempo se calcula la respuesta.

La respuesta en los instantes de muestreo es exacta: se calcula con la exponencial matricial del sistema ampliado con el sistema que genera la entrada.

## 5. Leer los paneles

### 5.1 Respuesta temporal y movimiento

La **Respuesta temporal** traza las magnitudes elegidas (**Estados**, **Salidas**, **Entradas**) frente al tiempo. La respuesta del modelo antes de linealizar y la estimación del observador se superponen; la leyenda dice el tipo de cada línea. La **Animación** dibuja el sistema de ejemplo en el estado en el instante del deslizador.

### 5.2 Plano de fase

La trayectoria con dos estados como ejes. Para un sistema de dos estados, unas flechas muestran la dirección de dx/dt y unas rectas la de los vectores propios: partiendo sobre un vector propio de un valor propio real, el estado se acerca (o se aleja) del origen a lo largo de esa dirección.

### 5.3 Valores propios y estabilidad

**Polos y ceros** traza los valores propios como × en el plano complejo y da sus partes real e imaginaria en una tabla. El sistema es asintóticamente estable cuando todas las partes reales son negativas. Con control, los polos del lazo cerrado son las × rojas y los valores propios de A quedan en otro color; con un observador, sus polos son × azules y la tabla da los polos de todo el lazo. En el mismo plano, los ceros de la función de transferencia elegida en el panel **Función de transferencia** se trazan como ○, y una segunda tabla da sus partes real e imaginaria.

### 5.4 Función de transferencia

La **Función de transferencia** da solo la función de transferencia de la entrada elegida a la salida (con varias entradas y salidas, también la matriz de transferencia). Sus ceros (○) se trazan con los valores propios en el panel **Polos y ceros** y se listan allí; cuando un polo y un cero coinciden, ese panel indica que una parte del sistema no es excitada por esta entrada o no se ve en esta salida (capítulo 6 del libro). Los valores medidos de la respuesta al escalón están en los paneles **Especificaciones de diseño** y **Polos dominantes (aproximación de segundo orden)**.

### 5.5 Controlabilidad y observabilidad

Las matrices de controlabilidad y de observabilidad, sus rangos y la conclusión, y la prueba para cada valor propio (prueba PBH). Para una entrada y una salida, también las formas canónicas controlable y observable; **Usar estas matrices** pasa a esa forma.

Un valor propio no controlable se queda donde está sea cual sea K, y uno no observable sea cual sea la ganancia L del observador; el gráfico de **Polos y ceros** rodea los primeros con un cuadrado discontinuo y los segundos con un rombo discontinuo. La asignación de polos (y el observador) los conserva: escríbalos entre los polos y los de la parte controlable (observable) se asignan con los demás; si no, el texto de los polos los nombra. Un polo rodeado no se puede arrastrar; al pulsarlo se indica el motivo.

### 5.6 Modos

El panel **Análisis y diseño › Modos (modos propios)** escribe el movimiento libre ẋ = F x desde x(0) (F = A sin control, A − BK con realimentación de estado, el lazo con el integrador y z(0) = 0 para un servosistema con integrador; referencia nula) como una suma de modos x(t) = Σ cᵢ e^{λᵢt} vᵢ. La tabla da para cada modo el valor propio λᵢ (con la constante de tiempo τ si es real, ζ y ωn para un par complejo), el vector propio vᵢ (de longitud uno, con su mayor elemento real positivo) y el coeficiente c = V⁻¹ x(0) (V: los vectores propios uno junto a otro). Un par complejo es un solo modo 2 Re(c e^{λt} v), que oscila.

El gráfico traza, para el estado o la salida elegidos en **Mostrar**, el movimiento en cada modo (discontinuo) y su suma (continuo, e^{Ft} x(0)). **x(0) = v** en una fila pone ese vector propio (su parte real para un par) en x(0), de modo que el movimiento libre solo tiene ese modo (no se ofrece con integrador). Cuando un valor propio múltiple tiene menos vectores propios independientes que su multiplicidad (un bloque de Jordan, por ejemplo dos polos iguales asignados a un sistema de una entrada), el movimiento tiene términos t e^{λt} y no es una suma de modos: solo se dan los valores propios. Con un observador, el panel muestra los modos de la realimentación de estado (el error x − x̂ tiene los de A − LC); con control digital, los del diseño en tiempo continuo.

### 5.7 Respuesta en frecuencia (diagrama de Bode)

El panel **Gráficas › Respuesta en frecuencia (diagrama de Bode)** traza la ganancia (dB) y la fase (°) de G(jω) = C(jωI − A)⁻¹B + D en dos gráficos uno encima del otro, frente a la frecuencia angular ω en un eje logarítmico, desde dos décadas bajo los valores propios hasta dos décadas por encima. **De** elige:

- **Planta P(s)**: de la entrada a la salida elegidas en **Desde la entrada** y **Hasta la salida** (la misma elección que el panel de la función de transferencia).
- **Lazo cerrado** (con control): de la entrada v de la realimentación de estado, o de la referencia r de un servosistema, a la salida. Un servosistema tiene 0 dB en bajas frecuencias (sin error en régimen permanente).
- **Lazo L(s) (abierto en la entrada)** (planta de una entrada con control): el lazo abierto en la entrada de la planta, L(s) = K(sI − A)⁻¹B; con integrador, [K Kz] del sistema ampliado; con observador, −C(s)P(s) con el controlador C(s) de la salida a la entrada. Los ceros de 1 + L(s) son los polos del lazo cerrado. Da el **Margen de ganancia** (−|L| en dB donde la fase es −180°) y el **Margen de fase** (180° + ∠L donde |L| = 0 dB) con su ω, y traza con líneas discontinuas 0 dB, −180° y los cruces. ∞ cuando no hay cruce (el lazo de un LQR tiene al menos 60° de margen de fase y margen de ganancia infinito).

Con control digital solo se traza la planta. La información emergente del gráfico da ω en rad/s.

### 5.8 Pasos del cálculo (a mano)

El panel **Análisis y diseño › Pasos del cálculo (a mano)** muestra paso a paso cómo se obtienen a mano los resultados de los otros paneles, con los números del sistema de los ajustes (con error de modelo, los del modelo de diseño). Elija el cálculo en **Cálculo**:

- **Polinomio característico y valores propios**: la matriz sI − A, su determinante det(sI − A) (para dos estados, mediante tr A y det A), sus raíces y lo que dicen de la estabilidad.
- **Función de transferencia C(sI − A)⁻¹B + D**: el denominador det(sI − A), la matriz adjunta adj(sI − A) (una matriz de polinomios), el numerador C adj(sI − A) B y G(s) con D sumada; con varias entradas o salidas, de la entrada a la salida elegidas en el panel de la función de transferencia. Se señalan las raíces comunes del numerador y el denominador: se simplifican, y esos valores propios no son controlables desde esa entrada u observables en esa salida.
- **Matriz de controlabilidad y su rango**, **Matriz de observabilidad y su rango**: cada bloque (AB, A²B, …; CA, CA², …) como producto, la matriz ensamblada, su determinante si es cuadrada, el rango y la conclusión.
- **Asignación de polos (fórmula de Ackermann)** (realimentación de estado, o servosistema con precompensación, de una entrada con K a partir de los polos): α(s) a partir de los polos, U<sub>c</sub> y su inversa, α(A), K = [0 ⋯ 0 1] U<sub>c</sub><sup>−1</sup> α(A) y la comprobación det(sI − A + BK) = α(s).
- **Ganancia del observador (fórmula de Ackermann)** (observador de orden completo de una salida): lo mismo con U<sub>o</sub>, L = α(A) U<sub>o</sub><sup>−1</sup> [0 ⋯ 0 1]<sup>T</sup> y det(sI − A + LC).

Los números son los que muestran los otros paneles, de modo que los pasos sirven para comprobar un cálculo a mano. Las fórmulas anchas se desplazan de lado.

### 5.9 Cambio de coordenadas x = Tz

El panel **Análisis y diseño › Cambio de coordenadas x = Tz** escribe el sistema en un nuevo estado z con x = Tz: ż = T⁻¹AT z + T⁻¹B u, y = CT z + Du. Elija T en **Coordenadas**:

- **Forma modal (vectores propios)**: los vectores propios como columnas de T, de modo que T⁻¹AT es diagonal; un par complejo σ ± jω da sus partes real e imaginaria, y un bloque [σ ω; −ω σ]. Un valor propio múltiple con muy pocos vectores propios no tiene forma modal.
- **Forma canónica controlable**, **Forma canónica observable** (una entrada y una salida, controlable u observable): la T que da esa forma.
- **Una matriz T escrita**: cualquier matriz invertible n × n escrita en **T =**.

El panel da T y las matrices en z, y pone lado a lado lo que no cambia: los valores propios, la función de transferencia (la elegida en el panel de la función de transferencia) y los rangos de las matrices de controlabilidad y observabilidad, cada uno con un ✓. El gráfico muestra los estados z(t) = T⁻¹x(t) de la respuesta temporal: difieren de x(t), pero la salida y(t) es la misma. **Usar estas matrices** pasa el sistema a las matrices en z.

### 5.10 Función de Lyapunov V(x) = xᵀPx

El panel **Análisis y diseño › Función de Lyapunov V(x) = xᵀPx** resuelve la ecuación de Lyapunov FᵀP + PF = −Q para la matriz F del movimiento libre (A sin control; el lazo cerrado con realimentación de estado o un servosistema, la F del panel de modos) y una Q definida positiva escrita en **Q =** (vacía: la identidad; basta una fila de sus elementos diagonales). Da P, sus valores propios y la conclusión: P es definida positiva exactamente cuando el sistema es asintóticamente estable, y entonces V(x) = xᵀPx decrece a lo largo de todo movimiento (dV/dt = −xᵀQx). Traza V(x(t)) a lo largo del movimiento libre desde x(0) y, con dos estados, curvas de nivel V = c discontinuas con el movimiento, que las cruza hacia dentro.

## 6. Diseñar el control

### 6.1 Realimentación de estado y asignación de polos

Elija **Realimentación de estado u = −Kx + v** en **Control › Tipo**. La **Ganancia K** se obtiene de tres maneras:

- **Asignación de polos**: escriba los polos del lazo cerrado en **Polos**, por ejemplo `-2, -3, -1±2j` (± da un par conjugado). Con una entrada, K se obtiene con la fórmula de Ackermann. Los polos también se arrastran: las × rojas del gráfico de valores propios.
- **Introducir K**: escriba K como una matriz.
- **LQR (ponderaciones Q, R)**: sección 6.2.

La entrada ajustada en **Referencia (entrada)** se convierte en v, sumada a −Kx. El panel **Realimentación de estado** da K, el polinomio característico det(sI − A + BK) del lazo cerrado y el mayor \|u\|.

Con varias entradas, **Varias entradas** elige **La menor ganancia encontrada** (entre ganancias halladas de varias maneras, la de menor norma de Frobenius) o **Unir las entradas con pesos g** (u = g w reúne las entradas en una, y K = g k: el método del libro).

<!-- shot: feedback -->
![Realimentación de estado del péndulo invertido](img/feedback.es.png)

### 6.2 Control óptimo (LQR)

Elija **LQR (ponderaciones Q, R)** en **Ganancia K** y escriba los pesos del coste J = ∫(xᵀQx + uᵀRu)dt: Q de los estados y R de las entradas, como matrices o filas de sus elementos diagonales (`[1 10 1 1]`). El panel da la solución P de la ecuación de Riccati, el coste mínimo J = x(0)ᵀP x(0) desde x(0) y, para una entrada, la menor diferencia de retorno |1 + K(jωI − A)⁻¹B| (al menos 1: la condición del círculo). En un servosistema con integrador, Q tiene n + 1 filas, la última para la integral del error.

### 6.3 Servosistemas

Elija **Servo: precompensación** o **Servo: integrador** en **Control › Tipo**. La entrada ajustada en **Referencia (entrada)** se convierte en la referencia r, que sigue la salida elegida en **Salida seguida**.

- Precompensación: u = −Kx + N r, con N que hace la ganancia estática igual a 1. Un error de modelo o una perturbación deja un error en régimen permanente.
- Integrador: u = −Kx + kI∫(r − y)dt, con K y kI a partir de los n + 1 polos del sistema ampliado (o de LQR). Una perturbación escalón o un error de modelo no deja error en régimen permanente.

El panel da el valor final, el error al final, el sobreimpulso (respecto al valor final), el tiempo de subida, el tiempo de establecimiento y el mayor \|u\|, medidos antes de que empiece la perturbación. Los límites escritos en **Sistema › Especificaciones de diseño** reciben ✓ si se cumplen y ✗ si no (6.8).

Con varias salidas, **Todas las salidas** en **Salida seguida** hace que cada salida siga su propia referencia (precompensación con la inversa de la ganancia estática, o un integrador por salida).

### 6.4 Perturbación y error de modelo

- **Perturbación**: d se suma a la entrada de la planta (la planta recibe u + d): su **Tipo** (escalón, seno), **Amplitud**, instante de inicio (**Desde el instante**) y, para un seno, **Frecuencia angular**.
- **Planta simulada › La planta difiere del modelo usado en el diseño**: la planta simulada recibe sus propios parámetros mientras el diseño conserva el modelo, para probar la robustez del diseño.
- **Saturación del actuador**: con **Limitar cada entrada a |u| ≤ u_max**, la entrada calculada por el controlador se limita a ±**Mayor entrada u_max** en cada entrada antes de llegar a la planta. El observador y la respuesta usan la entrada limitada. No hay anti-windup: un integrador sigue integrando mientras la entrada está limitada (se ve su windup).

### 6.5 Observador

Elija **Observador de orden completo** (n polos) o **Observador de orden reducido** (n − p polos, p el número de salidas) en **Observador › Tipo** y escriba sus **Polos**. El observador estima el estado a partir de la salida y y la entrada u; con control, el controlador usa la estimación x̂ en lugar de x. **x̂(0)** es la estimación inicial (vacía: cero). **Ruido de medición › Desviación estándar del ruido de medición** suma un ruido gaussiano a la salida medida (los mismos ajustes, el mismo ruido).

La respuesta temporal traza también la estimación. La tabla de polos da los de todo el lazo: los polos del control y los del observador juntos (el principio de separación). El panel **Observador** da la ganancia L, los polos, el error de estimación al final y la función de transferencia del controlador que usa la estimación. Los polos del observador se arrastran: las × azules.

Debajo, el panel traza el error de estimación e = x − x̂ de cada estado frente al tiempo. Para un observador de orden completo sigue ė = (A − LC)e: tiende a cero con los polos del observador, sean cuales sean el control y la entrada (con ruido o error de modelo no tiende a cero). Con control, la fila **Separación** comprueba que los polos de todo el lazo son los del control y los del observador, de modo que ambos se diseñan por separado.

<!-- shot: observer -->
![Estimación del observador](img/observer.es.png)

### 6.6 Control digital

Marque **Control digital › Muestrear con un retenedor de orden cero**: el controlador mide en los instantes de muestreo t = kT, calcula la entrada y la mantiene hasta la muestra siguiente, mientras la planta se mueve en tiempo continuo.

- **Periodo de muestreo T**.
- **Diseño**: **En tiempo continuo, luego muestreado** (los polos o la K del diseño en tiempo continuo tal cual) o **Para el modelo en tiempo discreto (polos en z)** (polos escritos en z, 0 para control deadbeat; LQR con el coste Σ(xᵀQx + uᵀRu); observador predictor de orden completo). Cambiar de diseño reescribe los polos entre s y z con z = e^{sT}.
- **Retardo de una muestra**: la entrada calculada se aplica en la muestra siguiente.
- **Resolución de la conversión A/D**: la salida medida se redondea a sus pasos.

El panel **Control digital** da A_d, B_d, el plano z con la circunferencia unidad (los valores propios de A_d y los polos del lazo muestreado) y la función de transferencia de pulsos. El lazo es estable cuando todos los polos están dentro de la circunferencia unidad. Con un diseño en tiempo continuo, la respuesta temporal traza también la respuesta del control en tiempo continuo. **Ecuaciones de actualización del controlador** escribe el controlador como programa en C o Python (**Copiar**).

<!-- shot: digital -->
![Panel del control digital](img/digital.es.png)

### 6.7 Varias entradas y varias salidas

Para un sistema de varias entradas o salidas (el sistema de cuatro tanques, o matrices), el panel **Función de transferencia** da la matriz de transferencia G(s), y el panel **Polos y ceros** su ganancia estática G(0) y la matriz de ganancias relativas Λ: una diagonal cercana a 1 significa poca interacción, y elementos fuera de la diagonal lejos de 0 y de 1 una interacción fuerte. La asignación de polos es como en 6.1, los servosistemas como en 6.3.

<!-- shot: mimo -->
![Matriz de transferencia del sistema de cuatro tanques](img/mimo.es.png)

### 6.8 Especificaciones de diseño

Escriba las especificaciones en **Sistema › Especificaciones de diseño** y vea su comprobación en el panel **Análisis y diseño › Especificaciones de diseño** (una especificación vacía no se comprueba).

| Especificación | Qué se mide |
| --- | --- |
| Sobreimpulso ≤ (%), tiempo de subida ≤ (s), tiempo de establecimiento ≤ (s) | En un servosistema, la respuesta de la salida seguida (antes de que empiece la perturbación); si no, la respuesta al escalón de la entrada a la salida elegida en el panel **Función de transferencia** (la del lazo cerrado con control) |
| Error \|r − y\| al final ≤ | El error del servosistema en el tiempo final |
| Mayor \|u\| ≤ | Todas las entradas en la respuesta mostrada |
| Amortiguamiento ζ ≥ | El menor amortiguamiento de los polos del lazo cerrado (de todo el lazo con observador; vueltos a s = ln z / T con control digital) |
| Parte real ≤ −σ | La mayor parte real de los mismos polos |

El panel da cada valor con ✓ o ✗, y si se cumplen todas. El gráfico de valores propios de **Polos y ceros** traza en verde discontinuo el borde de la región que permiten ζ y σ (dos semirrectas desde el origen y una vertical), y la respuesta temporal de un servosistema traza también discontinuos el nivel del mayor sobreimpulso permitido y el tiempo de establecimiento cuando traza salidas.

### 6.9 Polos dominantes (aproximación de segundo orden)

El panel **Análisis y diseño › Polos dominantes (aproximación de segundo orden)** muestra los polos del lazo cerrado (sin control, los valores propios de A) más cercanos al eje imaginario como polos dominantes (un par complejo con ζ y ωn, o un polo real con su constante de tiempo τ), y pone el sobreimpulso, el tiempo de pico, el tiempo de establecimiento (2 %) y el tiempo de subida (10–90 %) que predicen las fórmulas del sistema de segundo orden ωn²/(s² + 2ζωn s + ωn²) (o de primer orden) junto a los de la respuesta (la que sirve para medir las especificaciones, 6.8). Indica que la aproximación vale cuando los demás polos están al menos 5 veces más lejos que la parte real de los dominantes, que es tosca entre 2 y 5 veces, y que no vale si están más cerca; no tiene en cuenta los ceros. El gráfico traza la respuesta y la aproximación, ambas con valor final 1.

Debajo, **Polos a partir de ζ y ωn** da el par dominante −ζωn ± jωn√(1 − ζ²) y los demás polos que necesita el control (reales, en −5σ, −6σ, …). **A partir de las especificaciones de diseño** toma ζ del sobreimpulso y ωn del tiempo de establecimiento escritos allí. **Asignar estos polos** los escribe como polos de la realimentación de estado (pasando a realimentación de estado si aún no hay control, como z = e^{sT} con un diseño sobre el modelo de tiempo discreto).

### 6.10 Lugar de los polos al variar un parámetro

El panel **Gráficas › Lugar de los polos al variar un parámetro** traza como puntos los polos del lazo cerrado (sin control, los valores propios de A) cuando un parámetro varía de 1/100 a 100 veces su valor actual (el equivalente del lugar de las raíces paramétrico de SigmaOmega). Los puntos son pálidos para valores pequeños y oscuros para grandes; los polos actuales son × rojas. **Parámetro** ofrece tres clases:

- **Ganancia K × k**: la K diseñada (y la ganancia del integrador de un servosistema con integrador) por k, conservando el diseño
- **Ponderación R × ρ (LQR)**: la R del LQR por ρ, rediseñado para cada ρ (una R menor ahorra menos la entrada y lleva los polos a la izquierda)
- los parámetros del modelo de ejemplo: se conserva el controlador y cambia un parámetro de la planta (la robustez del diseño)

Señale el lugar para leer bajo el gráfico el valor (el factor) y sus polos; haga clic para poner el valor en los ajustes (K × k como K con **Introducir K**, R × ρ como R, un parámetro del modelo como su valor). Con control digital, traza los polos en el plano s del diseño en tiempo continuo.

### 6.11 Barrido de parámetros

El panel **Análisis y diseño › Barrido de parámetro** da hasta 8 valores a un parámetro y ejecuta los ajustes con cada uno para compararlos (el equivalente del barrido de parámetros de SigmaOmega). **Parámetro** ofrece las mismas clases que el lugar de los polos (6.10): escriba en **Valores**, separados por comas, los factores de **Ganancia K × k** y de **Ponderación R × ρ (LQR)** (del valor actual) o los valores de un parámetro del modelo de ejemplo (al principio 0,5, 1, 2 y 4 veces su valor actual).

El gráfico traza la respuesta temporal de la salida o la entrada elegida en **Mostrar** para cada valor en su color, y la tabla da para cada valor los polos, la estabilidad, el sobreimpulso y el tiempo de establecimiento (de la respuesta que sirve para medir las especificaciones, 6.8), el mayor |u| y si se cumplen todas las especificaciones (✓/✗; — sin especificaciones). La fila del valor actual lleva (actual). Un clic en una fila pone su valor en los ajustes (como un clic en el lugar de los polos). El parámetro y los valores pertenecen al panel: no se guardan en los ajustes ni en el enlace.

## 7. Escribir las entradas: resumen

| Campo | Escritura | Ejemplo |
|---|---|---|
| Matrices A, B, C, D, K | Espacios o comas en una fila, puntos y coma entre filas | `[0 1; -2 -3]` |
| Vectores x(0), x̂(0) | Fila o columna | `[1; 0]`, `[1 0]` |
| Polos | Separados por comas; ± para un par conjugado; z en diseño de tiempo discreto | `-2, -3, -1±2j`, `0.5, 0` |
| Pesos Q, R | Matriz, o fila de los elementos diagonales | `[1 10 1 1]`, `[0.1]` |
| Peso g | Un elemento por entrada | `[1 2]` |
| Números | Pueden ser expresiones | `2*pi`, `sqrt(2)`, `1e-3` |

## 8. Tareas de diseño y ejercicios de autoevaluación

### 8.1 Las tareas

Elija una clase de **Tarea de diseño** en **Ejercicios** de la barra de herramientas: la planta y las condiciones de la tarea se ajustan al instante, y aparece el panel **Tarea de diseño**. Su **Número** cambia el número, y un número nuevo ajusta la tarea de ese número. Cada número sortea los parámetros de la planta y las condiciones (referencia, perturbación, estado inicial, ruido, periodo de muestreo), y el mismo número da siempre la misma tarea: dé un número a cada estudiante, y cada uno tendrá su propia tarea.

| Tarea | Objetivo | Requisitos | Libro |
|---|---|---|---|
| Servo con integrador de un motor de corriente continua | La velocidad angular sigue una referencia escalón y rechaza una perturbación escalón | Servosistema integral | Cap. 8 |
| Realimentación de estado con un observador | Devolver a 0 un masa-resorte-amortiguador del que solo se mide la posición, con ruido | Realimentación de estado y observador | Cap. 9, 10 |
| Péndulo invertido sobre carro (servo con integrador) | Llevar el carro a una posición manteniendo el péndulo vertical; el modelo antes de linealizar también debe cumplir las especificaciones | Servosistema integral que sigue x | Cap. 8, 11 |
| Control digital de un motor de corriente continua | La primera tarea con un controlador digital con un retardo de una muestra | Servosistema integral, control digital | Cap. 13 |

### 8.2 Hacer una tarea

1. Elija una tarea en **Ejercicios** y, si hace falta, cambie el **Número** en el panel **Tarea de diseño**: la planta y las condiciones se ajustan, y el control se borra.
2. El panel **Tarea de diseño n: …** da el problema, los parámetros de la planta y una tabla de requisitos y especificaciones.
3. Diseñe un controlador en los ajustes con las funciones del capítulo 6. Cada cambio se vuelve a calificar: ✓ para lo que se cumple, ✗ si no. Cuando todo se cumple, el panel dice «Se cumplen todos los requisitos y especificaciones.».

Todas las especificaciones son cotas superiores:

| Especificación | Cómo se mide |
|---|---|
| Sobreimpulso (%) | El sobreimpulso de la salida seguida, respecto a su valor final (antes de que empiece la perturbación) |
| Tiempo de establecimiento (2 %) (s) | El instante tras el cual se queda dentro de ±2 % del valor final (antes de que empiece la perturbación) |
| Mayor |u| | El mayor valor absoluto de la entrada en toda la respuesta |
| Error |r − y| al final | La diferencia entre la referencia y la salida en el tiempo final |
| Mayor |θ| (rad) | El mayor valor absoluto del ángulo del péndulo |
| Tiempo hasta que |x| queda dentro del 5 % de x(0) (s) | El instante tras el cual se cumple \|x\| ≤ 0,05 \|x(0)\| |

Si se cambian los parámetros de la planta o las condiciones de la tarea (entrada, perturbación, estado inicial, ruido, tiempo final, muestreo), el panel lo indica y la tarea no se cumple. **Empezar la tarea** los vuelve a ajustar (y borra el control). Para dejar la tarea, elija **Ninguno (sin ejercicio)** en **Ejercicios**.

### 8.3 Diseño de referencia

**Diseño de referencia** en el panel **Tarea de diseño** sustituye su diseño por uno que cumple la tarea (asignación de polos o LQR, con observador o muestreo cuando la tarea lo pide). Las especificaciones son el desempeño de este diseño de referencia más un pequeño margen, de modo que toda tarea puede cumplirse. Es solo una respuesta: cambie los polos o los pesos para encontrar un diseño que cumpla las especificaciones con más margen, o con un \|u\| menor.

<!-- shot: task -->
![Panel de una tarea de diseño](img/task.es.png)

### 8.4 En clase

- Dé una clase de tarea y un número. Los estudiantes entregan su diseño con **Copiar enlace** o **Guardar en archivo** del menú **Archivo**: el enlace o el archivo contiene la tarea (clase y número) y todo el diseño, y al abrirlo se ve la misma calificación.
- La calificación se hace en el navegador; ninguna nota se guarda ni se envía a ningún sitio.

### 8.5 Ejercicios de autoevaluación

Elija una clase bajo **Ejercicio de autoevaluación** en **Ejercicios**: aparece el panel **Ejercicio de autoevaluación**. A diferencia de una tarea de diseño, los ajustes no cambian (un ejercicio y una tarea de diseño no pueden elegirse a la vez: elegir uno retira el otro).

| Clase | Problema | Respuestas |
| --- | --- | --- |
| Linealización en torno a un equilibrio | ẍ + cẋ + a sin x = bu y un equilibrio (x = 0 o π) | a₂₁, a₂₂ de A y b₂ de B del sistema linealizado |
| La exponencial de matriz y la respuesta libre | A de 2 × 2, x(0), un instante t | x₁(t), x₂(t) de x(t) = e^(At)x(0) |
| Valores propios y estabilidad | A de 2 × 2 | Valores propios (separados por comas, en cualquier orden), asintóticamente estable o no (1/0) |
| Función de transferencia de una ecuación de estado | A, B, C | b₁, b₀, a₁, a₀ de G(s) = (b₁s + b₀)/(s² + a₁s + a₀) |
| Especificaciones de un sistema de segundo orden | ζ, ωₙ | Sobreimpulso M_p (%), tiempo de pico t_p, tiempo de establecimiento t_s ≈ 4/(ζωₙ) |
| Controlabilidad y observabilidad | A, B, C | Rangos de [B AB] y [C; CA] |
| Asignación de polos por realimentación de estado | A, B = (0 1)ᵀ, polos deseados | K = (k₁ k₂) |
| Ganancias de un servosistema con integrador | ẋ = ax + bu, y = x, polos deseados | k, k_I de u = −kx + k_I z |
| Ganancia de un observador | A, C = (1 0), polos deseados | L = (l₁, l₂)ᵀ |
| Polos del lazo con un observador | A, B, C, K, L | Los polos de todo el lazo (cuatro) |
| LQR de un sistema de primer orden | ẋ = ax + bu, q, r | Solución P de la ecuación de Riccati, ganancia K, polo del lazo cerrado |
| Discretización con un retenedor de orden cero | ẋ = ax + bu, T | a_d, b_d |
| Estabilidad de un sistema en tiempo discreto | A de 2 × 2, T | Valores propios de A_d = e^(AT), asintóticamente estable o no (1/0) |
| Control deadbeat | ẋ₁ = x₂, ẋ₂ = bu, T | K = (k₁ k₂) que pone ambos polos en 0 |
| Matriz de ganancias relativas | Matriz de ganancias estáticas G(0) | λ₁₁, λ₁₂, el emparejamiento con menos interacción (1/2) |

1. El número da el problema, y el mismo número da siempre el mismo problema (enteros pequeños, para que se resuelva a mano). Cámbielo en **Número**, o pulse **Nuevo problema** para un número al azar.
2. Introduzca las respuestas y pulse **Comprobar**: cada respuesta recibe ✓ o ✗, y se muestra el número de aciertos (una respuesta con decimales es correcta con un error de hasta el 1 %).
3. **Mostrar los pasos** muestra la resolución paso a paso con los números del problema (**Paso siguiente**); **Mostrar la solución** muestra los valores correctos.
4. **Probar en el simulador** pone el sistema del problema (con sus polos, pesos o periodo de muestreo) en los ajustes y muestra el panel que tiene la respuesta (valores propios, función de transferencia, controlabilidad y observabilidad, realimentación de estado, observador, control digital): compare la respuesta hallada a mano con la del simulador.

## 9. Guardar y compartir

- **Archivo › Copiar enlace**: un enlace cuya dirección contiene los ajustes, de la forma `#lang=…&s=…`. Al abrirlo se empieza con los mismos ajustes. Los enlaces de la edición web del libro tienen la misma forma.
- **Archivo › Guardar en archivo**, **Archivo › Abrir archivo**: los ajustes en un archivo JSON.
- **Archivo › Comparar y restablecer**: abre esta parte en el panel de ajustes, como en SigmaOmega. **Conservar la respuesta actual** conserva la respuesta temporal del momento con la etiqueta escrita encima (vacía: **Conservada 1**, **Conservada 2**, …), hasta cuatro, descartando la más antigua. La respuesta temporal traza cada respuesta conservada en su gris bajo la actual (estados continuos, salidas y entradas discontinuas, para las clases de series mostradas), con una entrada en la leyenda, para comparar un cambio de ganancia o de parámetro con lo de antes. La etiqueta de una respuesta conservada se cambia en su campo, **Borrar las conservadas** las olvida, y **Restablecer valores predeterminados** devuelve todos los ajustes a sus primeros valores. Las respuestas conservadas no se guardan en el archivo ni en el enlace.
- **Archivo › Nombre y enunciado del escenario**: abre esta parte en el panel de ajustes para escribir el **Nombre** y la **Enunciado** del escenario (una línea vacía separa párrafos). Si alguno no está vacío, se muestran en un aviso arriba de la página, sobre el panel de ajustes y los paneles. Se guardan con los ajustes en el archivo y el enlace, de modo que un escenario con su problema se da a los estudiantes como archivo o enlace. **Editar** en el aviso abre esta parte, **×** oculta el aviso (vuelve cuando cambian el nombre o la tarea), y **Borrar el nombre y el enunciado** borra ambos.
- **Archivo › Restablecer valores predeterminados**: todos los ajustes vuelven a sus primeros valores (también se borran el nombre y la tarea).
- **Archivo › Exportar resultados**: los resultados de los ajustes actuales en un archivo.
  - **Respuesta temporal (CSV)**: el tiempo t y una columna para cada estado x, salida y y entrada u (marcada `x:símbolo`); con un servosistema, la referencia r y la perturbación d; con un observador, la estimación x̂; con un modelo no lineal, la salida antes de linealizar. Una hoja de cálculo lo abre tal cual (UTF-8 con BOM).
  - **Valores propios y polos (CSV)**: los valores propios de A, los polos del lazo cerrado, del observador, de todo el lazo y los polos en z del control digital, con partes real e imaginaria, |λ|, ζ y ωn.
  - **Respuesta en frecuencia (CSV)**: la frecuencia angular ω (rad/s), la ganancia (dB) y la fase (°) de lo que muestra el panel **Respuesta en frecuencia (diagrama de Bode)** (planta, lazo cerrado o lazo), una línea por frecuencia del gráfico.
  - **Diagrama de bloques (PNG)**, **Diagrama de bloques (SVG)**: el diagrama de bloques de los ajustes como imagen (PNG a doble tamaño sobre blanco, o SVG ampliable sin pérdida), se muestre o no su panel.
  - **Matrices (MATLAB/Octave)**, **Matrices (Python/NumPy)**: A, B, C, D, x(0) y las K, Kz, Nm, L, Q, R, P del diseño y Ts, Ad, Bd, Kd, Ld del control digital (las que se usan) como script.
- **Un gráfico como PNG**: con el puntero sobre un gráfico, aparece un botón **PNG** arriba a la derecha (3.3). Guarda el gráfico como imagen PNG sobre blanco.
- En un artefacto, el visor pregunta antes de guardar un archivo.
- Elija el idioma en la cabecera; los ajustes se conservan.

## 10. El libro

Cada capítulo de *Hands-On Modern Control* tiene recuadros «pruébelo en LambdaPhi»; en la edición web tienen un enlace que abre LambdaPhi con sus ajustes.

| Libro | Funciones de LambdaPhi |
|---|---|
| Cap. 1–3 | Sistemas de ejemplo, matrices, respuesta temporal, plano de fase, valores propios |
| Cap. 4 | Función de transferencia, realizaciones en forma canónica |
| Cap. 5, 6 | Controlabilidad y observabilidad, formas canónicas |
| Cap. 7 | Realimentación de estado, asignación de polos |
| Cap. 8 | Servosistemas, perturbación, error de modelo, tareas de diseño |
| Cap. 9, 10 | Observadores, sistema completo, ruido de medida |
| Cap. 11 | LQR |
| Cap. 12, 13 | Muestreo, control digital |
| Cap. 14 | Varias entradas y varias salidas |
