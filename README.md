# APEX F1

Painel web de Fórmula 1 com telemetria, calendário e classificações da época 2026. Projeto académico, 100% estático: HTML, CSS modular e JavaScript com módulos ES, sem frameworks e sem passo de build.

> **Projeto não oficial.** Não é afiliado, associado nem apoiado pela Formula 1, pela FIA ou por qualquer equipa. F1 e nomes relacionados são marcas dos respetivos proprietários. Fotografias de pilotos e logótipos de equipas pertencem aos respetivos titulares.


## Demonstração

Site publicado: https://pdsl19.github.io/apex-f1/

## Funcionalidades

**01 Último GP**
- Resultado oficial do último Grande Prémio com pódio em layout assimétrico (vencedor em destaque).
- Faixa do próximo GP com contagem decrescente no fuso Europe/Lisbon.

**02 Telemetria (Pit Wall)**
- Comparador de ritmo entre dois pilotos de qualquer corrida já disputada: melhor volta, ritmo médio, setores S1, S2 e S3 (o mais rápido a roxo), speed trap e delta médio.
- Gráfico de tempos por volta (Chart.js) com filtro para ocultar voltas lentas (acima de 107% da mediana: Safety Car, boxes).
- Meteorologia em pista (asfalto, ar, humidade, seco ou chuva).
- Estratégia de pneus por stints, com legenda de compostos.
- Estado da comparação no URL (`?gp=...&d1=...&d2=...`) e botão para copiar o link.

**03 Calendário 2026**
- Filtros: Todas, Sprint, Próximas e Canceladas.
- Fins de semana Sprint assinalados e rondas canceladas identificadas.
- Atalhos para a página do circuito e para a telemetria da corrida.

**04 Classificação**
- Pilotos e Construtores, com barras proporcionais de pontos e cores das equipas.
- Grelha completa expansível nos pilotos.

**Página de circuito**
- Traçado real do circuito em SVG animado com GSAP (GeoJSON do repositório `bacinger/f1-circuits`) e ficha técnica: comprimento, voltas, curvas, zonas e recorde de volta.

**Experiência**
- Paleta de comandos com `Ctrl+K` (secções e circuitos), com navegação por teclado.
- Intro de semáforos F1 (uma vez por sessão, no máximo 3 segundos, pode ser saltada).
- Scroll suave (Lenis), revelações ao scroll (GSAP ScrollTrigger) e transições entre páginas (View Transitions API, em browsers compatíveis).
- Relógio em direto de Lisboa.

## Fontes de dados

| Fonte | Utilização | Endpoints principais |
| --- | --- | --- |
| [Jolpica F1 API](https://github.com/jolpica/jolpica-f1) (compatível com Ergast) | Classificações, resultados, calendário | `/current/driverStandings.json`, `/current/constructorStandings.json`, `/current/last/results.json`, `/current.json` |
| [OpenF1 API](https://openf1.org/) | Telemetria e sessões | `/sessions`, `/drivers`, `/weather`, `/laps`, `/stints` |
| [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) | Traçados dos circuitos (GeoJSON) | `circuits/{ficheiro}.geojson` |

Não são usadas chaves de API nem existe backend. Todos os pedidos são feitos diretamente pelo browser.

## Estrutura do projeto

```text
.
├── index.html                # Página principal (4 secções)
├── circuit.html              # Página de circuito (?id=<circuitId>)
├── css/
│   ├── tokens.css            # Variáveis: cores, tipografia, espaçamento, motion
│   ├── base.css              # Reset, acessibilidade, View Transitions
│   ├── layout.css            # Grelha, navbar, secções numeradas, rodapé
│   └── components.css        # Cartões, tabelas, gráficos, intro, paleta Ctrl+K
├── js/
│   ├── intro-guard.js        # Evita o flash da intro em sessões já vistas
│   ├── main.js               # Orquestração da página principal
│   ├── circuit-page.js       # Orquestração da página de circuito
│   ├── api/
│   │   ├── client.js         # Fetch com cache, timeout, retry e deduplicação
│   │   ├── jolpica.js        # Endpoints da Jolpica
│   │   ├── openf1.js         # Endpoints da OpenF1
│   │   └── tracks.js         # GeoJSON para caminho SVG
│   ├── data/
│   │   ├── teams.js          # Cores das equipas e dos compostos de pneus
│   │   └── circuits.js       # Metadados dos circuitos, Sprint e rondas canceladas
│   ├── ui/
│   │   ├── formatters.js     # Tempos, datas (Europe/Lisbon), escape de HTML
│   │   ├── states.js         # Estados: skeleton, vazio, erro e sucesso
│   │   ├── hero.js           # Último GP, pódio e contagem decrescente
│   │   ├── telemetry.js      # Meteorologia, Face-Off, gráfico e stints
│   │   ├── calendar.js       # Calendário e filtros
│   │   ├── standings.js      # Classificações
│   │   └── command-palette.js
│   └── motion/
│       └── animations.js     # Lenis, GSAP, intro, scroll spy
└── assets/
    ├── drivers/              # {ACRONIMO}.png  (ex.: NOR.png)
    └── teams/                # {constructorId}.png  (ex.: mclaren.png)
```

## Correr localmente

O projeto usa módulos ES (`import` e `export`), por isso **não funciona abrindo o `index.html` com duplo clique** (`file://`). É preciso um servidor local:

```bash
# Clonar o repositório
git clone https://github.com/pdsl19/apex-f1.git
cd apex-f1

# Opção 1: Python
python -m http.server 5500
# abrir http://127.0.0.1:5500/

# Opção 2: VS Code
# Extensão "Live Server" e botão "Go Live"
```

## Publicar no GitHub Pages

1. Fazer push do projeto para o repositório.
2. Em **Settings > Pages**, escolher **Deploy from a branch**, branch `main` e pasta `/ (root)`.
3. Aguardar a publicação e abrir o URL indicado.

Atenção: o GitHub Pages distingue maiúsculas de minúsculas nos nomes de ficheiros e o Windows não. Confirma que `assets/drivers/NOR.png` está escrito exatamente assim no repositório.

## Decisões técnicas

- **Sem frameworks nem build.** Compatível com GitHub Pages, fácil de ler e de manter.
- **CSS modular com tokens.** Paleta F1 (carbon `#15151E`, vermelho `#E10600`), cores das equipas usadas apenas em dados.
- **Camada de API única.** `client.js` concentra cache (memória e `localStorage`, com revalidação em segundo plano), timeout, retry com backoff e deduplicação de pedidos em simultâneo. Erros 4xx não são repetidos.
- **Quatro estados em todas as vistas de dados:** carregamento (skeleton), vazio, erro com "Tentar de novo" e sucesso.
- **Segurança.** Todo o texto vindo de APIs é escapado antes de entrar no HTML, existe Content-Security-Policy e as bibliotecas externas têm versão fixa.
- **Acessibilidade.** Skip link, foco visível, navegação por teclado, contraste AA e `prefers-reduced-motion` respeitado.
- **Bibliotecas** (versões fixas): Chart.js 4.4.7, GSAP e ScrollTrigger 3.12.5, Lenis 1.1.18.

## Limitações conhecidas

- A telemetria só existe para corridas já disputadas e depende da disponibilidade de dados na OpenF1. Sessões sem dados mostram o estado vazio.
- As APIs são de terceiros e têm limites de pedidos e eventuais atrasos na atualização dos dados.
- As transições entre páginas (View Transitions) só funcionam em browsers baseados em Chromium. Nos restantes a navegação é normal.
- Os dados de zonas por circuito e os recordes de volta são guardados localmente e podem ficar desatualizados.

## Roadmap

- Programa do fim de semana na faixa "Próxima Corrida" e botão "Adicionar ao calendário" (.ics).
- Resultado completo do último GP e gráfico de evolução do campeonato.
- Páginas de piloto e de equipa.
- Marcadores de boxes e Safety Car no gráfico, traçado de velocidade e comparação na qualificação.
- Vencedores anteriores na página de circuito.
- Fontes e bibliotecas locais e service worker para funcionamento offline.

## Créditos

Desenvolvido por Pedro Lopes. Dados: Jolpica F1 API, OpenF1 API e bacinger/f1-circuits. Fontes: Barlow Condensed, Inter e JetBrains Mono (licença SIL OFL).
