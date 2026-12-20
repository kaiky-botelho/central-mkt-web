import { useEffect, useState } from 'react';
import api from '../services/api';
import './Kits.css';

const ESTOQUE_MINIMO_ALERTA = 10;

export default function Kits() {
    const [aba, setAba] = useState('ESTOQUE'); // ESTOQUE | MODELOS | HISTORICO
    const [itens, setItens] = useState([]);
    const [kits, setKits] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    // Modal Novo Item / Editar Item
    const [modalItem, setModalItem] = useState(false);
    const [itemEditando, setItemEditando] = useState(null);
    const [nomeItem, setNomeItem] = useState('');
    const [qtdItem, setQtdItem] = useState(0);

    // Modal Repor Estoque
    const [itemRepor, setItemRepor] = useState(null);
    const [qtdRepor, setQtdRepor] = useState(1);

    // Modal Novo Kit
    const [modalKit, setModalKit] = useState(false);
    const [nomeKit, setNomeKit] = useState('');
    const [itensKit, setItensKit] = useState({});

    // Modal Montar Kit
    const [kitMontar, setKitMontar] = useState(null);
    const [qtdMontar, setQtdMontar] = useState(1);

    const [salvando, setSalvando] = useState(false);

    async function carregar() {
        setCarregando(true);
        setErro('');
        try {
            const [resItens, resKits] = await Promise.all([
                api.get('/itens'),
                api.get('/kits')
            ]);
            setItens(resItens.data || []);
            setKits(resKits.data || []);
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao carregar estoque e kits.');
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregar();
    }, []);

    function abrirModalNovoItem() {
        setItemEditando(null);
        setNomeItem('');
        setQtdItem(0);
        setModalItem(true);
    }

    function abrirModalEditarItem(item) {
        setItemEditando(item);
        setNomeItem(item.nome);
        setQtdItem(item.quantidadeEstoque);
        setModalItem(true);
    }

    async function salvarItem(e) {
        e.preventDefault();
        setSalvando(true);
        setErro('');
        try {
            if (itemEditando) {
                await api.put(`/itens/${itemEditando.id}`, {
                    nome: nomeItem.trim(),
                    quantidadeEstoque: Number(qtdItem)
                });
            } else {
                await api.post('/itens', {
                    nome: nomeItem.trim(),
                    quantidadeEstoque: Number(qtdItem)
                });
            }
            setModalItem(false);
            carregar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao salvar item.');
        } finally {
            setSalvando(false);
        }
    }

    async function confirmarReposicao(e) {
        e.preventDefault();
        if (!itemRepor) return;
        setSalvando(true);
        setErro('');
        try {
            await api.post(`/itens/${itemRepor.id}/repor`, {
                quantidade: Number(qtdRepor)
            });
            setItemRepor(null);
            setQtdRepor(1);
            carregar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao repor estoque.');
        } finally {
            setSalvando(false);
        }
    }

    async function excluirItem(id) {
        if (!window.confirm('Deseja excluir este item do estoque?')) return;
        setErro('');
        try {
            await api.delete(`/itens/${id}`);
            carregar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Não foi possível excluir o item.');
        }
    }

    async function criarKit(e) {
        e.preventDefault();
        const composicao = Object.entries(itensKit)
            .filter(([, qtd]) => Number(qtd) > 0)
            .map(([itemId, quantidadeNecessaria]) => ({
                itemId,
                quantidadeNecessaria: Number(quantidadeNecessaria)
            }));

        if (composicao.length === 0) {
            setErro('Selecione ao menos um item com quantidade maior que zero.');
            return;
        }

        setSalvando(true);
        setErro('');
        try {
            await api.post('/kits', {
                nome: nomeKit.trim(),
                itens: composicao
            });
            setModalKit(false);
            setNomeKit('');
            setItensKit({});
            carregar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao cadastrar kit.');
        } finally {
            setSalvando(false);
        }
    }

    async function confirmarMontagem(e) {
        e.preventDefault();
        if (!kitMontar) return;
        setSalvando(true);
        setErro('');
        try {
            await api.post(`/kits/${kitMontar.id}/montar`, {
                quantidade: Number(qtdMontar)
            });
            setKitMontar(null);
            setQtdMontar(1);
            carregar();
        } catch (err) {
            const msg = err.response?.data?.erro || 'Erro ao montar kit.';
            const faltantes = err.response?.data?.itensFaltantes;
            setErro(faltantes ? `${msg} ${faltantes.join(', ')}` : msg);
        } finally {
            setSalvando(false);
        }
    }

    async function excluirKit(id) {
        if (!window.confirm('Deseja excluir este kit e seu histórico?')) return;
        setErro('');
        try {
            await api.delete(`/kits/${id}`);
            carregar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao excluir kit.');
        }
    }

    function calcularKitsDisponiveis(kit) {
        if (!kit.itens || kit.itens.length === 0) return 0;
        return Math.min(
            ...kit.itens.map((comp) => {
                const estoqueItem =
                    comp.item?.quantidadeEstoque ??
                    itens.find((i) => i.id === comp.itemId)?.quantidadeEstoque ??
                    0;
                return Math.floor(estoqueItem / comp.quantidadeNecessaria);
            })
        );
    }

    function iniciarMontagem() {
        setAba('MODELOS');
        const disponiveis = kits.filter((kit) => calcularKitsDisponiveis(kit) > 0);
        if (disponiveis.length === 1) {
            setKitMontar(disponiveis[0]);
            setQtdMontar(1);
        }
    }

    // Junta as movimentações de todos os kits em uma lista ordenada
    const historico = kits
        .flatMap((kit) =>
            (kit.movimentacoes || []).map((mov) => ({
                ...mov,
                kitNome: kit.nome
            }))
        )
        .sort((a, b) => new Date(b.criadoEm) - new Date(a.criadoEm));

    const totalUnidades = itens.reduce((acc, i) => acc + (i.quantidadeEstoque || 0), 0);
    const alertasBaixo = itens.filter((i) => i.quantidadeEstoque <= ESTOQUE_MINIMO_ALERTA).length;

    const hoje = new Date();
    const montagensMes = historico
        .filter((h) => {
            const d = new Date(h.criadoEm);
            return (
                h.tipo === 'SAIDA' &&
                d.getMonth() === hoje.getMonth() &&
                d.getFullYear() === hoje.getFullYear()
            );
        })
        .reduce((acc, h) => acc + (h.quantidade || 0), 0);

    return (
        <div>
            <div className="page-header">
                <div>
                    <span className="eyebrow">Controle de Estoque</span>
                    <h1 className="page-title">Kits Onboarding</h1>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={iniciarMontagem}
                        disabled={kits.length === 0}
                        title={kits.length === 0 ? 'Cadastre um kit para iniciar a montagem.' : undefined}
                    >
                        Montar Kit
                    </button>
                    <button className="btn-outline" onClick={() => setModalKit(true)}>
                        + Novo Kit
                    </button>
                    <button className="btn-outline" onClick={abrirModalNovoItem}>
                        + Novo Item
                    </button>
                </div>
            </div>

            {erro && (
                <div
                    className="card"
                    style={{
                        borderColor: 'var(--accent)',
                        color: 'var(--accent)',
                        marginBottom: 20,
                        padding: '12px 16px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: 12
                    }}
                >
                    {erro}
                </div>
            )}

            <section className="kits-kpi-grid">
                <div className="card">
                    <span className="kpi-label">Itens cadastrados</span>
                    <div className="kpi-value">{carregando ? '—' : itens.length}</div>
                    <span className="kpi-sub">{totalUnidades} unidades no total</span>
                </div>

                <div className="card-accent">
                    <span className="kpi-label">Estoque baixo</span>
                    <div className="kpi-value">{carregando ? '—' : alertasBaixo}</div>
                    <span className="kpi-sub">Itens com até {ESTOQUE_MINIMO_ALERTA} un.</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Modelos de kit</span>
                    <div className="kpi-value">{carregando ? '—' : kits.length}</div>
                    <span className="kpi-sub">Receitas cadastradas</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Kits montados no mês</span>
                    <div className="kpi-value">{carregando ? '—' : montagensMes}</div>
                    <span className="kpi-sub">Saídas registradas</span>
                </div>
            </section>

            <div className="kits-tabs">
                {[
                    { id: 'ESTOQUE', label: `Estoque de itens (${itens.length})` },
                    { id: 'MODELOS', label: `Kits (${kits.length})` },
                    { id: 'HISTORICO', label: `Histórico (${historico.length})` }
                ].map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={`kits-tab ${aba === t.id ? 'active' : ''}`}
                        onClick={() => setAba(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {carregando ? (
                <p className="empty-state">Carregando estoque...</p>
            ) : (
                <>
                    {/* ABA 1: ESTOQUE DE ITENS */}
                    {aba === 'ESTOQUE' && (
                        itens.length === 0 ? (
                            <p className="empty-state">Nenhum item cadastrado no estoque ainda.</p>
                        ) : (
                            <div className="kits-grid">
                                {itens.map((item) => {
                                    const baixo = item.quantidadeEstoque <= ESTOQUE_MINIMO_ALERTA;
                                    return (
                                        <article
                                            key={item.id}
                                            className={`kit-item-card ${baixo ? 'low-stock' : ''}`}
                                        >
                                            <div className="kit-item-top">
                                                <div>
                                                    <h3 className="kit-item-name">{item.nome}</h3>
                                                    <div className="kit-item-cat">Item de estoque</div>
                                                </div>
                                                {baixo && <span className="badge badge-danger">Repor</span>}
                                            </div>

                                            <div className="kit-stock-row">
                                                <span className="kit-stock-num">{item.quantidadeEstoque}</span>
                                                <span className="kit-stock-min">unidades</span>
                                            </div>

                                            <div className="kit-item-actions">
                                                <button
                                                    type="button"
                                                    className="btn-primary"
                                                    onClick={() => {
                                                        setItemRepor(item);
                                                        setQtdRepor(1);
                                                    }}
                                                >
                                                    + Repor
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-outline"
                                                    onClick={() => abrirModalEditarItem(item)}
                                                >
                                                    Editar
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-outline"
                                                    onClick={() => excluirItem(item.id)}
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )
                    )}

                    {/* ABA 2: MODELOS DE KIT */}
                    {aba === 'MODELOS' && (
                        kits.length === 0 ? (
                            <p className="empty-state">Nenhum kit cadastrado.</p>
                        ) : (
                            <div className="kits-grid">
                                {kits.map((kit) => {
                                    const disponiveis = calcularKitsDisponiveis(kit);
                                    return (
                                        <article key={kit.id} className="kit-item-card">
                                            <div>
                                                <div className="kit-item-top">
                                                    <h3 className="kit-item-name">{kit.nome}</h3>
                                                    <span className={`badge ${disponiveis === 0 ? 'badge-danger' : ''}`}>
                                                        {disponiveis} disponíveis
                                                    </span>
                                                </div>

                                                <ul className="kit-recipe-list" style={{ marginTop: 14 }}>
                                                    {(!kit.itens || kit.itens.length === 0) ? (
                                                        <li className="kit-recipe-row">
                                                            <span>Sem itens vinculados</span>
                                                        </li>
                                                    ) : (
                                                        kit.itens.map((comp) => (
                                                            <li className="kit-recipe-row" key={comp.itemId}>
                                                                <span>{comp.item?.nome || 'Item'}</span>
                                                                <strong>{comp.quantidadeNecessaria}x</strong>
                                                            </li>
                                                        ))
                                                    )}
                                                </ul>
                                            </div>

                                            <div className="kit-item-actions">
                                                <button
                                                    type="button"
                                                    className="btn-primary kit-mount-button"
                                                    disabled={disponiveis === 0}
                                                    onClick={() => {
                                                        setKitMontar(kit);
                                                        setQtdMontar(1);
                                                    }}
                                                >
                                                    Montar Kit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-outline"
                                                    onClick={() => excluirKit(kit.id)}
                                                >
                                                    Excluir
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )
                    )}

                    {/* ABA 3: HISTÓRICO */}
                    {aba === 'HISTORICO' && (
                        <div className="card">
                            {historico.length === 0 ? (
                                <p className="empty-state">Nenhuma movimentação registrada.</p>
                            ) : (
                                <div className="kit-table-wrap">
                                    <table className="kit-table">
                                        <thead>
                                            <tr>
                                                <th>Data</th>
                                                <th>Tipo</th>
                                                <th>Kit</th>
                                                <th>Qtd</th>
                                                <th>Responsável</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {historico.map((h) => (
                                                <tr key={h.id}>
                                                    <td className="kit-td-mono">
                                                        {new Date(h.criadoEm).toLocaleDateString('pt-BR')}
                                                    </td>
                                                    <td>
                                                        <span
                                                            className={`badge ${h.tipo === 'SAIDA' ? 'badge-danger' : ''}`}
                                                        >
                                                            {h.tipo}
                                                        </span>
                                                    </td>
                                                    <td>{h.kitNome}</td>
                                                    <td className="kit-td-mono">{h.quantidade}</td>
                                                    <td className="kit-td-mono">{h.usuario?.nome || '—'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* MODAL: NOVO / EDITAR ITEM */}
            {modalItem && (
                <div className="modal-overlay" onClick={() => setModalItem(false)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" type="button" onClick={() => setModalItem(false)}>
                            ×
                        </button>
                        <span className="eyebrow">Estoque</span>
                        <h2 className="modal-title">{itemEditando ? 'Editar Item' : 'Novo Item'}</h2>

                        <form onSubmit={salvarItem}>
                            <div className="modal-field">
                                <label className="modal-label">Nome do item</label>
                                <input
                                    className="modal-input"
                                    placeholder="Ex: Caneca Personalizada, Caderno, Caneta..."
                                    value={nomeItem}
                                    onChange={(e) => setNomeItem(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-field">
                                <label className="modal-label">Quantidade em estoque</label>
                                <input
                                    type="number"
                                    min="0"
                                    className="modal-input"
                                    value={qtdItem}
                                    onChange={(e) => setQtdItem(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-actions">
                                <button type="submit" className="btn-primary" disabled={salvando}>
                                    {salvando ? 'Salvando...' : 'Salvar'}
                                </button>
                                <button type="button" className="btn-outline" onClick={() => setModalItem(false)}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: REPOR ESTOQUE */}
            {itemRepor && (
                <div className="modal-overlay" onClick={() => setItemRepor(null)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" type="button" onClick={() => setItemRepor(null)}>
                            ×
                        </button>
                        <span className="eyebrow">Reposição de Estoque</span>
                        <h2 className="modal-title">{itemRepor.nome}</h2>

                        <form onSubmit={confirmarReposicao}>
                            <div className="modal-field">
                                <label className="modal-label">Quantidade a adicionar</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="modal-input"
                                    value={qtdRepor}
                                    onChange={(e) => setQtdRepor(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-actions">
                                <button type="submit" className="btn-primary" disabled={salvando}>
                                    {salvando ? 'Salvando...' : 'Confirmar reposição'}
                                </button>
                                <button type="button" className="btn-outline" onClick={() => setItemRepor(null)}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: NOVO KIT */}
            {modalKit && (
                <div className="modal-overlay" onClick={() => setModalKit(false)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" type="button" onClick={() => setModalKit(false)}>
                            ×
                        </button>
                        <span className="eyebrow">Composição</span>
                        <h2 className="modal-title">Novo Kit</h2>

                        <form onSubmit={criarKit}>
                            <div className="modal-field">
                                <label className="modal-label">Nome do kit</label>
                                <input
                                    className="modal-input"
                                    placeholder="Ex: Kit Boas-Vindas Padrão"
                                    value={nomeKit}
                                    onChange={(e) => setNomeKit(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-field">
                                <label className="modal-label">Itens incluídos (qtd por kit)</label>
                                {itens.length === 0 ? (
                                    <p className="empty-state" style={{ padding: '12px 0' }}>
                                        Cadastre itens no estoque primeiro.
                                    </p>
                                ) : (
                                    <div className="kit-check-list">
                                        {itens.map((item) => (
                                            <div className="kit-check-row" key={item.id}>
                                                <span>{item.nome}</span>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className="kit-check-qty"
                                                    value={itensKit[item.id] || 0}
                                                    onChange={(e) =>
                                                        setItensKit((prev) => ({
                                                            ...prev,
                                                            [item.id]: e.target.value
                                                        }))
                                                    }
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="modal-actions">
                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={salvando || itens.length === 0}
                                >
                                    {salvando ? 'Salvando...' : 'Cadastrar kit'}
                                </button>
                                <button type="button" className="btn-outline" onClick={() => setModalKit(false)}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL: MONTAR KIT */}
            {kitMontar && (
                <div className="modal-overlay" onClick={() => setKitMontar(null)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" type="button" onClick={() => setKitMontar(null)}>
                            ×
                        </button>
                        <span className="eyebrow">Montagem de Kit</span>
                        <h2 className="modal-title">{kitMontar.nome}</h2>

                        <form onSubmit={confirmarMontagem}>
                            <div className="modal-field">
                                <label className="modal-label">Quantidade de kits a montar</label>
                                <input
                                    type="number"
                                    min="1"
                                    max={calcularKitsDisponiveis(kitMontar)}
                                    className="modal-input"
                                    value={qtdMontar}
                                    onChange={(e) => setQtdMontar(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="modal-actions">
                                <button type="submit" className="btn-primary" disabled={salvando}>
                                    {salvando ? 'Registrando...' : 'Confirmar montagem'}
                                </button>
                                <button type="button" className="btn-outline" onClick={() => setKitMontar(null)}>
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}