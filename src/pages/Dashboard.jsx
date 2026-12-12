import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './Dashboard.css';

const DIAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function Dashboard({ onNovoPlanejamento, refreshKey }) {
    const [publicacoes, setPublicacoes] = useState([]);
    const [itensEstoque, setItensEstoque] = useState([]);
    const [kits, setKits] = useState([]);
    const [carregando, setCarregando] = useState(true);

    const agora = new Date();
    const mesAtual = agora.getMonth();
    const anoAtual = agora.getFullYear();

    const nomeMes = agora.toLocaleDateString('pt-BR', { month: 'long' }).toUpperCase();
    const dataExtenso = agora.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });

    useEffect(() => {
        async function carregarDados() {
            try {
                const [resPub, resItens, resKits] = await Promise.allSettled([
                    api.get('/publicacoes'),
                    api.get('/itens'),
                    api.get('/kits')
                ]);

                if (resPub.status === 'fulfilled') setPublicacoes(resPub.value.data || []);
                if (resItens.status === 'fulfilled') setItensEstoque(resItens.value.data || []);
                if (resKits.status === 'fulfilled') setKits(resKits.value.data || []);
            } finally {
                setCarregando(false);
            }
        }

        carregarDados();
    }, [refreshKey]);

    const getDataItem = (p) => new Date(p.dataPlanejada || p.dataPublicacao || p.data || p.criadoEm);

    const doMes = publicacoes.filter((p) => {
        const d = getDataItem(p);
        return d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
    });

    const publicadasNoPrazo = doMes.filter((p) =>
        ['PUBLICADO', 'PUBLICADO_NO_PRAZO', 'POSTADO'].includes((p.status || '').toUpperCase())
    );

    const comAtraso = doMes.filter((p) =>
        ['ATRASADO', 'PUBLICADO_COM_ATRASO'].includes((p.status || '').toUpperCase())
    );

    const pendentes = doMes.filter((p) =>
        !['PUBLICADO', 'PUBLICADO_NO_PRAZO', 'POSTADO', 'PUBLICADO_COM_ATRASO'].includes(
            (p.status || '').toUpperCase()
        )
    );

    const totalExecutado = publicadasNoPrazo.length + comAtraso.length;
    const taxaExecucao = doMes.length > 0 ? Math.round((totalExecutado / doMes.length) * 100) : 0;

    const contagemSemana = [0, 0, 0, 0, 0, 0, 0];
    doMes.forEach((p) => {
        const dia = getDataItem(p).getDay();
        if (!Number.isNaN(dia)) contagemSemana[dia] += 1;
    });
    const maxSemana = Math.max(...contagemSemana, 1);
    const diaHoje = agora.getDay();

    const proximas = publicacoes
        .filter((p) => !['PUBLICADO', 'PUBLICADO_NO_PRAZO', 'POSTADO'].includes((p.status || '').toUpperCase()))
        .sort((a, b) => getDataItem(a) - getDataItem(b))
        .slice(0, 5);

    const recentes = publicacoes
        .filter((p) => ['PUBLICADO', 'PUBLICADO_NO_PRAZO', 'POSTADO', 'PUBLICADO_COM_ATRASO'].includes((p.status || '').toUpperCase()))
        .sort((a, b) => getDataItem(b) - getDataItem(a))
        .slice(0, 5);

    const itensBaixoEstoque = itensEstoque.filter((i) => i.quantidadeEstoque <= 5);

    return (
        <div>
            <div className="page-header">
                <div>
                    <span className="eyebrow">Central do Marketing</span>
                    <h1 className="page-title">PAINEL DE {nomeMes} {anoAtual}</h1>
                    <p className="page-subtitle">{dataExtenso}</p>
                </div>

                <button className="btn-primary" onClick={onNovoPlanejamento}>
                    + Novo Planejamento
                </button>
            </div>

            <section className="kpi-grid">
                <div className="card-accent">
                    <span className="kpi-label">Conteúdos no mês</span>
                    <div className="kpi-value">{carregando ? '—' : doMes.length}</div>
                    <span className="kpi-sub">{doMes.length} planejadas</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Publicadas</span>
                    <div className="kpi-value">{carregando ? '—' : publicadasNoPrazo.length}</div>
                    <span className="kpi-sub">No prazo</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Com atraso</span>
                    <div className="kpi-value">{carregando ? '—' : comAtraso.length}</div>
                    <span className="kpi-sub">Fora do prazo</span>
                </div>

                <div className="card">
                    <span className="kpi-label">Pendentes</span>
                    <div className="kpi-value">{carregando ? '—' : pendentes.length}</div>
                    <span className="kpi-sub">Requerem ação</span>
                </div>
            </section>

            <section className="mid-grid">
                <div className="card">
                    <span className="section-label">Ritmo da semana</span>
                    <div className="rhythm-bars">
                        {DIAS_SEMANA.map((letra, idx) => {
                            const qtd = contagemSemana[idx];
                            const altura = qtd > 0 ? Math.max((qtd / maxSemana) * 95, 22) : 6;
                            const isHoje = idx === diaHoje;

                            return (
                                <div className="rhythm-col" key={idx}>
                                    <span className="rhythm-count">{qtd > 0 ? qtd : ''}</span>
                                    <div
                                        className={`rhythm-bar ${isHoje ? 'today' : ''}`}
                                        style={{ height: `${altura}px` }}
                                    />
                                    <span className={`rhythm-day ${isHoje ? 'today' : ''}`}>{letra}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="card">
                    <span className="section-label">Taxa de execução</span>
                    <div className="donut-wrap">
                        <div
                            className="donut-ring"
                            style={{
                                background: `conic-gradient(var(--accent) ${taxaExecucao * 3.6}deg, #E5E0D8 0deg)`
                            }}
                        >
                            <div className="donut-inner">
                                <span className="donut-percent">{taxaExecucao}%</span>
                                <span className="donut-caption">EXECUTADO</span>
                            </div>
                        </div>
                        <span className="kpi-sub">
                            {totalExecutado} de {doMes.length} planejadas
                        </span>
                    </div>
                </div>

                <div className="card-dark">
                    <span className="section-label">Kits de Onboarding</span>
                    <div className="dark-metric">{carregando ? '—' : kits.length}</div>
                    <span className="dark-sub">
                        {itensEstoque.length} itens cadastrados no estoque
                    </span>

                    <hr className="dark-divider" />

                    <span className="section-label">
                        {itensBaixoEstoque.length > 0 ? 'Atenção ao estoque' : 'Status do estoque'}
                    </span>
                    <div className="dark-alert-title">
                        {itensBaixoEstoque.length > 0
                            ? `${itensBaixoEstoque.length} item(ns) com estoque baixo`
                            : 'Todos os itens abastecidos'}
                    </div>
                    <Link to="/kits" className="dark-link">
                        Gerenciar kits →
                    </Link>
                </div>
            </section>

            <section className="bottom-grid">
                <div className="card">
                    <div className="card-header">
                        <span className="section-label">Fila das próximas publicações</span>
                        <Link to="/calendario" className="card-link">Calendário →</Link>
                    </div>

                    {proximas.length === 0 ? (
                        <p className="empty-state">Nenhuma publicação pendente na fila.</p>
                    ) : (
                        <div className="queue-list">
                            {proximas.map((pub) => {
                                const d = getDataItem(pub);
                                const dataStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                                const horaStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

                                return (
                                    <div className="queue-item" key={pub.id}>
                                        <div className="queue-left">
                                            <span className="queue-date">{dataStr} · {horaStr}</span>
                                            <div>
                                                <div className="queue-title">{pub.titulo}</div>
                                                <div className="queue-meta">
                                                    {pub.canal || 'Canal'} {pub.formato ? `/ ${pub.formato}` : ''}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="badge">{pub.status || 'PLANEJADO'}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="card">
                    <div className="card-header">
                        <span className="section-label">Atividade recente</span>
                        <Link to="/relatorios" className="card-link">Relatórios →</Link>
                    </div>

                    {recentes.length === 0 ? (
                        <p className="empty-state">Nenhuma publicação concluída ainda.</p>
                    ) : (
                        <div className="queue-list">
                            {recentes.map((pub) => {
                                const d = getDataItem(pub);
                                const dataStr = d.toLocaleDateString('pt-BR');

                                return (
                                    <div className="queue-item" key={pub.id}>
                                        <div>
                                            <div className="queue-title">{pub.titulo}</div>
                                            <div className="queue-meta">
                                                {pub.canal || 'Canal'} · {dataStr}
                                            </div>
                                        </div>
                                        <span
                                            className={`badge ${(pub.status || '').toUpperCase().includes('ATRASO') ? 'badge-danger' : ''
                                                }`}
                                        >
                                            {(pub.status || '').toUpperCase().includes('ATRASO') ? 'Com atraso' : 'No prazo'}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}