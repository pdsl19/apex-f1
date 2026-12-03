# APEX // F1

Portal editorial e centro de telemetria da época **2026 de Fórmula 1**, construído com **HTML5, CSS modular puro e ES Modules**, sem frameworks nem passos de build, 100% auto-hospedado e compatível com GitHub Pages.

## Funcionalidades

- **Início (`index.html`)**: Pódio oficial do último Grande Prémio (com resultado completo expansível e indicação de Volta Mais Rápida), contagem decrescente e programa do fim de semana da próxima corrida em hora de Lisboa (`Europe/Lisbon`), resumo Top 5 de Pilotos e Construtores e acesso rápido ao Pit Wall.
- **Calendário (`calendar.html`)**: Época 2026 completa com filtros (`Todas`, `Sprint`, `Próximas`, `Canceladas`), exportação de sessões em formato **`.ics`** (UTC / RFC 5545) e ligação direta à telemetria e à página de cada circuito.
- **Classificação (`standings.html`)**: Tabelas de Pilotos e Construtores com barras proporcionais e gráfico interativo de **Evolução do Campeonato** (Top 5 Pilotos e Top 5 Construtores, incluindo pontos de Sprint).
- **Telemetria / Pit Wall (`telemetry.html`)**:
  - Modo **Corrida** e modo **Qualificação** (com filtragem automática de out-laps/in-laps em qualificação).
  - Comparador Face-Off (melhor volta, Speed Trap, setores e ritmo médio) e condições meteorológicas em pista.
  - Gráfico de tempos por volta com filtro de outliers (`>107%`), **marcadores de paragens nas boxes**, faixas de **Safety Car / VSC** e estratégia de pneus (stints).
  - Separador **Velocidade (Melhor Volta)** com carregamento sob pedido a partir de `/car_data`.
  - Partilha direta de comparações por URL e indicador da idade real dos dados em cache.
- **Páginas de Detalhe**: Circuito (`circuit.html`, com traçado GeoJSON animado e últimos 5 vencedores), Piloto (`driver.html`) e Equipa (`team.html`).
- **Navegação, Offline e Acessibilidade**: Paleta de comandos rápida (`Ctrl+K`), View Transitions, navegação por teclado nos separadores (`role="tablist"`), resumos acessíveis nos gráficos, cache SWR (`localStorage`) e Service Worker (`sw.js`) com versionamento (`CACHE_VERSION`).

## Arquitetura

- **HTML multipágina**: `index.html`, `calendar.html`, `standings.html`, `telemetry.html`, `circuit.html`, `driver.html`, `team.html`.
- **CSS modular**: `css/fonts.css`, `css/tokens.css`, `css/base.css`, `css/layout.css`, `css/components.css`.
- **JavaScript (ES Modules)**:
  - `js/api/`: `client.js` (SWR, deduplicação, timeout, retry), `jolpica.js`, `openf1.js`, `tracks.js`.
  - `js/ui/`: `hero.js`, `calendar.js`, `ics.js`, `standings.js`, `championship-chart.js`, `telemetry.js`, `speed-trace.js`, `command-palette.js`, `a11y.js`, `formatters.js`, `states.js`.
  - `js/vendor/`: bibliotecas auto-hospedadas (`Chart.js`, `GSAP`, `ScrollTrigger`, `Lenis`).
  - `sw.js` e `js/pwa.js`: cache offline controlada por `CACHE_VERSION`.

## Fontes de Dados

- [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) — resultados, classificações, calendário e histórico de circuitos.
- [OpenF1 API](https://openf1.org/) — sessões, voltas, setores, stints, boxes, controlo de corrida, meteorologia e dados de velocidade.
- [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) — geometria GeoJSON dos circuitos.

## Correr Localmente

Por usar ES Modules e Service Worker, abre o projeto através de um servidor HTTP local (ex.: extensão **Live Server** no VS Code ou Python):

```bash
python -m http.server 5500