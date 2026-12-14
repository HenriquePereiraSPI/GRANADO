import { useState } from 'react';
import { GAIOLAS, LOCALIZACOES } from '../data/fab-consulta-gaiolas.js';
import { AcoesLinha, Campo, ExcluirPopup, normalizar, Paginacao, usePaginacao } from './CadastroComum.jsx';

/**
 * Tela: Fabricacao > Consulta de Gaiolas
 * --------------------------------------
 * Filtros (Gaiola, Ordem, Localizacao) + tabela com acao de excluir.
 * Mock: ainda nao ha API; veja src/data/fab-consulta-gaiolas.js.
 */

const FILTROS_VAZIOS = { gaiola: '', ordem: '', localizacao: '' };

export default function FabConsultaGaiolasScreen() {
  const [gaiolas, setGaiolas] = useState(GAIOLAS);
  // `rascunho` = o que esta nos campos; `filtros` = o que foi aplicado no "Filtrar" (ou Enter).
  const [rascunho, setRascunho] = useState(FILTROS_VAZIOS);
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [excluindo, setExcluindo] = useState(null);

  const setCampo = (campo) => (e) => setRascunho((f) => ({ ...f, [campo]: e.target.value }));
  const filtrar = (e) => { e.preventDefault(); setFiltros(rascunho); };
  const limpar = () => { setRascunho(FILTROS_VAZIOS); setFiltros(FILTROS_VAZIOS); };
  const filtrando = Object.values(filtros).some((v) => v.trim());
  const temValor = filtrando || Object.values(rascunho).some((v) => v.trim());
  const visiveis = gaiolas.filter((g) => (
    normalizar(g.Gaiola).includes(normalizar(filtros.gaiola))
    && normalizar(g.Ordem).includes(normalizar(filtros.ordem))
    && (!filtros.localizacao || g.Localizacao === filtros.localizacao)
  ));
  const pag = usePaginacao(visiveis, JSON.stringify(filtros));

  const excluir = () => {
    GAIOLAS.splice(GAIOLAS.indexOf(excluindo), 1);
    setGaiolas([...GAIOLAS]);
    setExcluindo(null);
  };

  return (
    <div className="screen active" style={{ display: 'block' }}>
      <div className="page-header">
        <div>
          <div className="ph-eyebrow">Fabricação</div>
          <div className="ph-title">Consulta de Gaiolas</div>
        </div>
      </div>

      <form className="card cv mb14" onSubmit={filtrar}>
        <div className="card-title">Filtros</div>
        <div className="form-row" style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Campo label="Gaiola">
            <input className="inp" placeholder="Nº da etiqueta da gaiola" value={rascunho.gaiola} onChange={setCampo('gaiola')} />
          </Campo>
          <Campo label="Ordem">
            <input className="inp" placeholder="Nº da ordem" value={rascunho.ordem} onChange={setCampo('ordem')} />
          </Campo>
          <Campo label="Localização">
            <select className="sel" value={rascunho.localizacao} onChange={setCampo('localizacao')}>
              <option value="">Todas</option>
              {LOCALIZACOES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Campo>
          <div style={{ flex: '0 0 auto', display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-md btn-v">
              Filtrar
            </button>
            <button type="button" className="btn btn-md btn-ghost" disabled={!temValor} onClick={limpar}>
              Limpar
            </button>
          </div>
        </div>
      </form>

      <div className="card cv mb14">
        <div className="card-title">
          Gaiolas · {filtrando ? `${visiveis.length} de ${gaiolas.length}` : gaiolas.length}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl tbl-fina">
            <thead>
              <tr>
                <th>Gaiola</th>
                <th>Ordem</th>
                <th>Localização</th>
                <th style={{ textAlign: 'right' }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text3)' }}>Nenhuma gaiola encontrada.</td>
                </tr>
              )}
              {pag.itens.map((g) => (
                <tr key={g.Gaiola}>
                  <td style={{ fontWeight: 700, fontFamily: 'var(--font-m)' }}>{g.Gaiola}</td>
                  <td style={{ fontFamily: 'var(--font-m)' }}>{g.Ordem}</td>
                  <td>{g.Localizacao}</td>
                  <AcoesLinha nome={`gaiola ${g.Gaiola}`} onExcluir={() => setExcluindo(g)} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginacao pag={pag} />
      </div>

      {excluindo && (
        <ExcluirPopup
          entidade="gaiola"
          artigo="a"
          nome={excluindo.Gaiola}
          onCancel={() => setExcluindo(null)}
          onConfirm={excluir}
        />
      )}
    </div>
  );
}
