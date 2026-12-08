/* ============================================================
   <granado-table>
   Tabela com card embutido. Card no mesmo formato visual do
   <granado-simple-card> (span absoluto na esquerda como faixa
   colorida). Estrutura fixa:

       <granado-table>      <- host
         <div>              <- card
           <span></span>    <- faixa lateral colorida (4px)
           <table>          <- tabela (largura 100%)
             ...
           </table>
           <div>            <- footer de paginacao (opcional)
         </div>
       </granado-table>

   Atributos:
     columns             - JSON array. Cada coluna:
                           { key, label, mono?, cellStyle?, width?, align?, filterable?, sortable?, allowExport?, hidden? }
                           - width: CSS valido (ex: "120px", "18%", "10ch").
                           - align: "left" | "center" | "right" (aplica em th+td).
                           - filterable: false desabilita o filtro nesta coluna
                             (default: true quando isenablefilter ativo).
                           - sortable: false desabilita a ordenacao nesta coluna
                             (default: true quando isenablesort ativo).
                           - allowExport: false remove esta coluna do CSV/PDF
                             (default: true). Nao afeta a exibicao na tabela.
                           - hidden: true esconde a coluna da tabela (cabecalho,
                             celulas, filtro por coluna e filtro global), mas ela
                             continua no CSV/PDF — a menos que allowExport seja
                             false (default: false).
     rows                - JSON array. Cada linha: objeto com chaves = key das colunas.
                           Linha pode ter "_bg" para sobrepor a cor de fundo
                           padrao (ex: destacar uma linha especifica).
                           Linha pode ter "children" (array de linhas, mesmas
                           keys): a linha vira EXPANSIVEL — ganha um triangulo (▶)
                           na 1a coluna que gira para ▼ ao abrir e, ao clicar, mostra
                           as linhas-filhas logo abaixo (com o marcador ↳ dourado
                           antes da 1a coluna). A linha-pai com filhos NAO dispara
                           onclickevent (apenas expande/recolhe); o clique num
                           filho dispara onclickevent com a linha-filha e
                           rowIndex = -1. Filhos nao entram em ordenacao, filtro,
                           paginacao nem export.
     color               - cor "global" de destaque (default: #1C5C31). Usada
                           na faixa lateral, filtros, ordenacao, titulo, botoes
                           de export, paginacao e chevron dos children. Serve de
                           fallback para as cores individuais abaixo.
     gross-border-color  - cor SO da faixa lateral grossa (4px, esquerda).
                           Default: valor de "color".
     title-color         - cor SO do titulo da tabela (tabletitle). O titulo usa
                           o mesmo estilo "eyebrow" dos cards (9px, 900, uppercase,
                           letter-spacing .2em). Default: "#8A9E8E".
     soft-border-color   - cor das bordas finas da tabela (contorno do card,
                           separadores de header/celulas/rodape).
                           Default: "#E5DDC8".
     onrender            - JS por celula. Variaveis: cell, col, row, rowIndex.
                           Retorne string com o HTML da celula.
     onrenderrow         - JS por LINHA (decide a cor de fundo e se "pulsa").
                           Variaveis: row, rowIndex. Retorne:
                             - "" / null           -> sem cor (cai em _bg/zebra)
                             - "#RRGGBB" (string)  -> cor de fundo da linha
                             - { color, animate, animateColor } -> cor + pulse
                               animate:true liga a animacao de alerta (anel de
                               box-shadow que expande, igual ao granado-submenu-
                               pesagem); animateColor define a cor do anel
                               (default: a propria color, ou #8C1A1A).
                           Precedencia da cor: onrenderrow -> _bg -> zebra.
                           Em JS use a propriedade .onRenderRow = (row, i) => (...).
     onclickevent        - JS ao clicar (single-click) na linha.
                           Variaveis: row, rowIndex, event. Opcional.
     ondoubleclickevent  - JS ao dar duplo-clique na linha.
                           Variaveis: row, rowIndex, event. Opcional.
     isenablepagination  - "true" para ativar paginacao. Default: false.
     pagesize            - linhas por pagina quando paginado. Default: 25.
     tablelayout         - "auto" (default) ou "fixed". Use "fixed" quando
                           quiser que os widths das colunas sejam estritos
                           (conteudo nao expande a celula).
     isenableexportcsv   - "false" para esconder botao "Exportar CSV". Default: true.
     isenableexportpdf   - "false" para esconder botao "Exportar PDF". Default: true.
                           PDF abre janela com a tabela e dispara dialogo de impressao
                           (usuario escolhe "Salvar como PDF").
     exportfilename      - nome base do arquivo exportado (sem extensao).
     onExport            - dispara ao clicar em Exportar CSV/PDF, ANTES de gerar o
                           arquivo. Permite definir o nome e o titulo na hora:
                           detail = { type: "csv"|"pdf", filename, title, rowCount }
                           - altere detail.filename (sem extensao) e/ou detail.title
                             (titulo do PDF; vazio usa o filename);
                           - return false (ou event.preventDefault() no CustomEvent)
                             cancela a exportacao.
                           Aceita atributo com JS (variaveis: event, detail),
                           propriedade com funcao (detail, event) ou o CustomEvent
                           "table-export" (cancelavel).
                           Default: "export_ddMMHHhhmmss" gerado no momento do clique.
     tabletitle          - titulo opcional. Renderizado acima da tabela e
                           usado como cabecalho do PDF exportado.
     rowaltcolor         - cor de fundo das linhas alternadas (zebra).
                           Default: "#FEF0CC". Use "none" ou "" para desabilitar.
                           "_bg" por linha sempre sobrepoe esta cor.
     expandedrowcolor    - cor de destaque do grupo expandido (pai + children).
                           A linha-pai fica nesta cor; os filhos usam um tom mais
                           claro (igual para todos) da mesma cor.
                           Default: "#D6E4F5" (azul).
                           Use hex (#rgb/#rrggbb) para os tons serem derivados.
     childrowcolor       - opcional: cor FIXA das linhas-filhas (ignora os tons
                           derivados de expandedrowcolor).
     rowheight           - padding vertical das celulas (CSS valido).
                           Default: "4px" (linhas finas). Aumente para
                           "8px", "12px", etc. para linhas mais altas.
     isenablefilter      - "false" desativa filtros por coluna. Default: true.
                           Quando ativo, exibe um icone de funil no cabecalho
                           de cada coluna; ao clicar, abre popup com input
                           de busca (filtro por substring case-insensitive).
                           Tambem exibe filtro global a direita do titulo.
                           Filtros aplicam antes da paginacao e do export.
                           A busca casa com o valor puro OU com o texto exibido
                           pelo onrender (ex.: "NEW" renderizado como "NOVO"
                           acha por "new" e por "novo"; tags HTML nao contam).
     isenablesort       - "false" desativa ordenacao. Default: true.
                           Quando ativo, header da coluna vira clicavel e
                           cicla: nada -> ascendente -> descendente -> nada.
                           Ordenacao aplica entre filtro e paginacao.
     isenableadvancedfilter - "true" liga o filtro avancado. Default: false.
                           E independente do isenablefilter: exibe um botao de funil
                           a direita do titulo que abre um painel subindo da base da
                           tela. O painel fica no <body> (position:fixed), fora do card.
                           NAO altera as linhas: so coleta os valores e dispara os
                           eventos abaixo. Quem filtra e o servidor; atualize a tabela
                           com setAttribute('rows', ...) no retorno.
     advancedfilterdata  - JSON array com os campos do painel. Cada campo:
                           { filterKey?, filterName, filterType, filterDefaultDropdownValues? }
                           - filterKey: identificador tecnico do campo (ex.: nome do
                             parametro na API). Default: "".
                           - filterName: rotulo do campo no painel.
                           - filterType: "text", "dropdown", "number" ou "date"
                             (o valor vem como yyyy-MM-dd). Outro valor vira "text".
                           - filterDefaultDropdownValues: opcoes do dropdown.
     onAdvancedFilterClick - ao clicar em Filtrar (o painel fecha antes de disparar).
     onAdvancedFilterClear - ao clicar em Limpar (campos limpos; o painel fecha antes de disparar).
                           Ambos aceitam atributo com JS (variaveis: event, detail),
                           propriedade com funcao (detail, event) ou os CustomEvents
                           "advanced-filter-click" / "advanced-filter-clear".
                           detail = {
                             filters: [{ filterKey, filterName, filterType, filterValue }]
                           }
                           Um item por campo, na ordem de advancedfilterdata;
                           valor vazio vem como "".

   Exportacao:
     - Sempre exporta TODAS as linhas (ignora paginacao).
     - Celulas com HTML/CSS inline (ex.: um <span> estilizado) sao exportadas
       apenas com o TEXTO (as tags/estilos sao removidos) — no CSV e no PDF.
     - Cada celula sai em UMA linha: quebras de linha, tab e NBSP viram espaco;
       caracteres de controle e invisiveis sao removidos; espacos repetidos
       viram um so. Assim um texto com Enter nao quebra o CSV.
     - CSV inclui BOM UTF-8 para abrir corretamente no Excel.

   Observacoes:
     - rowIndex passado aos handlers eh sempre o indice GLOBAL na
       lista original (nao o indice da pagina).
     - Quando ambos os handlers de click coexistem, o single-click
       eh adiado ~250ms para evitar disparo junto com o dblclick.

   Exemplo:

   <granado-table
     color="#1C5C31"
     isenablepagination="true"
     pagesize="50"
     columns='[
       { "key": "cod",    "label": "Codigo MP", "mono": true },
       { "key": "mat",    "label": "Material" },
       { "key": "pesado", "label": "Pesado (kg)", "mono": true },
       { "key": "status", "label": "Status" },
       { "key": "acao",   "label": "" }
     ]'
     rows='[ ... muitas linhas ... ]'
     onclickevent="console.log('select', row.cod)"
     ondoubleclickevent="alert('abrir ' + row.cod)">
   </granado-table>
   ============================================================ */

/* __granado_guard__ */
if (!customElements.get('granado-table')) {
  class GranadoTable extends HTMLElement {
    static get observedAttributes() {
      return ['columns', 'rows', 'color', 'gross-border-color', 'title-color', 'soft-border-color', 'onrender', 'onrenderrow', 'onclickevent', 'ondoubleclickevent', 'isenablepagination', 'pagesize', 'tablelayout', 'isenableexportcsv', 'isenableexportpdf', 'exportfilename', 'tabletitle', 'rowaltcolor', 'childrowcolor', 'expandedrowcolor', 'rowheight', 'isenablefilter', 'isenablesort', 'isenableadvancedfilter', 'advancedfilterdata'];
    }

    constructor() {
      super();
      this._filters = {};
      this._openFilter = null;
      this._filterDocHandler = null;
      this._globalFilter = '';
      this._sort = { key: null, dir: null };
      this._expanded = new Set();   // linhas-pai expandidas (por __i estável)
      this._advValues = {};         // valores do filtro avançado (por filterName)
      this._advOpen = false;
      this._advApplied = false;     // ultimo "Filtrar" tinha algum valor (funil preenchido)
      this._advFns = {};
      this._dispCache = null;       // texto exibido (onrender) por linha/coluna, p/ o filtro
    }

    connectedCallback() {
      // Lazy-props: funcao atribuida antes do upgrade do elemento (Apriso).
      ['onAdvancedFilterClick', 'onAdvancedFilterClear', 'onExport'].forEach(p => {
        if (Object.prototype.hasOwnProperty.call(this, p)) { const v = this[p]; delete this[p]; this[p] = v; }
      });
      // No Apriso a tela inteira fica dentro de um <form>: Enter num input da tabela
      // enviaria o form e recarregaria a pagina. Os filtros aplicam ao digitar, entao
      // o Enter nao tem funcao aqui.
      if (!this._enterGuard) {
        this._enterGuard = e => { if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') e.preventDefault(); };
        this.addEventListener('keydown', this._enterGuard);
      }
      this.render();
    }

    disconnectedCallback() {
      this._removeFilterDocClick();
      this._destroyAdvancedSheet();
    }

    attributeChangedCallback(name) {
      if (name === 'rows' || name === 'pagesize' || name === 'isenablepagination') this._page = 0;
      if (name === 'rows' || name === 'columns') this._expanded = new Set();   // dados novos: recolhe tudo
      // O que aparece na tela mudou: descarta o cache de texto exibido do filtro.
      if (name === 'rows' || name === 'columns' || name === 'onrender') this._dispCache = null;
      this.render();
    }

    render() {
      const allColumns = JSON.parse(this.getAttribute('columns') || '[]');
      // hidden:true -> fora da tela (cabecalho, celulas, filtros), mas continua no
      // CSV/PDF (respeitando allowExport). O export recebe allColumns.
      const columns = allColumns.filter(c => c && c.hidden !== true && c.hidden !== 'true');
      const allRows = JSON.parse(this.getAttribute('rows') || '[]');
      // Índice estável por linha (sobrevive a filtro/ordenação/paginação) —
      // usado como chave do estado de expansão dos "children".
      allRows.forEach((r, idx) => { if (r && typeof r === 'object') r.__i = idx; });
      const hasChildrenAny = allRows.some(r => r && Array.isArray(r.children) && r.children.length > 0);
      const color = this.getAttribute('color') || '#1C5C31';
      // Overrides individuais: caem para "color" (ou bege padrao) se nao setados.
      const grossBorderColor = this.getAttribute('gross-border-color') || color;
      const titleColor = this.getAttribute('title-color') || '#8A9E8E';
      const softBorderColor = this.getAttribute('soft-border-color') || '#E5DDC8';
      const onRender = new Function('cell', 'col', 'row', 'rowIndex', this.getAttribute('onrender') || 'return cell;');
      // onRenderRow: decide cor da linha + se pulsa. Propriedade tem prioridade
      // sobre o atributo (permite passar uma função no setup em JS).
      const onRenderRowAttr = this.getAttribute('onrenderrow');
      const onRenderRow = this._onRenderRowFn
        || (onRenderRowAttr ? new Function('row', 'rowIndex', onRenderRowAttr) : null);
      const rowStyleFor = (row, idx) => {
        if (!onRenderRow) return null;
        let res;
        try { res = onRenderRow.call(this, row, idx); }
        catch (e) { console.error('[granado-table] onrenderrow error:', e); res = null; }
        return this._normalizeRowStyle(res);
      };
      const onClickAttr = this.getAttribute('onclickevent');
      const onDblClickAttr = this.getAttribute('ondoubleclickevent');
      const hasClick = !!onClickAttr;
      const hasDblClick = !!onDblClickAttr;
      // Expansível também torna as linhas "interativas" (clicáveis) mesmo sem onclick.
      const interactive = hasClick || hasDblClick || hasChildrenAny;

      const isFilterEnabled = this.getAttribute('isenablefilter') !== 'false';
      const isSortEnabled = this.getAttribute('isenablesort') !== 'false';
      const filteredRows = isFilterEnabled ? this._applyFilters(allRows, columns, onRender) : allRows;
      const sortedRows = isSortEnabled ? this._applySort(filteredRows) : filteredRows;

      const isPaginated = this.getAttribute('isenablepagination') === 'true';
      const pageSize = Math.max(1, parseInt(this.getAttribute('pagesize') || '25', 10));
      const totalPages = isPaginated ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1;
      let currentPage = this._page || 0;
      if (currentPage >= totalPages) currentPage = totalPages - 1;
      if (currentPage < 0) currentPage = 0;
      this._page = currentPage;

      const pageStart = isPaginated ? currentPage * pageSize : 0;
      const pageRows = isPaginated ? sortedRows.slice(pageStart, pageStart + pageSize) : sortedRows;

      const rowHeight = this.getAttribute('rowheight') || '4px';
      const TH_BASE = `font-size:9px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#8A9E8E;padding:7px 12px;border-bottom:1px solid ${softBorderColor};background:#F4EED9`;
      const TD_BASE = `padding:${rowHeight} 12px;vertical-align:middle;border-bottom:1px solid ${softBorderColor}`;
      const MONO = ";font-family:Arial,'DejaVu Sans',Helvetica,sans-serif";

      const colgroup = columns.some(c => c.width)
        ? `<colgroup>${columns.map(c => `<col${c.width ? ` style="width:${c.width}"` : ''}>`).join('')}</colgroup>`
        : '';

      const headers = columns.map(col => {
        const align = col.align || 'left';
        const style = `${TH_BASE};text-align:${align}`;
        const showFilter = isFilterEnabled && col.filterable !== false;
        const showSort = isSortEnabled && col.sortable !== false;
        const isFilterActive = !!(this._filters[col.key] && this._filters[col.key].trim());
        const filterIcon = showFilter ? this._filterIconHtml(col.key, isFilterActive, color) : '';
        const sortDir = (this._sort.key === col.key) ? this._sort.dir : null;
        const sortIcon = showSort ? this._sortIconHtml(sortDir, color) : '';
        const labelHtml = col.label || '';
        const labelPart = showSort
          ? `<span data-sort-key="${col.key}" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;user-select:none">${labelHtml}${sortIcon}</span>`
          : `<span>${labelHtml}</span>`;
        return `<th style="${style}"><span style="display:inline-flex;align-items:center;gap:6px;vertical-align:middle">${labelPart}${filterIcon}</span></th>`;
      }).join('');

      const rowAltAttr = this.getAttribute('rowaltcolor');
      const rowAltColor = (rowAltAttr === 'none' || rowAltAttr === '') ? '' : (rowAltAttr || '#FEF0CC');

      // Destaque do grupo expandido: pai na cor base, filhos num tom mais claro da mesma cor.
      const expandedColor = this.getAttribute('expandedrowcolor') || '#D6E4F5';
      const childRowAttr = this.getAttribute('childrowcolor');
      const childBg = childRowAttr || this._mixHex(expandedColor, '#FFFFFF', 0.55) || expandedColor;
      // Hover do grupo expandido segue a mesma cor (pai um pouco mais escuro; filho entre o tom dele e o do pai).
      const expandedHover = this._mixHex(expandedColor, '#000000', 0.07) || '';
      const childHover = this._mixHex(expandedColor, '#FFFFFF', 0.25) || '';
      const ctx = { columns, onRender, TD_BASE, MONO, color, hasClick, hasDblClick };
      const body = pageRows.map((row, i) => {
        const globalIdx = pageStart + i;
        const hasCh = Array.isArray(row.children) && row.children.length > 0;
        const expanded = hasCh && this._expanded.has(row.__i);
        const rs = rowStyleFor(row, globalIdx);
        // Expandido: destaque sobrepoe a zebra (onrenderrow e _bg continuam com prioridade).
        const altBg = (rs && rs.color) || row._bg || (expanded ? expandedColor : '') || (rowAltColor && i % 2 === 1 ? rowAltColor : '');
        let html = this._rowTrHtml(row, ctx, {
          globalIdx, hasChildren: hasCh, expanded, altBg, hoverBg: expanded ? expandedHover : '',
          anim: !!(rs && rs.animate), animColor: rs && rs.animateColor,
        });
        // Linhas-filhas renderizadas logo abaixo da linha-pai, quando expandida.
        if (expanded) {
          html += row.children.map((ch, ci) => {
            const crs = rowStyleFor(ch || {}, -1);
            return this._rowTrHtml(ch || {}, ctx, {
              globalIdx, isChild: true, parentI: row.__i, childIdx: ci, childClickable: hasClick,
              childBg: (crs && crs.color) || (ch && ch._bg) || childBg, hoverBg: childHover, anim: !!(crs && crs.animate), animColor: crs && crs.animateColor,
            });
          }).join('');
        }
        return html;
      }).join('');

      const tableLayout = this.getAttribute('tablelayout') === 'fixed' ? 'fixed' : 'auto';

      const isCsv = this.getAttribute('isenableexportcsv') !== 'false';
      const isPdf = this.getAttribute('isenableexportpdf') !== 'false';
      const hasExports = isCsv || isPdf;

      const tableTitleAttr = this.getAttribute('tabletitle');
      const isAdvancedEnabled = this.getAttribute('isenableadvancedfilter') === 'true';
      const headerFilters = isAdvancedEnabled
        ? `<div style="display:flex;align-items:center;gap:8px">${isFilterEnabled ? this._renderGlobalFilter() : ''}${this._renderAdvancedButton(color)}</div>`
        : (isFilterEnabled ? this._renderGlobalFilter() : '');
      const headerHtml = (tableTitleAttr || isFilterEnabled || isAdvancedEnabled) ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px">
                    ${tableTitleAttr
          ? `<h2 style="margin:0;font-size:9px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:${titleColor};font-family:inherit">${tableTitleAttr}</h2>`
          : '<div></div>'}
                    ${headerFilters}
                  </div>` : '';

      const showFooter = isPaginated || hasExports;
      const footer = showFooter ? this._renderFooter({
        isPaginated, isCsv, isPdf,
        currentPage, totalPages,
        totalRows: sortedRows.length,
        pageStart,
        pageRowCount: pageRows.length,
        color,
        softBorder: softBorderColor,
      }) : '';

      const filterPopup = this._openFilter ? this._renderFilterPopup() : '';

      this.innerHTML = `
              <div style="
                  display: block;
                  position: relative;
                  background: #FDFAF1;
                  border: 1px solid ${softBorderColor};
                  border-radius: 8px;
                  padding: 18px;
                  box-shadow: 0 1px 3px rgba(0,0,0,0.06);
                  font-family: 'Poppins', 'DejaVu Sans', Arial, sans-serif;
              ">
                  <span style="
                      position: absolute;
                      top: 0; left: 0;
                      width: 4px; height: 100%;
                      background: ${grossBorderColor};
                      border-radius: 8px 0 0 8px;
                  "></span>

                  ${headerHtml}
                  <div style="overflow-x:auto;-webkit-overflow-scrolling:touch">
                      <table style="width:100%;min-width:max-content;border-collapse:collapse;font-size:11px;table-layout:${tableLayout}">
                          ${colgroup}
                          <thead><tr>${headers}</tr></thead>
                          <tbody>${body}</tbody>
                      </table>
                  </div>
                  ${footer}
                  ${filterPopup}
              </div>
          `;

      if (hasExports) this._wireExports(sortedRows, allColumns, color);
      if (isPaginated) this._wireFooter(totalPages);
      if (interactive) this._wireRowEvents(sortedRows, pageStart, hasClick, hasDblClick, onClickAttr, onDblClickAttr);
      if (isFilterEnabled) {
        this._wireFilterIcons();
        this._wireGlobalFilter();
      }
      if (isSortEnabled) this._wireSortHeaders();
      if (this._openFilter) this._wireFilterPopup();
      this._wireRowAnimations();
      this._syncAdvancedSheet(isAdvancedEnabled, color, softBorderColor);
    }

    // onRenderRow (propriedade JS): função (row, rowIndex) => cor | { color, animate, animateColor }.
    get onRenderRow() { return this._onRenderRowFn || null; }
    set onRenderRow(fn) { this._onRenderRowFn = (typeof fn === 'function') ? fn : null; if (this.isConnected) this.render(); }

    // Normaliza o retorno do onRenderRow para { color, animate, animateColor }.
    _normalizeRowStyle(res) {
      if (!res) return null;
      if (typeof res === 'string') return { color: res, animate: false, animateColor: res };
      if (typeof res === 'object') {
        const color = res.color || res.bg || '';
        const animate = !!(res.animate || res.pulse || res.animated);
        const animateColor = res.animateColor || res.pulseColor || color || '#8C1A1A';
        return { color, animate, animateColor };
      }
      return null;
    }

    // Aplica o pulse (anel de box-shadow que expande) nas linhas com data-anim,
    // via Web Animations API — mesma keyframe/timing do granado-submenu-pesagem.
    _wireRowAnimations() {
      this.querySelectorAll('tbody tr[data-anim="1"]').forEach(tr => {
        if (!tr.animate) return;
        const c = this._hexToRgb(tr.getAttribute('data-anim-color') || '#8C1A1A');
        tr.animate(
          [
            { boxShadow: `0 0 0 0 rgba(${c.r},${c.g},${c.b},0.55)` },
            { boxShadow: `0 0 0 7px rgba(${c.r},${c.g},${c.b},0)` },
          ],
          { duration: 1200, iterations: Infinity, easing: 'ease-in-out' }
        );
      });
    }

    _hexToRgb(hex) {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
      if (m) { const n = parseInt(m[1], 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }; }
      return { r: 140, g: 26, b: 26 };
    }

    _renderExportButtons(isCsv, isPdf, color) {
      const iconBase = `width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:block"`;
      const fileShape = `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>`;
      const label = (text) => `<text x="12" y="19" text-anchor="middle" font-size="6.5" font-weight="800" stroke="none" fill="currentColor" font-family="'Poppins',Arial,sans-serif">${text}</text>`;
      const ICON_CSV = `<svg ${iconBase}>${fileShape}${label('CSV')}</svg>`;
      const ICON_PDF = `<svg ${iconBase}>${fileShape}${label('PDF')}</svg>`;

      const btn = (icon, action, title) => `
        <button type="button" data-export-action="${action}" title="${title}" aria-label="${title}" style="width:30px !important;
          height:30px !important;
          display:inline-flex;
          align-items:center;
          justify-content:center;
          padding:0;
          border:1px solid #D6CDA4;
          background:#FDFAF1;
          color:${color};
          border-radius:4px;
          cursor:pointer;
          font-family:inherit;
        ">${icon}</button>
      `;
      return `${isCsv ? btn(ICON_CSV, 'csv', 'Exportar CSV') : ''}${isPdf ? btn(ICON_PDF, 'pdf', 'Exportar PDF') : ''}`;
    }

    _wireExports(allRows, columns, color) {
      this.querySelectorAll('[data-export-action]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const action = btn.getAttribute('data-export-action');
          const exp = this._fireExport(action, allRows, e);
          if (!exp) return;   // cancelado no onExport
          if (action === 'csv') this._exportCsv(allRows, columns, exp.filename);
          if (action === 'pdf') this._exportPdf(allRows, columns, exp.filename, color, exp.title);
        });
      });
    }

    get onExport() { return this._onExportFn || null; }
    set onExport(fn) { this._onExportFn = typeof fn === 'function' ? fn : null; }

    // Dispara antes de gerar o arquivo. Quem escuta pode trocar detail.filename e
    // detail.title, ou cancelar (return false / event.preventDefault()).
    // Ordem: CustomEvent "table-export" -> propriedade onExport -> atributo onexport.
    _fireExport(type, rows, ev) {
      const detail = {
        type,                                           // "csv" | "pdf"
        filename: this._buildFilename(),                // sem extensao
        title: this.getAttribute('tabletitle') || '',   // so usado no PDF
        rowCount: rows.length,
      };
      let cancel = false;
      const run = (fn, args) => {
        try { if (fn.apply(this, args) === false) cancel = true; }
        catch (err) { console.error('[granado-table] onexport error:', err); }
      };
      const ce = new CustomEvent('table-export', { bubbles: true, composed: true, cancelable: true, detail });
      if (!this.dispatchEvent(ce)) cancel = true;
      if (this._onExportFn) run(this._onExportFn, [detail, ev]);
      const h = this.getAttribute('onexport');
      if (h) run(new Function('event', 'detail', h), [ev, detail]);
      if (cancel) return null;

      const filename = this._cleanFilename(detail.filename) || this._buildFilename();
      const title = String(detail.title == null ? '' : detail.title).trim() || filename;
      return { filename, title };
    }

    // Nome de arquivo seguro: sem extensao repetida e sem caracteres invalidos no Windows.
    _cleanFilename(v) {
      return String(v == null ? '' : v)
        .trim()
        .replace(/\.(csv|pdf)$/i, '')
        .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '_')
        .trim();
    }

    _buildFilename() {
      const custom = this.getAttribute('exportfilename');
      if (custom) return custom;
      const d = new Date();
      const pad = n => String(n).padStart(2, '0');
      const dd = pad(d.getDate());
      const MM = pad(d.getMonth() + 1);
      const HH = pad(d.getHours());
      const hh = pad(((d.getHours() + 11) % 12) + 1);
      const mm = pad(d.getMinutes());
      const ss = pad(d.getSeconds());
      return `export_${dd}${MM}${HH}${hh}${mm}${ss}`;
    }

    // Extrai apenas o TEXTO de um valor de célula para a exportação (CSV e PDF),
    // sempre em UMA linha limpa:
    //   - HTML/entidades viram texto (<br> e fim de bloco viram espaco);
    //   - quebras de linha (\r \n \u2028 \u2029), tab e NBSP viram espaco;
    //   - caracteres de controle e invisiveis (zero-width, BOM) sao removidos;
    //   - espacos repetidos viram um so, e as pontas sao aparadas.
    _cellText(v) {
      let s = v == null ? '' : String(v);
      if (s.indexOf('<') !== -1 || s.indexOf('&') !== -1) {
        // <br> e blocos (p/div/li/tr/td/th/h1-h6) separam texto: sem isso "a<br>b" viraria "ab".
        s = s.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(p|div|li|tr|td|th|h[1-6])\b[^>]*>/gi, ' $&');
        // DOMParser e inerte: nao carrega imagens nem roda handlers do conteudo.
        const doc = new DOMParser().parseFromString('<!doctype html><body>' + s, 'text/html');
        s = doc.body ? (doc.body.textContent || '') : s;
      }
      return s
        .replace(/[\r\n\t\f\v\u0085\u2028\u2029\u00A0]/g, ' ')
        .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\u2060\uFEFF]/g, '')
        .replace(/ {2,}/g, ' ')
        .trim();
    }

    _exportCsv(rows, columns, filename) {
      const cols = columns.filter(c => c.allowExport !== false);   // allowExport:false -> fora do export
      const escape = v => {
        const s = v == null ? '' : String(v);
        return /["\n\r,;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const headerLine = cols.map(c => escape(this._cellText(c.label) || c.key)).join(',');
      const dataLines = rows.map(row => cols.map(c => escape(this._cellText(row[c.key]))).join(','));
      const csv = [headerLine, ...dataLines].join('\r\n');
      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
      this._download(blob, filename + '.csv');
    }

    _download(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    _exportPdf(rows, columns, filename, color, title) {
      const cols = columns.filter(c => c.allowExport !== false);   // allowExport:false -> fora do export
      const escapeHtml = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
      const heading = title || this.getAttribute('tabletitle') || filename;
      const rowAltAttr = this.getAttribute('rowaltcolor');
      const rowAltColor = (rowAltAttr === 'none' || rowAltAttr === '') ? '' : (rowAltAttr || '#FEF0CC');

      const colgroup = cols.some(c => c.width)
        ? `<colgroup>${cols.map(c => `<col${c.width ? ` style="width:${c.width}"` : ''}>`).join('')}</colgroup>`
        : '';

      const rowHeight = this.getAttribute('rowheight') || '4px';
      const TH = 'font-size:10px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#5A6B5E;padding:8px 10px;border-bottom:1px solid #E5DDC8;background:#F4EED9';
      const TD = `padding:${rowHeight} 10px;vertical-align:middle;border-bottom:1px solid #EEE6CF;font-size:11px`;

      const headers = cols.map(c => {
        const align = c.align || 'left';
        return `<th style="${TH};text-align:${align}">${escapeHtml(c.label || '')}</th>`;
      }).join('');

      const body = rows.map((row, i) => {
        const bgColor = row._bg || (rowAltColor && i % 2 === 1 ? rowAltColor : '');
        const trBg = bgColor ? ` style="background:${bgColor}"` : '';
        const tds = cols.map(c => {
          const align = c.align ? `;text-align:${c.align}` : '';
          const mono = c.mono ? ";font-family:Arial,'DejaVu Sans',Helvetica,sans-serif" : '';
          return `<td style="${TD}${align}${mono}">${escapeHtml(this._cellText(row[c.key]))}</td>`;
        }).join('');
        return `<tr${trBg}>${tds}</tr>`;
      }).join('');

      const html = `<!doctype html>
  <html lang="pt-BR"><head>
  <meta charset="UTF-8">
  <title>${escapeHtml(filename)}</title>
  <style>
    @page { margin: 14mm; size: A4; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Poppins', 'DejaVu Sans', Arial, sans-serif; margin: 0; color: #2A2A2A; }
    h1 { font-size: 14px; color: ${color}; margin: 0 0 10px; letter-spacing: .04em; }
    table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    tr { page-break-inside: avoid; }
  </style>
  </head><body>
  <h1>${escapeHtml(heading)}</h1>
  <table>
    ${colgroup}
    <thead><tr>${headers}</tr></thead>
    <tbody>${body}</tbody>
  </table>
  <script>
    window.addEventListener('load', function () { setTimeout(function () { window.focus(); window.print(); }, 150); });
  </` + `script>
  </body></html>`;

      const w = window.open('', '_blank');
      if (!w) { alert('Permita pop-ups para exportar PDF.'); return; }
      w.document.open();
      w.document.write(html);
      w.document.close();
    }

    _renderFooter({ isPaginated, isCsv, isPdf, currentPage, totalPages, totalRows, pageStart, pageRowCount, color, softBorder }) {
      const exportsHtml = (isCsv || isPdf) ? this._renderExportButtons(isCsv, isPdf, color) : '';

      let infoHtml = '';
      if (isPaginated) {
        const from = totalRows === 0 ? 0 : pageStart + 1;
        const to = pageStart + pageRowCount;
        infoHtml = `<span>${from}–${to} de ${totalRows}</span>`;
      } else if (totalRows > 0) {
        infoHtml = `<span>${totalRows} linha${totalRows === 1 ? '' : 's'}</span>`;
      }

      let pagerHtml = '';
      if (isPaginated) {
        const isFirst = currentPage === 0;
        const isLast = currentPage >= totalPages - 1;
        const btn = (label, action, disabled) => `
          <button type="button" data-page-action="${action}" ${disabled ? 'disabled' : ''} style="height:auto !important;min-height:0 !important;
            font-size:11px;
            font-weight:700;
            padding:5px 10px;
            height:auto;
            min-width:32px;
            border:1px solid #D6CDA4;
            background:${disabled ? '#F4EED9' : '#FDFAF1'};
            color:${disabled ? '#B5AB85' : color};
            border-radius:4px;
            cursor:${disabled ? 'default' : 'pointer'};
            font-family:inherit;
          ">${label}</button>
        `;
        pagerHtml = `
          <div style="display:flex;align-items:center;gap:6px">
            ${btn('&laquo;', 'first', isFirst)}
            ${btn('&lsaquo;', 'prev', isFirst)}
            <span style="padding:0 8px;font-weight:700;color:${color}">
              Pagina ${currentPage + 1} de ${totalPages}
            </span>
            ${btn('&rsaquo;', 'next', isLast)}
            ${btn('&raquo;', 'last', isLast)}
          </div>
        `;
      }

      return `
        <div style="
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          margin-top:14px;
          padding-top:12px;
          border-top:1px solid ${softBorder};
          font-size:11px;
          color:#5A6B5E;
        ">
          <div style="display:flex;align-items:center;gap:8px">
            ${exportsHtml}
            ${infoHtml}
          </div>
          ${pagerHtml}
        </div>
      `;
    }

    _wireFooter(totalPages) {
      this.querySelectorAll('[data-page-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (btn.disabled) return;
          const action = btn.getAttribute('data-page-action');
          if (action === 'first') this._page = 0;
          else if (action === 'prev') this._page = Math.max(0, this._page - 1);
          else if (action === 'next') this._page = Math.min(totalPages - 1, this._page + 1);
          else if (action === 'last') this._page = totalPages - 1;
          this.render();
        });
      });
    }

    // Monta o <tr> de uma linha (pai ou filho). No pai com filhos, injeta o
    // chevron na 1ª célula; nos filhos, indenta a 1ª célula.
    _rowTrHtml(row, ctx, opts) {
      const { columns, onRender, TD_BASE, MONO, color } = ctx;
      const isChild = !!opts.isChild;
      const tds = columns.map((col, ci) => {
        const value = row[col.key];
        let html = onRender(value, col, row, opts.globalIdx);
        if (ci === 0) {
          let icon = '';
          if (opts.hasChildren) {
            // Triângulo ▶ (SVG — evita o glifo virar emoji) que gira 90° (▼) ao abrir.
            // Na linha recém-clicada nasce no ângulo ANTERIOR e anima pós-render (_animateChevron).
            const toDeg = opts.expanded ? 90 : 0;
            const justToggled = row.__i === this._lastToggled;
            const fromDeg = justToggled ? (90 - toDeg) : toDeg;
            // !important no espaçamento/tamanho: o CSS global do Apriso zera margin/padding de <span>.
            icon = `<span data-role="chev" data-to="${toDeg}" aria-hidden="true" style="display:inline-flex !important;flex-shrink:0;align-items:center;justify-content:center;width:12px !important;height:12px !important;margin:0 7px 0 0 !important;padding:0 !important;color:${color};transition:transform .15s ease;transform:rotate(${fromDeg}deg)">` +
              `<svg width="9" height="9" viewBox="0 0 10 10" style="display:block"><path d="M2 1 L8.5 5 L2 9 Z" fill="currentColor"/></svg></span>`;
          } else if (isChild) {
            // Marcador ↳ (SVG, dourado) nas linhas-filhas — no lugar do recuo vazio.
            icon = `<span aria-hidden="true" style="display:inline-flex !important;flex-shrink:0;align-items:center;justify-content:center;width:12px !important;height:12px !important;margin:0 7px 0 10px !important;padding:0 !important;color:#9A7520">` +
              `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M2.5 1.5 V7.5 H10"/><path d="M7.5 5 L10 7.5 L7.5 10"/></svg></span>`;
          }
          if (icon) {
            // Ícone FIXO na borda esquerda da célula; o texto ocupa o resto e segue o
            // alinhamento da coluna (antes o ícone era inline e "andava" com o texto
            // em colunas centralizadas/à direita).
            const ell = col.width ? 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;' : '';
            html = `<span style="display:flex !important;align-items:center;min-width:0">${icon}` +
              `<span style="flex:1 1 auto;min-width:0;${ell}">${html}</span></span>`;
          }
        }
        const align = col.align ? `;text-align:${col.align}` : '';
        const overflow = col.width ? ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap' : '';
        const style = TD_BASE + align + (col.mono ? MONO : '') + overflow + (col.cellStyle ? ';' + col.cellStyle : '');
        return `<td style="${style}">${html}</td>`;
      }).join('');

      const bgColor = isChild ? (opts.childBg || '') : (opts.altBg || '');
      const trBg = bgColor ? `;background:${bgColor}` : '';
      const clickable = isChild
        ? !!opts.childClickable
        : (opts.hasChildren || ctx.hasClick || ctx.hasDblClick);
      const trCursor = clickable ? 'cursor:pointer' : '';
      const hoverIn = `this.style.background='${opts.hoverBg || '#ECE3C2'}'`;
      const hoverOut = `this.style.background=this.dataset.bg||''`;
      const idAttrs = isChild
        ? `data-child="1" data-parent="${opts.parentI}" data-cidx="${opts.childIdx}"`
        : `data-row="${opts.globalIdx}" data-hi="${row.__i}"`;
      // Anel de alerta (pulse): posiciona a linha e marca p/ animar pós-render.
      const animAttrs = opts.anim ? ` data-anim="1" data-anim-color="${opts.animColor || '#8C1A1A'}"` : '';
      const animPos = opts.anim ? ';position:relative' : '';
      return `<tr style="${trCursor}${trBg}${animPos}" ${idAttrs}${animAttrs} data-bg="${bgColor}" onmouseover="${hoverIn}" onmouseout="${hoverOut}">${tds}</tr>`;
    }

    // Mistura duas cores hex (#rgb/#rrggbb) — t=0 retorna a, t=1 retorna b.
    // Retorna '' se alguma nao for hex (ex.: var(), rgb()), para o chamador usar fallback.
    _mixHex(a, b, t) {
      const parse = (h) => {
        const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h || '').trim());
        if (!m) return null;
        const s = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1];
        return [0, 2, 4].map(k => parseInt(s.substr(k, 2), 16));
      };
      const pa = parse(a), pb = parse(b);
      if (!pa || !pb) return '';
      return '#' + pa.map((v, k) => Math.round(v + (pb[k] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
    }

    _toggleExpand(hi) {
      if (!this._expanded) this._expanded = new Set();
      if (this._expanded.has(hi)) this._expanded.delete(hi); else this._expanded.add(hi);
      this._lastToggled = hi;   // o chevron dessa linha anima do ângulo anterior p/ o novo
      this.render();
      this._lastToggled = null;
      this._animateChevron();
    }

    // Após o render, gira o chevron da linha recém-clicada até o ângulo final (data-to).
    _animateChevron() {
      const chevs = this.querySelectorAll('[data-role="chev"]');
      if (!chevs.length) return;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        chevs.forEach(el => { el.style.transform = `rotate(${el.getAttribute('data-to')}deg)`; });
      }));
    }

    _wireRowEvents(sortedRows, pageStart, hasClick, hasDblClick, onClickAttr, onDblClickAttr) {
      const onClick = hasClick ? new Function('row', 'rowIndex', 'event', onClickAttr) : null;
      const onDblClick = hasDblClick ? new Function('row', 'rowIndex', 'event', onDblClickAttr) : null;
      const self = this;

      // Linhas-pai (data-row): pai com filhos expande/recolhe; senão, dispara o clique.
      this.querySelectorAll('tbody tr[data-row]').forEach(tr => {
        const globalIdx = parseInt(tr.dataset.row, 10);
        const hi = parseInt(tr.dataset.hi, 10);
        const row = sortedRows[globalIdx];
        const hasCh = row && Array.isArray(row.children) && row.children.length > 0;
        let clickTimer = null;

        tr.addEventListener('click', e => {
          if (hasCh) { self._toggleExpand(hi); return; }   // pai com filhos: só expande
          if (!onClick) return;
          if (!hasDblClick) { onClick(row, globalIdx, e); return; }
          if (clickTimer) clearTimeout(clickTimer);
          clickTimer = setTimeout(() => { clickTimer = null; onClick(row, globalIdx, e); }, 250);
        });

        if (onDblClick && !hasCh) {
          tr.addEventListener('dblclick', e => {
            if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
            onDblClick(row, globalIdx, e);
          });
        }
      });

      // Linhas-filhas (data-child): se houver onclick, dispara com a linha filha
      // (rowIndex = -1 para sinalizar que é um filho).
      if (onClick) {
        this.querySelectorAll('tbody tr[data-child]').forEach(tr => {
          const parentHi = parseInt(tr.dataset.parent, 10);
          const cidx = parseInt(tr.dataset.cidx, 10);
          tr.addEventListener('click', e => {
            const parent = sortedRows.find(r => r && r.__i === parentHi);
            const ch = (parent && parent.children) ? parent.children[cidx] : null;
            if (ch) onClick(ch, -1, e);
          });
        });
      }
    }

    // ------------------------------------------------------------
    // Ordenacao
    // ------------------------------------------------------------

    _applySort(rows) {
      if (!this._sort.key || !this._sort.dir) return rows;
      const key = this._sort.key;
      const sign = this._sort.dir === 'asc' ? 1 : -1;
      const parseNum = (v) => {
        if (v == null || v === '') return null;
        const direct = Number(v);
        if (!isNaN(direct)) return direct;
        const ptBr = String(v).replace(/\./g, '').replace(',', '.');
        const n = Number(ptBr);
        return isNaN(n) ? null : n;
      };
      return [...rows].sort((a, b) => {
        const av = a[key];
        const bv = b[key];
        const aEmpty = av == null || av === '';
        const bEmpty = bv == null || bv === '';
        if (aEmpty && bEmpty) return 0;
        if (aEmpty) return 1;
        if (bEmpty) return -1;
        const an = parseNum(av);
        const bn = parseNum(bv);
        if (an != null && bn != null) return (an - bn) * sign;
        return String(av).localeCompare(String(bv), 'pt-BR', { numeric: true }) * sign;
      });
    }

    _sortIconHtml(dir, color) {
      const muted = '#B5AB85';
      const upColor = dir === 'asc' ? color : muted;
      const downColor = dir === 'desc' ? color : muted;
      return `<svg width="8" height="11" viewBox="0 0 8 11" style="display:block;flex-shrink:0">
        <polyline points="1.5,3.5 4,1 6.5,3.5" fill="none" stroke="${upColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="1.5,7.5 4,10 6.5,7.5" fill="none" stroke="${downColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }

    _wireSortHeaders() {
      this.querySelectorAll('[data-sort-key]').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const key = el.getAttribute('data-sort-key');
          if (this._sort.key !== key) this._sort = { key, dir: 'asc' };
          else if (this._sort.dir === 'asc') this._sort = { key, dir: 'desc' };
          else this._sort = { key: null, dir: null };
          this._page = 0;
          this.render();
        });
      });
    }

    // ------------------------------------------------------------
    // Filtros por coluna
    // ------------------------------------------------------------

    // A linha passa se o termo bater com o valor PURO (ex.: "NEW") OU com o texto
    // EXIBIDO pelo onrender (ex.: "NOVO"), sem HTML.
    _applyFilters(rows, columns, onRender) {
      const colFilters = Object.entries(this._filters).filter(([, v]) => v && v.trim());
      const globalSearch = (this._globalFilter || '').toLowerCase().trim();
      if (colFilters.length === 0 && !globalSearch) return rows;

      const colByKey = {};
      columns.forEach(c => { colByKey[c.key] = c; });
      const matches = (row, key, search) => {
        const cell = row[key];
        if (String(cell == null ? '' : cell).toLowerCase().includes(search)) return true;
        const col = colByKey[key];
        return !!col && this._displayText(row, col, onRender).includes(search);
      };

      return rows.filter(row => {
        for (const [key, val] of colFilters) {
          if (!matches(row, key, val.toLowerCase().trim())) return false;
        }
        if (globalSearch) {
          const ok = columns.some(col => col.filterable !== false && matches(row, col.key, globalSearch));
          if (!ok) return false;
        }
        return true;
      });
    }

    // Texto exibido da célula (onrender -> sem HTML -> minúsculo), em cache.
    // Calculado só quando o filtro precisa (sob demanda, por célula) e reaproveitado
    // nas próximas teclas/renders. Indexado pela posição original da linha (row.__i),
    // pois as linhas são recriadas a cada render (JSON.parse do atributo "rows").
    // Descartado em attributeChangedCallback quando mudam rows / columns / onrender.
    _displayText(row, col, onRender) {
      if (!this._dispCache) this._dispCache = [];
      const i = row.__i;
      let entry = this._dispCache[i];
      if (!entry) entry = this._dispCache[i] = Object.create(null);
      if (!(col.key in entry)) {
        let out;
        try { out = onRender(row[col.key], col, row, i); }
        catch (e) { out = row[col.key]; }
        entry[col.key] = this._cellText(out).toLowerCase();
      }
      return entry[col.key];
    }

    _renderGlobalFilter() {
      const value = this._globalFilter || '';
      const escVal = String(value).replace(/"/g, '&quot;');
      return `
        <div style="position:relative;display:flex;align-items:center">
          <span style="position:absolute;left:9px;top:50%;transform:translateY(-50%);color:#8A9E8E;display:flex;line-height:0;pointer-events:none">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </span>
          <input data-global-filter type="text" value="${escVal}" placeholder="Filtrar todas as colunas..." style="
            font-size:11px;
            padding:6px 10px 6px 30px;
            border:1px solid #E5DDC8;
            border-radius:6px;
            background:#FDFAF1;
            font-family:inherit;
            color:#103E20;
            outline:none;
            min-width:240px;
            box-sizing:border-box;
          ">
        </div>
      `;
    }

    _wireGlobalFilter() {
      const input = this.querySelector('[data-global-filter]');
      if (!input) return;
      input.addEventListener('input', () => {
        this._globalFilter = input.value;
        this._page = 0;
        this.render();
        const after = this.querySelector('[data-global-filter]');
        if (after) {
          after.focus();
          const len = after.value.length;
          try { after.setSelectionRange(len, len); } catch (_) { /* ignore */ }
        }
      });
    }

    _filterIconHtml(key, isActive, color) {
      const c = isActive ? color : '#8A9E8E';
      return `<button data-filter-icon="${key}" type="button" title="Filtrar" style="height:auto !important;min-height:0 !important;
        background:transparent;
        border:none;
        cursor:pointer;
        padding:1px 2px;
        height:auto;
        color:${c};
        display:inline-flex;
        align-items:center;
        line-height:0;
        border-radius:3px;
      "><svg width="11" height="11" viewBox="0 0 24 24" fill="${isActive ? c : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button>`;
    }

    _renderFilterPopup() {
      const key = this._openFilter;
      const value = this._filters[key] || '';
      const escVal = String(value).replace(/"/g, '&quot;');
      return `<div data-filter-popup style="
        position:absolute;
        z-index:1000;
        background:#FDFAF1;
        border:1px solid #E5DDC8;
        border-radius:6px;
        box-shadow:0 6px 20px rgba(0,0,0,0.14);
        padding:8px;
        display:flex;
        gap:6px;
        align-items:center;
        min-width:220px;
      ">
        <input data-filter-input type="text" value="${escVal}" placeholder="Filtrar..." style="
          flex:1;
          box-sizing:border-box;
          font-size:11px;
          padding:5px 8px;
          border:1px solid #E5DDC8;
          border-radius:4px;
          background:#fff;
          font-family:inherit;
          color:#103E20;
          outline:none;
        ">
        <button data-filter-clear type="button" style="height:auto !important;min-height:0 !important;
          font-size:10px;
          font-weight:700;
          padding:5px 8px;
          height:auto;
          border:1px solid #D6CDA4;
          background:#FDFAF1;
          color:#5A6B5E;
          border-radius:4px;
          cursor:pointer;
          font-family:inherit;
        ">Limpar</button>
      </div>`;
    }

    _wireFilterIcons() {
      this.querySelectorAll('[data-filter-icon]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const key = btn.getAttribute('data-filter-icon');
          if (this._openFilter === key) {
            this._openFilter = null;
            this._removeFilterDocClick();
          } else {
            this._openFilter = key;
            this._addFilterDocClick();
          }
          this.render();
        });
      });
    }

    _wireFilterPopup() {
      const wrapper = this.querySelector(':scope > div');
      const icon = this.querySelector(`[data-filter-icon="${this._openFilter}"]`);
      const popup = this.querySelector('[data-filter-popup]');
      if (wrapper && icon && popup) {
        const wRect = wrapper.getBoundingClientRect();
        const iRect = icon.getBoundingClientRect();
        const left = iRect.left - wRect.left;
        const top = iRect.bottom - wRect.top + 4;
        popup.style.left = Math.max(8, left) + 'px';
        popup.style.top = top + 'px';
      }

      const input = this.querySelector('[data-filter-input]');
      if (input) {
        input.addEventListener('click', e => e.stopPropagation());
        input.addEventListener('input', () => {
          this._filters[this._openFilter] = input.value;
          this._page = 0;
          this.render();
          const after = this.querySelector('[data-filter-input]');
          if (after) {
            after.focus();
            const len = after.value.length;
            try { after.setSelectionRange(len, len); } catch (_) { /* ignore */ }
          }
        });
        setTimeout(() => input.focus(), 0);
      }

      const clearBtn = this.querySelector('[data-filter-clear]');
      if (clearBtn) {
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          delete this._filters[this._openFilter];
          this._openFilter = null;
          this._page = 0;
          this._removeFilterDocClick();
          this.render();
        });
      }
    }

    _addFilterDocClick() {
      if (this._filterDocHandler) return;
      this._filterDocHandler = (e) => {
        // Fecha quando o click for fora do popup. O proprio icone tem
        // stopPropagation no handler de toggle, entao nao chega aqui.
        const popup = this.querySelector('[data-filter-popup]');
        if (popup && popup.contains(e.target)) return;
        this._openFilter = null;
        this._removeFilterDocClick();
        this.render();
      };
      setTimeout(() => document.addEventListener('click', this._filterDocHandler), 0);
    }

    _removeFilterDocClick() {
      if (this._filterDocHandler) {
        document.removeEventListener('click', this._filterDocHandler);
        this._filterDocHandler = null;
      }
    }

    // ------------------------------------------------------------
    // Filtro avancado
    // ------------------------------------------------------------

    get onAdvancedFilterClick() { return this._advFns.onAdvancedFilterClick || null; }
    set onAdvancedFilterClick(fn) { this._advFns.onAdvancedFilterClick = typeof fn === 'function' ? fn : null; }
    get onAdvancedFilterClear() { return this._advFns.onAdvancedFilterClear || null; }
    set onAdvancedFilterClear(fn) { this._advFns.onAdvancedFilterClear = typeof fn === 'function' ? fn : null; }

    // So faz o parse quando o atributo muda (o render roda a cada filtro/pagina).
    _advancedFilterDefs() {
      const raw = this.getAttribute('advancedfilterdata') || '[]';
      if (raw === this._advRaw) return this._advDefs;
      let data = [];
      try { data = JSON.parse(raw); }
      catch (e) { console.error('[granado-table] advancedfilterdata nao e um JSON valido:', e); }
      this._advRaw = raw;
      this._advDefs = (Array.isArray(data) ? data : []).filter(f => f && f.filterName).map(f => {
        const rawType = String(f.filterType || '').toLowerCase();
        const preset = f.filterDefaultDropdownValues;
        return {
          name: String(f.filterName),
          key: f.filterKey == null ? '' : String(f.filterKey),
          type: ['text', 'dropdown', 'number', 'date'].includes(rawType) ? rawType : 'text',
          options: Array.isArray(preset) ? preset.map(String) : [],
        };
      });
      return this._advDefs;
    }

    _advancedDetail() {
      const filters = this._advancedFilterDefs().map(d => ({
        filterKey: d.key,
        filterName: d.name,
        filterType: d.type,
        filterValue: String(this._advValues[d.name] || '').trim(),
      }));
      return { filters };
    }

    _fireAdvanced(evName, cbName, ev) {
      const detail = this._advancedDetail();
      this.dispatchEvent(new CustomEvent(evName, { bubbles: true, composed: true, detail }));
      const fn = this._advFns[cbName];
      if (fn) fn.call(this, detail, ev);
      const h = this.getAttribute(cbName.toLowerCase());
      if (h) new Function('event', 'detail', h).call(this, ev, detail);
    }

    _escAttr(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    _renderAdvancedButton(color) {
      const active = this._advApplied;
      return `<button data-adv-open type="button" title="Filtro avançado" aria-label="Filtro avançado" aria-expanded="${this._advOpen}" style="width:34px !important;height:34px !important;min-height:0 !important;
        display:inline-flex;
        flex-shrink:0;
        align-items:center;
        justify-content:center;
        padding:0;
        border:1px solid ${active ? color : '#E5DDC8'};
        background:${active ? color : '#FDFAF1'};
        color:${active ? '#fff' : color};
        border-radius:8px;
        cursor:pointer;
      "><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg></button>`;
    }

    // O painel fica no <body>: o render() refaz o innerHTML da tabela (ao ordenar,
    // paginar ou receber rows novas), o que apagaria os valores e cortaria a animacao,
    // e os cards do Apriso cortam o que fica dentro deles.
    _syncAdvancedSheet(enabled, color, softBorder) {
      if (!enabled) { this._destroyAdvancedSheet(); return; }
      if (!this.isConnected) return;   // render antes de entrar no DOM nao cria o painel

      const openBtn = this.querySelector('[data-adv-open]');
      if (openBtn) openBtn.addEventListener('click', () => this._setAdvancedOpen(true));

      if (!this._advSheet) this._createAdvancedSheet();
      const defs = this._advancedFilterDefs();
      const key = JSON.stringify([defs, color, softBorder]);
      if (key === this._advSheetKey) return;
      this._advSheetKey = key;
      this._advSheet.style.borderColor = softBorder;
      this._advSheet.innerHTML = this._advancedSheetHtml(defs, color, softBorder);
      this._advSheet.querySelectorAll('[data-adv-field]').forEach(el => {
        const name = el.getAttribute('data-adv-field');
        el.value = this._advValues[name] || '';
        this._advValues[name] = el.value;   // opcao que saiu do dropdown volta para vazio
      });
    }

    _createAdvancedSheet() {
      const backdrop = document.createElement('div');
      backdrop.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(15,51,25,.5);z-index:100000';
      backdrop.addEventListener('click', () => this._setAdvancedOpen(false));

      const sheet = document.createElement('div');
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-modal', 'true');
      sheet.setAttribute('aria-label', 'Filtros');
      sheet.style.cssText = `position:fixed;left:0;right:0;bottom:0;margin:0 auto;z-index:100001;
        max-width:640px;max-height:85vh;overflow-y:auto;box-sizing:border-box;
        background:#FDFAF1;border:1px solid #E5DDC8;border-bottom:none;border-radius:16px 16px 0 0;
        box-shadow:0 -10px 34px rgba(15,51,25,.28);font-family:'Poppins','DejaVu Sans',Arial,sans-serif;
        transform:translateY(100%);visibility:hidden;transition:transform .22s ease,visibility .22s`;

      const onField = (e) => {
        const name = e.target.getAttribute('data-adv-field');
        if (name != null) this._advValues[name] = e.target.value;
      };
      sheet.addEventListener('input', onField);
      sheet.addEventListener('change', onField);
      sheet.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-adv-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-adv-action');
        if (action === 'close') { this._setAdvancedOpen(false); return; }
        if (action === 'apply') {
          this._advApplied = this._advancedDetail().filters.some(f => f.filterValue);
          this._setAdvancedOpen(false);
          this.render();
          this._fireAdvanced('advanced-filter-click', 'onAdvancedFilterClick', e);
          return;
        }
        this._advValues = {};
        this._advApplied = false;
        sheet.querySelectorAll('[data-adv-field]').forEach(el => { el.value = ''; });
        this._setAdvancedOpen(false);
        this.render();
        this._fireAdvanced('advanced-filter-clear', 'onAdvancedFilterClear', e);
      });

      document.body.appendChild(backdrop);
      document.body.appendChild(sheet);
      this._advBackdrop = backdrop;
      this._advSheet = sheet;
    }

    _advancedSheetHtml(defs, color, softBorder) {
      const POPPINS = "'Poppins','DejaVu Sans',Arial,sans-serif";
      const fieldStyle = (font) => `display:block;width:100%;box-sizing:border-box;margin:6px 0 0 !important;height:auto !important;min-height:0 !important;
        font-family:${font};font-size:13px;line-height:1.4;font-weight:400;letter-spacing:normal;text-transform:none;
        padding:8px 12px;border:1px solid ${softBorder};border-radius:6px;background:#fff;color:#103E20;outline:none`;
      const fields = defs.map(d => {
        const attr = `data-adv-field="${this._escAttr(d.name)}"`;
        let control;
        if (d.type === 'dropdown') {
          control = `<select ${attr} style="${fieldStyle(POPPINS)}"><option value="">Todos</option>${d.options.map(o => `<option value="${this._escAttr(o)}">${this._escAttr(o)}</option>`).join('')}</select>`;
        } else if (d.type === 'number') {
          control = `<input ${attr} type="number" step="any" style="${fieldStyle('Arial,Helvetica,sans-serif')}">`;
        } else if (d.type === 'date') {
          control = `<input ${attr} type="date" style="${fieldStyle('Arial,Helvetica,sans-serif')}">`;
        } else {
          control = `<input ${attr} type="text" placeholder="Filtrar..." style="${fieldStyle(POPPINS)}">`;
        }
        return `<label style="display:block;margin:0 !important;font-size:9px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;color:#5A6B5E">${this._escAttr(d.name)}${control}</label>`;
      }).join('');
      const btn = (action, label, style) => `<button data-adv-action="${action}" type="button" style="flex:1;height:auto !important;min-height:0 !important;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-family:${POPPINS};font-size:14px;line-height:1.4;font-weight:700;padding:11px;border-radius:8px;cursor:pointer;${style}">${label}</button>`;
      return `
        <div style="position:sticky;top:0;z-index:1;background:#FDFAF1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 10px">
          <div style="display:flex;align-items:center;gap:8px;font-size:15px;line-height:1.3;font-weight:700;color:#103E20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;flex-shrink:0"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>Filtros
          </div>
          <button data-adv-action="close" type="button" aria-label="Fechar" style="height:auto !important;min-height:0 !important;flex-shrink:0;background:transparent;border:1px solid ${softBorder};border-radius:6px;padding:5px 10px;cursor:pointer;font-size:13px;line-height:1;color:#5A6B5E">✕</button>
        </div>
        <div style="display:grid;gap:12px;padding:6px 18px 14px">
          ${fields}
        </div>
        <div style="position:sticky;bottom:0;z-index:1;background:#FDFAF1;padding:12px 18px 18px;border-top:1px solid ${softBorder}">
          <div style="display:flex;gap:8px">
            ${btn('clear', 'Limpar', `border:1px solid #D6CDA4;background:#FDFAF1;color:#5A6B5E`)}
            ${btn('apply', 'Filtrar', `border:1px solid ${color};background:${color};color:#fff`)}
          </div>
        </div>`;
    }

    _setAdvancedOpen(open) {
      if (!this._advSheet) return;
      this._advOpen = open;
      this._advSheet.style.transform = open ? 'translateY(0)' : 'translateY(100%)';
      this._advSheet.style.visibility = open ? 'visible' : 'hidden';
      this._advBackdrop.style.display = open ? 'block' : 'none';
      const openBtn = this.querySelector('[data-adv-open]');
      if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
      this._removeAdvancedKey();
      if (open) {
        this._advKeyHandler = (e) => { if (e.key === 'Escape') this._setAdvancedOpen(false); };
        document.addEventListener('keydown', this._advKeyHandler);
      }
    }

    _removeAdvancedKey() {
      if (this._advKeyHandler) {
        document.removeEventListener('keydown', this._advKeyHandler);
        this._advKeyHandler = null;
      }
    }

    _destroyAdvancedSheet() {
      this._removeAdvancedKey();
      if (this._advSheet) this._advSheet.remove();
      if (this._advBackdrop) this._advBackdrop.remove();
      this._advSheet = null;
      this._advBackdrop = null;
      this._advSheetKey = null;
      this._advOpen = false;
    }
  }

  customElements.define('granado-table', GranadoTable);

  window.GranadoTable = GranadoTable;
}
