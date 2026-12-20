import { useEffect, useState } from 'react';
import api from '../services/api';
import ModalPlanejamento from '../components/ModalPlanejamento';
import './Calendario.css';

const DIAS_SEMANA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

const MESES = [
    'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
    'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'
];

const MESES_CURTO = [
    'JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN',
    'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'
];

const STATUS_LABEL = {
    RASCUNHO: 'RASCUNHO',
    AGUARDANDO: 'AGUARDANDO PUBLICAÇÃO',
    EM_PRODUCAO: 'EM PRODUÇÃO',
    PUBLICADO_NO_PRAZO: 'PUBLICADO',
    PUBLICADO_COM_ATRASO: 'PUBLICADO COM ATRASO',
    NAO_PUBLICADO: 'NÃO PUBLICADO'
};

const STATUS_CLASS = {
    RASCUNHO: 'status-rascunho',
    AGUARDANDO: 'status-aguardando',
    EM_PRODUCAO: 'status-producao',
    PUBLICADO_NO_PRAZO: 'status-publicado',
    PUBLICADO_COM_ATRASO: 'status-atraso',
    NAO_PUBLICADO: 'status-nao-publicado'
};

// Imagem padrão minimalista em SVG (funciona offline e sem link quebrado)
const IMAGEM_PADRAO =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
            <rect width="600" height="600" fill="#eef2f0"/>
            <rect x="210" y="200" width="180" height="140" rx="14" fill="none" stroke="#9aa8a1" stroke-width="10"/>
            <circle cx="255" cy="245" r="14" fill="#9aa8a1"/>
            <path d="M225 325 L285 270 L325 305 L350 280 L380 325" fill="none" stroke="#9aa8a1" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
            <text x="300" y="395" text-anchor="middle" fill="#6b7a73" font-family="sans-serif" font-size="22" font-weight="600" letter-spacing="3">SEM ARTE</text>
        </svg>`
    );

export default function Calendario({ refreshKey }) {
    const hoje = new Date();

    const [aba, setAba] = useState('ANO'); // ANO | MES | SEMANA | EDITORIAL
    const [ano, setAno] = useState(hoje.getFullYear());
    const [mes, setMes] = useState(hoje.getMonth());
    const [diaSelecionado, setDiaSelecionado] = useState(null);
    const [inicioSemana, setInicioSemana] = useState(() => {
        const d = new Date(hoje);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - d.getDay());
        return d;
    });

    const [publicacoes, setPublicacoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [detalhe, setDetalhe] = useState(null);
    const [modalAberto, setModalAberto] = useState(false);
    const [publicacaoEditando, setPublicacaoEditando] = useState(null);
    const [reloadLocal, setReloadLocal] = useState(0);

    useEffect(() => {
        async function carregarTudo() {
            setCarregando(true);
            try {
                const { data } = await api.get('/publicacoes');
                setPublicacoes(data || []);
            } finally {
                setCarregando(false);
            }
        }

        carregarTudo();
    }, [refreshKey, reloadLocal]);

    function abrirNovo() {
        setPublicacaoEditando(null);
        setModalAberto(true);
    }

    function abrirEdicao(pub, e) {
        if (e) e.stopPropagation();
        setDetalhe(null);
        setPublicacaoEditando(pub);
        setModalAberto(true);
    }

    async function handleExcluir(pub, e) {
        if (e) e.stopPropagation();
        const confirmou = window.confirm(`Deseja realmente excluir "${pub.titulo}"?`);
        if (!confirmou) return;

        try {
            await api.delete(`/publicacoes/${pub.id}`);
            if (detalhe?.id === pub.id) setDetalhe(null);
            setReloadLocal((k) => k + 1);
        } catch (err) {
            alert(err.response?.data?.erro || 'Erro ao excluir publicação.');
        }
    }

    function isMesmoDia(d1, d2) {
        return (
            d1.getDate() === d2.getDate() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getFullYear() === d2.getFullYear()
        );
    }

    function getPublicacoesPorData(dataAlvo) {
        return publicacoes.filter((p) => isMesmoDia(new Date(p.dataPlanejada), dataAlvo));
    }

    function formatarHora(dataStr) {
        return new Date(dataStr).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function formatarDiaMes(dataStr) {
        const d = new Date(dataStr);
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return `${dd}/${mm}`;
    }

    function getStatusClass(status) {
        return STATUS_CLASS[status] || 'status-rascunho';
    }

    function mudarMes(delta) {
        const novaData = new Date(ano, mes + delta, 1);
        setMes(novaData.getMonth());
        setAno(novaData.getFullYear());
        setDiaSelecionado(null);
    }

    function mudarSemana(deltaDias) {
        const nova = new Date(inicioSemana);
        nova.setDate(nova.getDate() + deltaDias);
        setInicioSemana(nova);
        setMes(nova.getMonth());
        setAno(nova.getFullYear());
    }

    function abrirMesPeloAno(indiceMes) {
        setMes(indiceMes);
        setDiaSelecionado(null);
        setAba('MES');
    }

    // ===== DADOS DA VISÃO MÊS =====
    const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
    const totalDiasMes = new Date(ano, mes + 1, 0).getDate();
    const celulasMes = [];

    for (let i = 0; i < primeiroDiaSemana; i++) {
        celulasMes.push({ vazia: true, chave: `vazia-${i}` });
    }
    for (let d = 1; d <= totalDiasMes; d++) {
        celulasMes.push({ vazia: false, dia: d, chave: `dia-${d}` });
    }
    const resto = (7 - (celulasMes.length % 7)) % 7;
    for (let i = 0; i < resto; i++) {
        celulasMes.push({ vazia: true, chave: `fim-${i}` });
    }

    const mesAnteriorLabel = MESES_CURTO[(mes + 11) % 12];
    const mesProximoLabel = MESES_CURTO[(mes + 1) % 12];

    const itensDiaSelecionado = diaSelecionado
        ? getPublicacoesPorData(new Date(ano, mes, diaSelecionado))
        : [];

    // ===== DADOS DA VISÃO SEMANA =====
    const diasDaSemana = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(inicioSemana);
        d.setDate(inicioSemana.getDate() + i);
        return d;
    });

    const fimSemana = diasDaSemana[6];
    const labelIntervaloSemana = `${String(inicioSemana.getDate()).padStart(2, '0')} ${MESES_CURTO[inicioSemana.getMonth()]
        } ${inicioSemana.getFullYear()} — ${String(fimSemana.getDate()).padStart(2, '0')} ${MESES_CURTO[fimSemana.getMonth()]
        } ${fimSemana.getFullYear()}`;

    // ===== DADOS DA VISÃO EDITORIAL =====
    const publicacoesDoAno = [...publicacoes]
        .filter((p) => new Date(p.dataPlanejada).getFullYear() === ano)
        .sort((a, b) => new Date(a.dataPlanejada) - new Date(b.dataPlanejada));

    const gruposEditorial = [];
    publicacoesDoAno.forEach((pub) => {
        const d = new Date(pub.dataPlanejada);
        const chave = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        let grupo = gruposEditorial.find((g) => g.chave === chave);
        if (!grupo) {
            grupo = {
                chave,
                titulo: `${String(d.getDate()).padStart(2, '0')} ${MESES_CURTO[d.getMonth()]} ${d.getFullYear()}`,
                itens: []
            };
            gruposEditorial.push(grupo);
        }
        grupo.itens.push(pub);
    });

    const maxPostsNoMesDoAno = Math.max(
        ...MESES.map((_, idx) =>
            publicacoes.filter((p) => {
                const d = new Date(p.dataPlanejada);
                return d.getFullYear() === ano && d.getMonth() === idx;
            }).length
        ),
        1
    );

    return (
        <div>
            <div className="page-header">
                <div>
                    <span className="eyebrow">Cronograma Editorial</span>
                    <h1 className="page-title">Calendário</h1>
                </div>

                <button type="button" className="btn-primary" onClick={abrirNovo}>
                    + Novo Planejamento
                </button>
            </div>

            {/* BARRA DE ABAS */}
            <div className="cal-subbar">
                <div className="cal-tabs">
                    {[
                        { id: 'ANO', label: 'Ano' },
                        { id: 'MES', label: 'Mês' },
                        { id: 'SEMANA', label: 'Semana' },
                        { id: 'EDITORIAL', label: 'Editorial' }
                    ].map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className={`cal-tab ${aba === item.id ? 'active' : ''}`}
                            onClick={() => setAba(item.id)}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="cal-period-label">
                    {aba === 'ANO' ? (
                        <>
                            <button className="cal-year-btn" type="button" onClick={() => setAno((a) => a - 1)}>
                                ←
                            </button>
                            <span>{ano}</span>
                            <button className="cal-year-btn" type="button" onClick={() => setAno((a) => a + 1)}>
                                →
                            </button>
                        </>
                    ) : (
                        <span>
                            {MESES[mes]} DE {ano}
                        </span>
                    )}
                </div>
            </div>

            {carregando ? (
                <p className="empty-state">Carregando calendário...</p>
            ) : (
                <>
                    {/* ===== VISÃO 1: ANO ===== */}
                    {aba === 'ANO' && (
                        <div className="cal-year-grid">
                            {MESES.map((nomeMes, idxMes) => {
                                const diasNoMes = new Date(ano, idxMes + 1, 0).getDate();
                                const offsetInicio = new Date(ano, idxMes, 1).getDay();
                                const postsDoMes = publicacoes.filter((p) => {
                                    const d = new Date(p.dataPlanejada);
                                    return d.getFullYear() === ano && d.getMonth() === idxMes;
                                });

                                const diasComPost = new Set(
                                    postsDoMes.map((p) => new Date(p.dataPlanejada).getDate())
                                );
                                const isMesAtual = ano === hoje.getFullYear() && idxMes === hoje.getMonth();
                                const larguraBarra =
                                    postsDoMes.length > 0
                                        ? Math.max((postsDoMes.length / maxPostsNoMesDoAno) * 100, 12)
                                        : 0;

                                return (
                                    <div
                                        key={nomeMes}
                                        className={`cal-year-card ${isMesAtual ? 'current' : ''}`}
                                        onClick={() => abrirMesPeloAno(idxMes)}
                                    >
                                        <div className="cal-year-header">
                                            <span className="cal-year-name">{nomeMes}</span>
                                            <span className="cal-year-count">
                                                {String(postsDoMes.length).padStart(2, '0')}
                                            </span>
                                        </div>

                                        <div className="cal-year-dots">
                                            {Array.from({ length: offsetInicio }).map((_, i) => (
                                                <span key={`off-${i}`} className="cal-year-dot empty" />
                                            ))}
                                            {Array.from({ length: diasNoMes }, (_, i) => i + 1).map((dia) => (
                                                <span
                                                    key={dia}
                                                    className={`cal-year-dot ${diasComPost.has(dia) ? 'has-post' : ''}`}
                                                />
                                            ))}
                                        </div>

                                        <div className="cal-year-bar">
                                            {larguraBarra > 0 && (
                                                <div
                                                    className="cal-year-bar-fill"
                                                    style={{ width: `${larguraBarra}%` }}
                                                />
                                            )}
                                        </div>

                                        <div className="cal-year-footer">
                                            {postsDoMes.length === 0
                                                ? 'SEM CONTEÚDOS'
                                                : `${postsDoMes.length} ${postsDoMes.length === 1 ? 'CONTEÚDO PLANEJADO' : 'CONTEÚDOS PLANEJADOS'
                                                }`}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* ===== VISÃO 2: MÊS ===== */}
                    {aba === 'MES' && (
                        <div className="cal-month-layout">
                            <div>
                                <div className="cal-month-nav">
                                    <button
                                        type="button"
                                        className="cal-nav-link"
                                        onClick={() => mudarMes(-1)}
                                    >
                                        ← {mesAnteriorLabel}
                                    </button>
                                    <button
                                        type="button"
                                        className="cal-nav-link"
                                        onClick={() => mudarMes(1)}
                                    >
                                        {mesProximoLabel} →
                                    </button>
                                </div>

                                <div className="cal-grid-wrap">
                                    <div className="cal-weekdays">
                                        {DIAS_SEMANA.map((dia) => (
                                            <div className="cal-weekday" key={dia}>
                                                {dia}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="cal-days">
                                        {celulasMes.map((cel) => {
                                            if (cel.vazia) {
                                                return <div key={cel.chave} className="cal-cell outside" />;
                                            }

                                            const dataCel = new Date(ano, mes, cel.dia);
                                            const isHoje = isMesmoDia(dataCel, hoje);
                                            const isSel = diaSelecionado === cel.dia;
                                            const itens = getPublicacoesPorData(dataCel);
                                            const primeiro = itens[0];

                                            return (
                                                <div
                                                    key={cel.chave}
                                                    className={`cal-cell ${isSel ? 'selected' : ''}`}
                                                    onClick={() => setDiaSelecionado(cel.dia)}
                                                >
                                                    <div className="cal-cell-top">
                                                        <span className={`cal-day-num ${isHoje ? 'today' : ''}`}>
                                                            {String(cel.dia).padStart(2, '0')}
                                                        </span>
                                                        {itens.length > 1 && (
                                                            <span className="cal-day-more">+{itens.length - 1}</span>
                                                        )}
                                                    </div>

                                                    {primeiro && (
                                                        <div className="cal-mini-card">
                                                            <img
                                                                src={primeiro.urlImagem || IMAGEM_PADRAO}
                                                                alt={primeiro.titulo}
                                                                className="cal-mini-thumb"
                                                            />
                                                            <div className="cal-mini-info">
                                                                <span className="cal-mini-channel">{primeiro.canal}</span>
                                                                <span className="cal-mini-title">{primeiro.titulo}</span>
                                                                <span className={`cal-mini-status ${getStatusClass(primeiro.status)}`}>
                                                                    {STATUS_LABEL[primeiro.status] || primeiro.status}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* PAINEL LATERAL DO DIA */}
                            <aside className="cal-side-panel">
                                <div className="cal-side-header">
                                    {diaSelecionado
                                        ? `${String(diaSelecionado).padStart(2, '0')} ${MESES_CURTO[mes]} ${ano}`
                                        : 'SELECIONE UM DIA'}
                                </div>

                                {diaSelecionado && (
                                    <>
                                        {itensDiaSelecionado.length === 0 ? (
                                            <p className="empty-state" style={{ borderTop: 'none', paddingTop: 0 }}>
                                                Nenhum conteúdo planejado para este dia.
                                            </p>
                                        ) : (
                                            <div className="cal-side-list">
                                                {itensDiaSelecionado.map((pub) => (
                                                    <div
                                                        key={pub.id}
                                                        className="cal-side-item"
                                                        onClick={() => setDetalhe(pub)}
                                                    >
                                                        <img
                                                            src={pub.urlImagem || IMAGEM_PADRAO}
                                                            alt={pub.titulo}
                                                            className="cal-side-thumb"
                                                        />
                                                        <div className="cal-side-content">
                                                            <div className="cal-side-title">{pub.titulo}</div>
                                                            <div className="cal-side-meta">
                                                                {pub.canal} · {formatarHora(pub.dataPlanejada)}
                                                                {pub.autor?.nome ? ` · ${pub.autor.nome}` : ''}
                                                            </div>
                                                            <span className={`cal-status-box ${getStatusClass(pub.status)}`}>
                                                                {STATUS_LABEL[pub.status] || pub.status}
                                                            </span>

                                                            <div className="cal-side-actions">
                                                                <button
                                                                    type="button"
                                                                    className="btn-mini-edit"
                                                                    onClick={(e) => abrirEdicao(pub, e)}
                                                                >
                                                                    Editar
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn-mini-delete"
                                                                    onClick={(e) => handleExcluir(pub, e)}
                                                                >
                                                                    Excluir
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            className="cal-side-btn"
                                            onClick={abrirNovo}
                                        >
                                            + Novo Planejamento
                                        </button>
                                    </>
                                )}
                            </aside>
                        </div>
                    )}

                    {/* ===== VISÃO 3: SEMANA ===== */}
                    {aba === 'SEMANA' && (
                        <div>
                            <div className="cal-week-nav">
                                <button
                                    type="button"
                                    className="cal-nav-link"
                                    onClick={() => mudarSemana(-7)}
                                >
                                    ← Semana anterior
                                </button>
                                <span className="cal-week-range">{labelIntervaloSemana}</span>
                                <button
                                    type="button"
                                    className="cal-nav-link"
                                    onClick={() => mudarSemana(7)}
                                >
                                    Próxima semana →
                                </button>
                            </div>

                            <div className="cal-week-grid">
                                {diasDaSemana.map((diaObj, idx) => {
                                    const itens = getPublicacoesPorData(diaObj);
                                    const isHoje = isMesmoDia(diaObj, hoje);

                                    return (
                                        <div className="cal-week-col" key={idx}>
                                            <div className="cal-week-col-header">
                                                <span className={`cal-week-date ${isHoje ? 'today' : ''}`}>
                                                    {String(diaObj.getDate()).padStart(2, '0')} {MESES_CURTO[diaObj.getMonth()]}
                                                </span>
                                                <span className="cal-week-day">{DIAS_SEMANA[diaObj.getDay()]}</span>
                                            </div>

                                            {itens.map((pub) => (
                                                <article
                                                    key={pub.id}
                                                    className="cal-week-card"
                                                    onClick={() => setDetalhe(pub)}
                                                >
                                                    <img
                                                        src={pub.urlImagem || IMAGEM_PADRAO}
                                                        alt={pub.titulo}
                                                        className="cal-week-thumb"
                                                    />

                                                    <div className="cal-week-meta-row">
                                                        <span className="cal-week-time">
                                                            {formatarDiaMes(pub.dataPlanejada)} / {formatarHora(pub.dataPlanejada)}
                                                        </span>
                                                        <span className={`cal-status-box ${getStatusClass(pub.status)}`}>
                                                            {STATUS_LABEL[pub.status] || pub.status}
                                                        </span>
                                                    </div>

                                                    <div className="cal-week-title">{pub.titulo}</div>
                                                    <div className="cal-week-channel">
                                                        {pub.canal} / {pub.formato}
                                                    </div>

                                                    <div className="cal-week-author">
                                                        {pub.autor?.nome ? `ADICIONADO POR ${pub.autor.nome}` : 'PLANEJADO'}
                                                        {pub.urlImagem && (
                                                            <span className="cal-art-tag"> · ARTE PUBLICADA</span>
                                                        )}
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* ===== VISÃO 4: EDITORIAL ===== */}
                    {aba === 'EDITORIAL' && (
                        gruposEditorial.length === 0 ? (
                            <p className="empty-state">Nenhum conteúdo planejado para {ano}.</p>
                        ) : (
                            <div className="cal-editorial-list">
                                {gruposEditorial.map((grupo) => (
                                    <section className="cal-editorial-row" key={grupo.chave}>
                                        <div>
                                            <div className="cal-editorial-date">{grupo.titulo}</div>
                                            <div className="cal-editorial-count">
                                                {grupo.itens.length}{' '}
                                                {grupo.itens.length === 1 ? 'CONTEÚDO' : 'CONTEÚDOS'}
                                            </div>
                                        </div>

                                        <div className="cal-editorial-cards">
                                            {grupo.itens.map((pub) => (
                                                <article
                                                    key={pub.id}
                                                    className="cal-week-card"
                                                    onClick={() => setDetalhe(pub)}
                                                >
                                                    <img
                                                        src={pub.urlImagem || IMAGEM_PADRAO}
                                                        alt={pub.titulo}
                                                        className="cal-editorial-thumb"
                                                    />

                                                    <div className="cal-week-meta-row">
                                                        <span className="cal-week-time">
                                                            {formatarDiaMes(pub.dataPlanejada)} / {formatarHora(pub.dataPlanejada)}
                                                        </span>
                                                        <span className={`cal-status-box ${getStatusClass(pub.status)}`}>
                                                            {STATUS_LABEL[pub.status] || pub.status}
                                                        </span>
                                                    </div>

                                                    <div className="cal-week-title">{pub.titulo}</div>
                                                    <div className="cal-week-channel">
                                                        {pub.canal} / {pub.formato}
                                                    </div>

                                                    <div className="cal-week-author">
                                                        {pub.autor?.nome ? `ADICIONADO POR ${pub.autor.nome}` : 'PLANEJADO'}
                                                        {pub.urlImagem && (
                                                            <span className="cal-art-tag"> · ARTE PUBLICADA</span>
                                                        )}
                                                    </div>
                                                </article>
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        )
                    )}
                </>
            )}

            {/* MODAL DE NOVO / EDITAR PLANEJAMENTO */}
            <ModalPlanejamento
                aberto={modalAberto}
                publicacaoParaEditar={publicacaoEditando}
                onFechar={() => {
                    setModalAberto(false);
                    setPublicacaoEditando(null);
                }}
                onSucesso={() => setReloadLocal((k) => k + 1)}
            />

            {/* MODAL DE DETALHES (MAIOR) */}
            {detalhe && (
                <div className="modal-overlay" onClick={() => setDetalhe(null)}>
                    <div className="modal-box modal-box-lg" onClick={(e) => e.stopPropagation()}>
                        <button
                            className="modal-close"
                            type="button"
                            onClick={() => setDetalhe(null)}
                        >
                            ×
                        </button>

                        <span className="eyebrow">
                            {detalhe.canal} / {detalhe.formato}
                        </span>
                        <h2 className="modal-title">{detalhe.titulo}</h2>

                        <div className="cal-detail-meta">
                            <span className={`cal-status-box ${getStatusClass(detalhe.status)}`}>
                                {STATUS_LABEL[detalhe.status] || detalhe.status}
                            </span>
                            <span>
                                Planejado para: {new Date(detalhe.dataPlanejada).toLocaleString('pt-BR')}
                            </span>
                            {detalhe.dataPublicacao && (
                                <span>
                                    Publicado em: {new Date(detalhe.dataPublicacao).toLocaleString('pt-BR')}
                                </span>
                            )}
                        </div>

                        <img
                            src={detalhe.urlImagem || IMAGEM_PADRAO}
                            alt={detalhe.titulo}
                            className="cal-detail-img"
                        />

                        {detalhe.legenda && <p className="cal-detail-legenda">{detalhe.legenda}</p>}

                        <div className="modal-actions">
                            {detalhe.linkPublicacao && (
                                <a
                                    href={detalhe.linkPublicacao}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn-primary"
                                >
                                    Abrir publicação →
                                </a>
                            )}
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={(e) => abrirEdicao(detalhe, e)}
                            >
                                Editar
                            </button>
                            <button
                                type="button"
                                className="btn-danger"
                                onClick={(e) => handleExcluir(detalhe, e)}
                            >
                                Excluir
                            </button>
                            <button
                                type="button"
                                className="btn-outline"
                                onClick={() => setDetalhe(null)}
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}