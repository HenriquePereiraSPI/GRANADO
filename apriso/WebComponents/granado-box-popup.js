/* ============================================================
   <granado-box-popup>
   Popup (modal) de ESCOLHA — referência ao popup "Registro de
   Checklist · Escolha a Sala" da Pesagem. Mostra um grid de cards
   (ex.: salas); ao escolher um card que tenha "equipamentos",
   abre um dropdown para escolher um deles. No Confirmar devolve o
   card selecionado + o equipamento escolhido (se houver).

   ── Atributos / propriedades
     title        - título do popup
     subtitle     - subtítulo (linha abaixo do título)
     data         - array de itens (em JS use a propriedade .data).
                    Cada item (só "id" é usado como chave — todos os
                    demais campos são OPCIONAIS):
                      { id, icon, title, subtitle, status, metadata,
                        equipamentos: [ { id, descricao }, ... ] }
                        id           - identificador do card (obrigatório)
                        icon         - emoji/ícone exibido no topo do card
                        title        - título do card
                        subtitle     - subtítulo (texto auxiliar)
                        status       - texto do badge (canto do card)
                        statusColor  - cor do badge de status (texto + borda).
                                       Sem ele, usa o verde padrão. Aceita hex,
                                       rgb() ou var(--x).
                        metadata     - qualquer valor extra (volta no confirm)
                        disabled     - (bool, default false) card já vem
                                       DESABILITADO, sem permitir seleção.
                        selected     - (bool, default false) card já vem
                                       SELECIONADO. Se mais de um item tiver
                                       selected:true, vale só o 1º (itens
                                       disabled são ignorados na pré-seleção).
                        equipamentos - equipamentos ligados ao card. Se houver,
                                       aparece um dropdown listando SÓ eles
                                       (o próprio card não entra na lista).
                                       Cada equipamento: { id, descricao }
                    ── OU a árvore da API GRD_API_GetOrganizationalTree (resposta.Tree):
                      [ { id, label, icon, dot, data, children: [ ...workcenters ] } ]
                    Detectado automaticamente (nós com "children" / data.EquipmentTypeName).
                    Navegação em 2 níveis, com o mesmo funcionamento:
                      1) cards das PRODUCTION LINES (raízes) — clicar abre os workcenters;
                         linha SEM filhos não navega: é selecionada direto;
                      2) cards dos WORKCENTERS da linha — clicar seleciona; a própria
                         linha (‹ ícone + nome, no topo) é o botão de voltar;
                         os EQUIPAMENTOS (todos os filhos do workcenter) vão no dropdown.
                    Mapeamento do nó -> card: label = título; icon "linha"/"sala"/"balanca"
                    vira emoji (ou use um emoji direto); subtitle = nº de filhos (sem filhos = sem subtitle); status =
                    data.Status (STOPPED = "Parado"), cor = dot — só nos WORKCENTERS
                    (as Production Lines não exibem status). Campos do formato antigo
                    (title, subtitle, status, statusColor, disabled, selected) no nó têm
                    prioridade. selected:true num workcenter abre a linha dele já selecionado.
     confirm-text - texto do botão confirmar (default "Confirmar")
     equip-label  - rótulo do dropdown (default "Equipamentos")
     open         - "false" inicia oculto
     close-on-backdrop - "true" fecha ao clicar fora (default: NÃO fecha)
     onConfirm    - (opcional) string JS executada ao confirmar (event, detail)

   ── Eventos (CustomEvent, bubbles)
     "confirm" -> detail {
                    index, id, icon, title, subtitle, status, metadata,
                    equipamentos,     // array do item (ou undefined)
                    equipamento       // { id, descricao } escolhido no dropdown,
                                      //   ou null (card sem equipamentos)
                  }
              No modo árvore o detail é SÓ:
                  {
                    ProductionLine,   // linha escolhida
                    Workcenter,       // workcenter escolhido (= card), ou null (linha sem filhos)
                    Equipment         // equipamento do dropdown, ou null (WC sem equipamentos / linha sem filhos)
                  }
                cada um = { id, label, icon, data, metadata } — data = dados crus da API;
                metadata = o do nó no input, ou null se não veio.
   (Cancelar, o X e — se habilitado — o clique fora apenas fecham, sem evento.)

   ── API estática
     GranadoBoxPopup.show({ title, subtitle, data, confirmText,
                            equipLabel, closeOnBackdrop, onConfirm })

   ── Exemplo
   <script src="[AprisoScripts]/WebComponents/granado-box-popup.js"></script>
   <script>
     GranadoBoxPopup.show({
       title: '🧪 Registro de Checklist · Escolha a Sala',
       subtitle: '⚖️ Verificação Diária de Balança',
       data: [
         { id: 'A', icon: '🅰️', title: 'Sala A', subtitle: '4 balanças', status: 'Disponível',
           equipamentos: [ { id: 'BAL-01', descricao: 'Toledo 01' }, { id: 'BAL-02', descricao: 'Toledo 02' } ],
           metadata: { setor: 'MP' } },
         { id: 'C', icon: '🇨', title: 'Sala C', subtitle: '2 balanças', status: 'Disponível' }
       ],
       onConfirm: function (d) { console.log(d.id, d.equipamento); }
     });
   </script>
   ============================================================ */

/* __granado_guard__ */
if (!customElements.get('granado-box-popup')) {
  const OVERLAY_BG = 'rgba(15,51,25,.55)';
  const SURFACE = '#FDFAF1';
  const SURFACE2 = '#F4EED9';
  const BORDER = '#D6CDA4';
  const VERDE = '#1F7A3D';
  const VERDE_ESC = '#0F3319';
  const VERDE_DIM = '#E4F0E8';
  const OURO = '#9A7520';
  const TEXT = '#1A1A1A';
  const TEXT2 = '#555555';
  const TEXT3 = '#8A8575';
  const STATUS = { txt: '#1C7A38', bg: '#D2E8D7', bd: '#98C8A8' };
  const FONT = "'Poppins',sans-serif";
  const MONO = "'Arial',Helvetica,sans-serif";
  const SCROLL_THUMB = 'rgba(191,177,114,.55)';   // polegar do scroll (ouro discreto)
  // Modo árvore (GRD_API_GetOrganizationalTree): nomes de ícone do granado-tree -> emoji.
  const TREE_ICONS = { linha: '🏭', sala: '🏬', balanca: '⚖️' };
  const TREE_STATUS = { STOPPED: 'Parado', RUNNING: 'Em operação' };
  const STOPPED_COLOR = '#8C1A1A';

  class GranadoBoxPopup extends HTMLElement {
    static get observedAttributes() { return ['title', 'subtitle', 'data', 'confirm-text', 'equip-label', 'close-on-backdrop', 'mobile-breakpoint', 'open']; }

    // ------------------------------------------------------------
    // API estática
    // ------------------------------------------------------------
    static show(opts) {
      opts = opts || {};
      const el = document.createElement('granado-box-popup');
      if (opts.title != null) el.setAttribute('title', String(opts.title));
      if (opts.subtitle != null) el.setAttribute('subtitle', String(opts.subtitle));
      if (opts.confirmText != null) el.setAttribute('confirm-text', String(opts.confirmText));
      if (opts.equipLabel != null) el.setAttribute('equip-label', String(opts.equipLabel));
      if (opts.closeOnBackdrop != null) el.setAttribute('close-on-backdrop', opts.closeOnBackdrop ? 'true' : 'false');
      if (opts.onConfirm != null && typeof opts.onConfirm !== 'function') el.setAttribute('onConfirm', String(opts.onConfirm));
      el._autoRemove = true;
      if (typeof opts.onConfirm === 'function') el._onConfirmFn = opts.onConfirm;
      document.body.appendChild(el);
      if (opts.data != null) el.data = opts.data;   // mantém o array (metadata/equipamentos)
      el.open();
      return el;
    }

    // ------------------------------------------------------------
    // Ciclo de vida
    // ------------------------------------------------------------
    connectedCallback() {
      if (Object.prototype.hasOwnProperty.call(this, 'data')) { const v = this.data; delete this.data; this.data = v; }
      if (this.getAttribute('open') === 'false') this.style.display = 'none';
      this._setupMedia();
      this._render();
    }
    disconnectedCallback() { this._teardownMedia(); }
    attributeChangedCallback(name) {
      if (name === 'data') { this._dataArr = null; this._resetNav(); }
      if (name === 'open') this.style.display = (this.getAttribute('open') === 'false') ? 'none' : '';
      if (name === 'mobile-breakpoint' && this.isConnected) this._setupMedia();
      if (this.isConnected) this._render();
    }

    // ------------------------------------------------------------
    // Public JS API
    // ------------------------------------------------------------
    get data() {
      if (this._dataArr && Array.isArray(this._dataArr)) return this._dataArr;
      return this._parseArr(this.getAttribute('data'));
    }
    set data(v) {
      if (typeof v === 'string') { this.setAttribute('data', v); this._dataArr = null; }
      else { this._dataArr = Array.isArray(v) ? v : []; }
      this._resetNav();
      if (this.isConnected) this._render();
    }

    get closeOnBackdrop() { return this.getAttribute('close-on-backdrop') === 'true'; }
    set closeOnBackdrop(v) { this.setAttribute('close-on-backdrop', v ? 'true' : 'false'); }
    get onConfirm() { return this._onConfirmFn || null; }
    set onConfirm(fn) { this._onConfirmFn = (typeof fn === 'function') ? fn : null; }

    open() { this.removeAttribute('open'); this.style.display = ''; this._resetNav(); if (this.isConnected) this._render(); }
    close() { this.style.display = 'none'; if (this._autoRemove) this.remove(); }

    // ------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------
    _parseArr(s) { if (!s) return []; try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    _esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (ch) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }
    _has(v) { return v != null && String(v) !== ''; }
    _bool(v) { return v === true || String(v) === 'true'; }
    _equipsOf(item) {
      const e = (item && (item.equipamentos || item.equipments)) || [];
      return Array.isArray(e) ? e : [];
    }
    _equipDesc(e) { return (e && (e.descricao || e.desc || e['descrição'])) || (e && e.id) || ''; }

    // ── Modo árvore (GRD_API_GetOrganizationalTree) ──
    // _plIdx = linha de produção aberta (null = mostrando as linhas).
    _resetNav() { this._selIdx = null; this._plIdx = null; this._treeInit = false; }
    _isTree(items) {
      return items.some((n) => n && (Array.isArray(n.children) || (n.data && n.data.EquipmentTypeName)));
    }
    _kids(n) { return (n && Array.isArray(n.children)) ? n.children : []; }
    _nodeIcon(n) {
      if (!this._has(n.icon)) return '';
      return TREE_ICONS[String(n.icon).toLowerCase()] || n.icon;
    }
    // Nó da árvore -> item no formato de card. Campos do formato antigo no nó vencem.
    // semStatus: não gera o badge a partir de data.Status (nível das Production Lines);
    // um "status" informado explicitamente no nó continua valendo.
    _nodeCard(n, palavras, semStatus) {
      const kids = this._kids(n);
      const st = semStatus ? '' : String((n.data && n.data.Status) || '').toUpperCase();
      return {
        id: n.id,
        icon: this._nodeIcon(n),
        title: this._has(n.title) ? n.title : (this._has(n.label) ? n.label : n.id),
        subtitle: this._has(n.subtitle) ? n.subtitle : (kids.length ? kids.length + ' ' + (kids.length === 1 ? palavras[0] : palavras[1]) : ''),
        status: this._has(n.status) ? n.status : (st ? (TREE_STATUS[st] || st) : ''),
        statusColor: this._has(n.statusColor) ? n.statusColor : ((semStatus ? '' : n.dot) || (st === 'STOPPED' ? STOPPED_COLOR : '')),
        disabled: n.disabled,
        selected: n.selected,
        metadata: n.metadata,
        _node: n
      };
    }
    // Pré-seleção da árvore: abre a linha do 1º workcenter com selected:true
    // (ou a 1ª linha com selected:true). Roda uma vez por data/open.
    _treeDefaultPl(raw) {
      for (let i = 0; i < raw.length; i++) {
        if (this._kids(raw[i]).some((w) => w && this._bool(w.selected) && !this._bool(w.disabled))) return i;
      }
      for (let i = 0; i < raw.length; i++) {
        // Linha sem filhos não abre: fica no nível das linhas, já selecionada (ver _render).
        if (raw[i] && this._bool(raw[i].selected) && !this._bool(raw[i].disabled)) return this._kids(raw[i]).length ? i : null;
      }
      return null;
    }
    // O que está na tela agora: { tree, level: 'pl' | 'wc', pl, items } (items já no formato de card).
    _view() {
      const raw = this.data || [];
      if (!this._isTree(raw)) return { tree: false, items: raw };
      if (!this._treeInit) { this._treeInit = true; this._plIdx = this._treeDefaultPl(raw); }
      const pl = this._plIdx != null ? raw[this._plIdx] : null;
      if (!pl) {
        this._plIdx = null;
        const linhas = raw.map((n) => {
          const card = this._nodeCard(n || {}, ['workcenter', 'workcenters'], true);
          // Linha COM filhos navega; SEM filhos é selecionável direto.
          card._navega = this._kids(n).length > 0;
          if (card._navega) card.selected = false;
          return card;
        });
        return { tree: true, level: 'pl', items: linhas };
      }
      const items = this._kids(pl).map((n) => {
        const card = this._nodeCard(n || {}, ['equipamento', 'equipamentos']);
        // Equipamentos = todos os filhos do workcenter.
        card.equipamentos = this._kids(n).map((k) => ({ id: k.id, descricao: this._has(k.label) ? k.label : k.id, data: k.data, node: k }));
        return card;
      });
      return { tree: true, level: 'wc', pl, items };
    }

    // Layout responsivo: WEB = grid de cards · MOBILE = faixa de quadradinhos com scroll horizontal.
    _isMobile() {
      const bp = parseInt(this.getAttribute('mobile-breakpoint'), 10) || 768;
      try { return window.matchMedia('(max-width:' + bp + 'px)').matches; } catch (e) { return false; }
    }
    _setupMedia() {
      this._teardownMedia();
      const bp = parseInt(this.getAttribute('mobile-breakpoint'), 10) || 768;
      try {
        const mql = window.matchMedia('(max-width:' + bp + 'px)');
        const self = this;
        const handler = function () { if (self.isConnected) self._render(); };
        if (mql.addEventListener) mql.addEventListener('change', handler);
        else if (mql.addListener) mql.addListener(handler);
        this._mql = mql; this._mqlHandler = handler;
      } catch (e) {}
    }
    _teardownMedia() {
      if (this._mql && this._mqlHandler) {
        if (this._mql.removeEventListener) this._mql.removeEventListener('change', this._mqlHandler);
        else if (this._mql.removeListener) this._mql.removeListener(this._mqlHandler);
      }
      this._mql = null; this._mqlHandler = null;
    }

    _render() {
      const title = this.getAttribute('title') || '';
      const subtitle = this.getAttribute('subtitle') || '';
      const confirmText = this.getAttribute('confirm-text') || 'Confirmar';
      const equipLabel = this.getAttribute('equip-label') || 'Equipamentos';
      const view = this._view();
      this._curView = view;
      const items = view.items || [];
      const mobile = this._isMobile();

      const cards = items.length
        ? items.map((it, i) => this._card(it || {}, i, mobile)).join('')
        : `<div style="grid-column:1/-1;border:1px dashed ${BORDER};border-radius:10px;padding:24px 16px;text-align:center;color:${TEXT3};font:12px/1.5 ${FONT}">Nenhuma opção para exibir.</div>`;

      // Modo árvore: linha de navegação acima dos cards.
      let nav = '';
      if (view.tree) {
        const navLbl = `font:900 9px/1.4 ${FONT};letter-spacing:.1em;text-transform:uppercase;color:${TEXT3}`;
        if (view.level === 'pl') {
          nav = `<div style="${navLbl};margin-bottom:8px">Selecione a linha de produção</div>`;
        } else {
          const plCard = this._nodeCard(view.pl, ['', '']);
          // A própria linha de produção (ícone + nome) é o botão de voltar.
          nav =
            `<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap">` +
              `<button type="button" data-role="back" title="Voltar para as linhas de produção" aria-label="Voltar para as linhas de produção" style="display:inline-flex !important;align-items:center;gap:6px;font:800 13px/1.3 ${FONT} !important;letter-spacing:normal !important;box-sizing:border-box !important;height:auto !important;min-height:0 !important;padding:${mobile ? '8px 12px' : '5px 10px'} !important;border:1px solid ${BORDER};border-radius:6px;background:#fff;color:${VERDE_ESC};cursor:pointer">` +
                `<span style="font-size:15px;line-height:1;color:${OURO}">‹</span>` +
                (plCard.icon ? `<span style="font-size:16px;line-height:1">${this._esc(plCard.icon)}</span>` : '') +
                `<span>${this._esc(plCard.title)}</span>` +
              `</button>` +
              `<span style="${navLbl}">· Selecione o workcenter</span>` +
            `</div>`;
        }
      }

      // WEB: grid que quebra em linhas · MOBILE: faixa horizontal com scroll (quadradinhos pequenos).
      const gridStyle = mobile
        ? `display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:${SCROLL_THUMB} transparent`
        : `display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;max-height:46vh;overflow-y:auto;padding:2px 6px 2px 2px;scrollbar-width:thin;scrollbar-color:${SCROLL_THUMB} transparent`;

      const lbl = `font:900 9px/1.4 ${FONT};letter-spacing:.1em;text-transform:uppercase;color:${TEXT3};margin-bottom:5px;display:block`;
      const selStyle = `box-sizing:border-box;width:100%;font:${mobile ? '16px' : '12px'}/1.4 ${FONT};padding:${mobile ? '11px 12px' : '8px 10px'};border:1px solid ${BORDER};border-radius:6px;background:#fff;color:${TEXT}`;

      this.innerHTML =
        `<div data-role="overlay" style="position:fixed;inset:0;background:${OVERLAY_BG};z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:40px 12px;backdrop-filter:blur(3px);overflow-y:auto;box-sizing:border-box">` +
          `<div data-role="box" style="background:${SURFACE};border:1px solid ${BORDER};border-top:4px solid ${OURO};border-radius:12px;padding:22px 24px;max-width:720px;width:96%;box-shadow:0 18px 50px rgba(15,51,25,.30);box-sizing:border-box;font:14px/1.5 ${FONT};color:${TEXT};margin:auto">` +
            // Cabeçalho
            `<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px">` +
              `<div>` +
                (title ? `<div style="font-size:9px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;color:${OURO}">${this._esc(title)}</div>` : '') +
                (subtitle ? `<div style="font-family:${FONT};font-size:18px;font-weight:700;color:${VERDE_ESC};margin-top:2px">${this._esc(subtitle)}</div>` : '') +
              `</div>` +
              `<button type="button" data-role="x" title="Cancelar" style="height:auto !important;min-height:0 !important;background:none;border:1px solid ${BORDER};border-radius:6px;padding:5px 10px;cursor:pointer;font-size:13px;color:${TEXT2};line-height:1;flex-shrink:0">✕</button>` +
            `</div>` +
            // Cards — grid no web · faixa com scroll horizontal no mobile
            nav +
            `<div data-role="grid" style="${gridStyle}">${cards}</div>` +
            // Dropdown de equipamentos (aparece ao selecionar um card com equipamentos)
            `<div data-role="equip-wrap" style="display:none;margin-top:16px">` +
              `<label style="${lbl}">${this._esc(equipLabel)}</label>` +
              `<select data-role="equip" style="${selStyle}"></select>` +
            `</div>` +
            // Botões
            `<div style="display:flex;gap:10px;justify-content:flex-end;padding-top:14px;margin-top:16px;border-top:1px solid ${BORDER}">` +
              `<button type="button" data-role="cancel" style="font:600 13px/1.4 ${FONT} !important;letter-spacing:normal !important;box-sizing:border-box !important;height:auto !important;min-height:0 !important;padding:9px 18px !important;border:1px solid ${BORDER};border-radius:8px;background:transparent;color:${TEXT2};cursor:pointer">Cancelar</button>` +
              `<button type="button" data-role="confirm" disabled style="font:700 13px/1.4 ${FONT} !important;letter-spacing:normal !important;box-sizing:border-box !important;height:auto !important;min-height:0 !important;padding:9px 22px !important;border:1px solid ${VERDE};border-radius:8px;background:${VERDE};color:#fff;cursor:not-allowed;opacity:.5">${this._esc(confirmText)}</button>` +
            `</div>` +
          `</div>` +
        `</div>`;

      this._bind();
      // Seleção: se ainda não houve escolha, pré-seleciona o 1º item com
      // selected:true (ignorando os disabled). Caso já haja seleção, re-aplica.
      if (this._selIdx == null) {
        const def = this._defaultSelectedIdx(items);
        if (def != null) this._selectCard(def);
      } else if (items[this._selIdx]) {
        this._selectCard(this._selIdx);
      }
    }

    // 1º item com selected:true que NÃO esteja disabled (disabled impede seleção).
    _defaultSelectedIdx(items) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i] || {};
        if (this._bool(it.selected) && !this._bool(it.disabled)) return i;
      }
      return null;
    }

    _card(it, i, mobile) {
      // statusColor (opcional): troca a cor do badge (texto + borda, fundo transparente).
      const sc = this._has(it.statusColor) ? this._esc(it.statusColor) : null;
      const badgeStyle = sc
        ? `color:${sc};background:transparent;border:1px solid ${sc}`
        : `color:${STATUS.txt};background:${STATUS.bg};border:1px solid ${STATUS.bd}`;
      const t = this._has(it.title) ? it.title : it.id;
      // disabled: card esmaecido e sem interação (pointer-events:none impede o clique).
      const disabled = this._bool(it.disabled);
      const cardStyle = disabled
        ? `opacity:.45;filter:grayscale(.35);cursor:not-allowed;pointer-events:none`
        : `cursor:pointer`;

      if (mobile) {
        // Quadradinho pequeno — fica numa faixa com scroll horizontal.
        const icon = this._has(it.icon) ? `<div style="font-size:22px;line-height:1">${this._esc(it.icon)}</div>` : '';
        const title = `<div style="font:900 11px/1.15 ${FONT};color:${TEXT};margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${this._esc(t)}</div>`;
        const subtitle = this._has(it.subtitle) ? `<div style="font-family:${MONO};font-size:8px;color:${TEXT3};margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${this._esc(it.subtitle)}</div>` : '';
        const status = this._has(it.status) ? `<div style="margin-top:4px"><span style="display:inline-block;padding:1px 6px;border-radius:8px;font:800 8px/1.3 ${FONT};${badgeStyle}">${this._esc(it.status)}</span></div>` : '';
        return `<div data-role="box-card" data-idx="${i}"${disabled ? ' data-disabled="1" aria-disabled="true"' : ''} style="${cardStyle};flex:0 0 auto;width:88px;box-sizing:border-box;border:2px solid ${BORDER};border-radius:10px;padding:10px 6px;background:${SURFACE2};text-align:center;transition:all .18s">${icon}${title}${subtitle}${status}</div>`;
      }

      // ── WEB (grid) ──
      const icon = this._has(it.icon) ? `<div style="font-size:26px;margin-bottom:4px">${this._esc(it.icon)}</div>` : '';
      const title = `<div style="font-size:13px;font-weight:900;color:${TEXT};margin-bottom:2px">${this._esc(t)}</div>`;
      const subtitle = this._has(it.subtitle) ? `<div style="font-family:${MONO};font-size:10px;color:${TEXT3}">${this._esc(it.subtitle)}</div>` : '';
      const status = this._has(it.status)
        ? `<div style="margin-top:6px"><span style="display:inline-block;padding:2px 8px;border-radius:9px;font:800 9px/1.4 ${FONT};${badgeStyle}">${this._esc(it.status)}</span></div>`
        : '';
      return `<div data-role="box-card" data-idx="${i}"${disabled ? ' data-disabled="1" aria-disabled="true"' : ''} style="${cardStyle};border:2px solid ${BORDER};border-radius:10px;padding:14px 10px;background:${SURFACE2};text-align:center;transition:all .18s">${icon}${title}${subtitle}${status}</div>`;
    }

    _selectCard(idx) {
      const items = (this._curView && this._curView.items) || [];
      // Card desabilitado não pode ser selecionado.
      if (this._bool((items[idx] || {}).disabled)) return;
      this._selIdx = idx;
      // Realce dos cards
      this.querySelectorAll('[data-role="box-card"]').forEach((el) => {
        const on = parseInt(el.getAttribute('data-idx'), 10) === idx;
        el.style.border = on ? `2px solid ${VERDE}` : `2px solid ${BORDER}`;
        el.style.background = on ? VERDE_DIM : SURFACE2;
      });
      // Dropdown de equipamentos
      const item = items[idx] || {};
      const equips = this._equipsOf(item);
      const wrap = this.querySelector('[data-role="equip-wrap"]');
      const sel = this.querySelector('[data-role="equip"]');
      if (sel) {
        if (equips.length) {
          // Lista APENAS os equipamentos (o próprio item pai não entra no dropdown).
          sel.innerHTML = equips.map((e) => '<option value="' + this._esc(e.id) + '">' + this._esc(this._equipDesc(e)) + '</option>').join('');
          if (wrap) wrap.style.display = 'block';
        } else {
          sel.innerHTML = '';
          if (wrap) wrap.style.display = 'none';
        }
      }
      // Habilita Confirmar
      const btn = this.querySelector('[data-role="confirm"]');
      if (btn) { btn.disabled = false; btn.style.opacity = '1'; btn.style.cursor = 'pointer'; }
    }

    _bind() {
      const self = this;
      const overlay = this.querySelector('[data-role="overlay"]');
      const box = this.querySelector('[data-role="box"]');
      const x = this.querySelector('[data-role="x"]');
      const cancel = this.querySelector('[data-role="cancel"]');
      const confirm = this.querySelector('[data-role="confirm"]');

      if (x) x.addEventListener('click', function () { self.close(); });
      if (cancel) cancel.addEventListener('click', function () { self.close(); });
      if (overlay && box) overlay.addEventListener('mousedown', function (e) { if (e.target === overlay && self.closeOnBackdrop) self.close(); });

      this.querySelectorAll('[data-role="box-card"]').forEach(function (el) {
        el.addEventListener('click', function () { self._onCardClick(parseInt(el.getAttribute('data-idx'), 10) || 0); });
      });
      const back = this.querySelector('[data-role="back"]');
      if (back) back.addEventListener('click', function () { self._plIdx = null; self._selIdx = null; self._render(); });

      if (confirm) confirm.addEventListener('click', function (ev) { self._confirm(ev); });
    }

    // Árvore: linha com workcenters abre o subnível. Senão (inclusive linha sem filhos): seleciona o card.
    _onCardClick(idx) {
      const item = ((this._curView && this._curView.items) || [])[idx] || {};
      if (item._navega) {
        if (this._bool(item.disabled)) return;
        this._plIdx = idx;
        this._selIdx = null;
        this._render();
        return;
      }
      this._selectCard(idx);
    }

    _confirm(ev) {
      if (this._selIdx == null) return;
      const v = this._curView || {};
      const items = v.items || [];
      const item = items[this._selIdx] || {};
      const equips = this._equipsOf(item);

      // Card com equipamentos -> devolve o equipamento escolhido no dropdown.
      // Card sem equipamentos -> equipamento = null (confirma no próprio item).
      let equipamento = null;
      if (equips.length) {
        const sel = this.querySelector('[data-role="equip"]');
        const val = sel ? sel.value : '';
        for (let i = 0; i < equips.length; i++) { if (String(equips[i].id) === String(val)) { equipamento = equips[i]; break; } }
      }

      // Modo árvore: só os 3 níveis, cada um com as informações do próprio nó.
      if (v.tree) {
        // Linha sem filhos selecionada direto -> Workcenter e Equipment = null.
        const naLinha = v.level === 'pl';
        const treeDetail = {
          ProductionLine: this._nodeInfo(naLinha ? item._node : v.pl),
          Workcenter: naLinha ? null : this._nodeInfo(item._node),
          Equipment: equipamento ? this._nodeInfo(equipamento.node) : null
        };
        this._emitConfirm(treeDetail, ev);
        return;
      }

      const detail = {
        index: this._selIdx,
        id: item.id,
        icon: item.icon,
        title: item.title,
        subtitle: item.subtitle,
        status: item.status,
        metadata: item.metadata,
        equipamentos: item.equipamentos,
        equipamento: equipamento
      };
      this._emitConfirm(detail, ev);
    }

    // Nó da árvore -> objeto do confirm. metadata só se veio no input (senão null).
    _nodeInfo(n) {
      if (!n) return null;
      return {
        id: n.id,
        label: n.label !== undefined ? n.label : null,
        icon: n.icon !== undefined ? n.icon : null,
        data: n.data !== undefined ? n.data : null,
        metadata: n.metadata !== undefined ? n.metadata : null
      };
    }

    _emitConfirm(detail, ev) {
      this.dispatchEvent(new CustomEvent('confirm', { bubbles: true, composed: true, detail: detail }));
      if (typeof this._onConfirmFn === 'function') this._onConfirmFn(detail, ev);
      const h = this.getAttribute('onconfirm');
      if (h) new Function('event', 'detail', h).call(this, ev, detail);
      this.close();
    }
  }

  customElements.define('granado-box-popup', GranadoBoxPopup);
  window.GranadoBoxPopup = GranadoBoxPopup;
}
