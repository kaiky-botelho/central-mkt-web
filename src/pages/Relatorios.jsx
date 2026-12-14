import { useEffect, useState } from 'react';
import api from '../services/api';
import './Relatorios.css';

const STATUS_LABEL = {
    RASCUNHO: 'Rascunho',
    AGUARDANDO: 'Aguardando',
    EM_PRODUCAO: 'Em produção',
    PUBLICADO_NO_PRAZO: 'No prazo',
    PUBLICADO_COM_ATRASO: 'Com atraso',
    NAO_PUBLICADO: 'Não publicado'
};

export default function Relatorios({ refreshKey }) {
    const [publicacoes, setPublicacoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [periodo, setPeriodo] = useState('MES_ATUAL');
    const [filtroCanal, setFiltroCanal] = useState('TODOS');

    useEffect(() => {
        async function carregar() {
            setCarregando(true);
            try {
                const { data } = await api.get('/publicacoes');
                setPublicacoes(data || []);
            } finally {
                setCarregando(false);
            }
        }

        carregar();
    }, [refreshKey]);

    const agora = new Date();

    const filtradas = publicacoes.filter((pub) => {
        const data = new Date(pub.dataPlanejada);

        if (periodo === 'MES_ATUAL') {
            if (data.getMonth() !== agora.getMonth() || data.getFullYear() !== agora.getFullYear()) {
                return false;
            }
        } else if (periodo === 'ULTIMOS_90') {
            const limite = new Date();
            limite.setDate(agora.getDate() - 90);
            if (data < limite) return false;
        } else if (periodo === 'ANO_ATUAL') {
            if (data.getFullYear() !== agora.getFullYear()) return false;
        }

        if (filtroCanal !== 'TODOS' && pub.canal !== filtroCanal) {
            return false;
        }

        return true;
    });

    const canaisDisponiveis = ['TODOS', ...new Set(publicacoes.map((p) => p.canal).filter(Boolean))];

    const noPrazo = filtradas.filter((p) => p.status === 'PUBLICADO_NO_PRAZO');
    const comAtraso = filtradas.filter((p) => p.status === 'PUBLICADO_COM_ATRASO');
    const totalPublicadas = noPrazo.length + comAtraso.length;
    const pendentes = filtradas.length - totalPublicadas;

    const taxaPontualidade =
        totalPublicadas > 0 ? Math.round((noPrazo.length / totalPublicadas) * 100) : 0;

    function agruparPor(campo) {
        const mapa = {};
        filtradas.forEach((p) => {
            const chave = p[campo] || 'Não informado';
            mapa[chave] = (mapa[chave] || 0) + 1;
        });
        return Object.entries(mapa).sort((a, b) => b[1] - a[1]);
    }

    const porCanal = agruparPor('canal');
    const porFormato = agruparPor('formato');
    const maxCanal = porCanal[0]?.[1] || 1;
    const maxFormato = porFormato[0]?.[1] || 1;

    function exportarCSV() {
        const cabecalho = [
            'Título',
            'Canal',
            'Formato',
            'Data Planejada',
            'Data Publicação',
            'Status',
            'Responsável'
        ];

        const linhas = filtradas.map((p) => [
            `"${(p.titulo || '').replace(/"/g, '""')}"`,
            p.canal || '',
            p.formato || '',
            new Date(p.dataPlanejada).toLocaleString('pt-BR'),
            p.dataPublicacao ? new Date(p.dataPublicacao).toLocaleString('pt-BR') : '-',
            STATUS_LABEL[p.status] || p.status,
            p.autor?.nome || '-'
        ]);

        const csv = [cabecalho.join(';'), ...linhas.map((l) => l.join(';'))].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `relatorio-marketing-${periodo.toLowerCase()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }

    function exportarPDF() {
        window.print();
    }

    return (
        <div className="relatorio-page">
            <div className="page-header">
                <div>
                    <span className="eyebrow">Desempenho Editorial</span>
                    <h1 className="page-title">Relatórios</h1>
                </div>

                <div className="rel-actions">
                    <button
                        className="btn-outline"
                        onClick={exportarPDF}
                        disabled={carregando || filtradas.length === 0}
                    >
                        Baixar PDF ↓
                    </button>
                    <button
                        className="btn-outline"
                        onClick={exportarCSV}
                        disabled={filtradas.length === 0}
                    >
                        Exportar CSV ↓
                    </button>
                </div>
            </div>

            <div className="rel-toolbar">
                <div className="rel-filters">
                    <div className="rel-filter-item">
                        <label className="modal-label">Período</label>
                        <select
                            className="modal-select"
                            value={periodo}
                            onChange={(e) => setPeriodo(e.target.value)}
                        >
                            <option value="MES_ATUAL">Mês atual</option>
                            <option value="ULTIMOS_90">Últimos 90 dias</option>
                            <option value="ANO_ATUAL">Ano atual ({agora.getFullYear()})</option>
                            <option value="TODOS">Todo o período</option>
                        </select>
                    </div>

                    <div className="rel-filter-item">
                        <label className="modal-label">Canal</label>
                        <select
                            className="modal-select"
                            value={filtroCanal}
                            onChange={(e) => setFiltroCanal(e.target.value)}
                        >
                            {canaisDisponiveis.map((c) => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <section className="rel-kpi-grid">
                <div className="card-accent">
                    <span className="kpi-label">Taxa de pontualidade</span>
                    <div className="kpi-value">{carregando ? '—' : `${taxaPontualidade}%`}</div>
                    <span className="kpi-sub">
                        {noPrazo.length} de {totalPublicadas} publicadas no prazo
                    </span>
                </div>

                <div className="card">
                    <span className="kpi-label">Total de pautas</span>
                    <div className="kpi-value">{carregando ? '—' : filtradas.length}</div>
                    <span className="kpi-sub">No período selecionado</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Com atraso</span>
                    <div className="kpi-value">{carregando ? '—' : comAtraso.length}</div>
                    <span className="kpi-sub">Entregues fora da data</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Pendentes</span>
                    <div className="kpi-value">{carregando ? '—' : pendentes}</div>
                    <span className="kpi-sub">Ainda não publicadas</span>
                </div>
            </section>

            <section className="rel-charts-grid">
                <div className="card">
                    <span className="section-label">Volume por canal</span>
                    {porCanal.length === 0 ? (
                        <p className="empty-state">Sem dados para o período.</p>
                    ) : (
                        <div className="rel-bar-list">
                            {porCanal.map(([nome, qtd]) => (
                                <div className="rel-bar-row" key={nome}>
                                    <div className="rel-bar-top">
                                        <span>{nome}</span>
                                        <span>{qtd}</span>
                                    </div>
                                    <div className="rel-bar-track">
                                        <div
                                            className="rel-bar-fill accent"
                                            style={{ width: `${(qtd / maxCanal) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="card">
                    <span className="section-label">Volume por formato</span>
                    {porFormato.length === 0 ? (
                        <p className="empty-state">Sem dados para o período.</p>
                    ) : (
                        <div className="rel-bar-list">
                            {porFormato.map(([nome, qtd]) => (
                                <div className="rel-bar-row" key={nome}>
                                    <div className="rel-bar-top">
                                        <span>{nome}</span>
                                        <span>{qtd}</span>
                                    </div>
                                    <div className="rel-bar-track">
                                        <div
                                            className="rel-bar-fill"
                                            style={{ width: `${(qtd / maxFormato) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="card">
                <span className="section-label">Histórico detalhado ({filtradas.length})</span>

                {carregando ? (
                    <p className="empty-state">Carregando relatório...</p>
                ) : filtradas.length === 0 ? (
                    <p className="empty-state">Nenhuma publicação encontrada para os filtros aplicados.</p>
                ) : (
                    <div className="rel-table-wrap">
                        <table className="rel-table">
                            <thead>
                                <tr>
                                    <th>Planejada</th>
                                    <th>Publicada</th>
                                    <th>Título</th>
                                    <th>Canal / Formato</th>
                                    <th>Responsável</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtradas.map((pub) => (
                                    <tr key={pub.id}>
                                        <td className="rel-td-mono">
                                            {new Date(pub.dataPlanejada).toLocaleDateString('pt-BR')}
                                        </td>
                                        <td className="rel-td-mono">
                                            {pub.dataPublicacao
                                                ? new Date(pub.dataPublicacao).toLocaleDateString('pt-BR')
                                                : '—'}
                                        </td>
                                        <td className="rel-td-title">{pub.titulo}</td>
                                        <td className="rel-td-mono">
                                            {pub.canal} / {pub.formato}
                                        </td>
                                        <td className="rel-td-mono">{pub.autor?.nome || '—'}</td>
                                        <td>
                                            <span
                                                className={`badge ${pub.status === 'PUBLICADO_COM_ATRASO' ? 'badge-danger' : ''
                                                    }`}
                                            >
                                                {STATUS_LABEL[pub.status] || pub.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}