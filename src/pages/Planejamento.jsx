import { useEffect, useState } from 'react';
import api from '../services/api';
import './Planejamento.css';

const STATUS_LABEL = {
    RASCUNHO: 'Rascunho',
    AGUARDANDO: 'Aguardando',
    EM_PRODUCAO: 'Em produção',
    PUBLICADO_NO_PRAZO: 'Entregue no prazo',
    PUBLICADO_COM_ATRASO: 'Com atraso',
    NAO_PUBLICADO: 'Não publicado'
};

export default function Planejamento({ onNovoPlanejamento, refreshKey }) {
    const [publicacoes, setPublicacoes] = useState([]);
    const [carregando, setCarregando] = useState(true);

    const [aba, setAba] = useState('TODOS');
    const [filtroCanal, setFiltroCanal] = useState('TODOS');

    const [pubSelecionada, setPubSelecionada] = useState(null);
    const [dataReal, setDataReal] = useState('');
    const [horaReal, setHoraReal] = useState('');
    const [linkPublicacao, setLinkPublicacao] = useState('');
    const [urlImagem, setUrlImagem] = useState('');
    const [salvando, setSalvando] = useState(false);

    async function carregar() {
        setCarregando(true);
        try {
            const { data } = await api.get('/publicacoes');
            setPublicacoes(data || []);
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregar();
    }, [refreshKey]);

    function abrirModalPublicar(pub) {
        const agora = new Date();
        const yyyy = agora.getFullYear();
        const mm = String(agora.getMonth() + 1).padStart(2, '0');
        const dd = String(agora.getDate()).padStart(2, '0');
        const hh = String(agora.getHours()).padStart(2, '0');
        const min = String(agora.getMinutes()).padStart(2, '0');

        setPubSelecionada(pub);
        setDataReal(`${yyyy}-${mm}-${dd}`);
        setHoraReal(`${hh}:${min}`);
        setLinkPublicacao(pub.linkPublicacao || '');
        setUrlImagem(pub.urlImagem || '');
    }

    function handleUploadImagem(e) {
        const arquivo = e.target.files?.[0];
        if (!arquivo) return;

        const leitor = new FileReader();
        leitor.onload = (evento) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const maxLargura = 800;
                const escala = Math.min(1, maxLargura / img.width);
                canvas.width = img.width * escala;
                canvas.height = img.height * escala;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const base64Leve = canvas.toDataURL('image/jpeg', 0.8);
                setUrlImagem(base64Leve);
            };
            img.src = evento.target.result;
        };
        leitor.readAsDataURL(arquivo);
    }

    async function confirmarPublicacao(e) {
        e.preventDefault();
        if (!pubSelecionada) return;
        setSalvando(true);

        try {
            const dataPublicacao = new Date(`${dataReal}T${horaReal || '12:00'}:00`).toISOString();

            await api.patch(`/publicacoes/${pubSelecionada.id}/publicar`, {
                dataPublicacao,
                linkPublicacao: linkPublicacao.trim() || null,
                urlImagem: urlImagem.trim() || null
            });

            setPubSelecionada(null);
            carregar();
        } finally {
            setSalvando(false);
        }
    }

    async function handleExcluir(id) {
        if (!window.confirm('Deseja excluir esta pauta?')) return;
        await api.delete(`/publicacoes/${id}`);
        carregar();
    }

    const filtradas = publicacoes.filter((pub) => {
        if (aba === 'PENDENTES' && ['PUBLICADO_NO_PRAZO', 'PUBLICADO_COM_ATRASO'].includes(pub.status)) {
            return false;
        }
        if (aba === 'PUBLICADOS' && !['PUBLICADO_NO_PRAZO', 'PUBLICADO_COM_ATRASO'].includes(pub.status)) {
            return false;
        }
        if (aba === 'ATRASADOS' && pub.status !== 'PUBLICADO_COM_ATRASO') {
            return false;
        }
        if (filtroCanal !== 'TODOS' && pub.canal !== filtroCanal) {
            return false;
        }
        return true;
    });

    const canais = ['TODOS', ...new Set(publicacoes.map((p) => p.canal).filter(Boolean))];

    return (
        <div>
            <div className="page-header">
                <div>
                    <span className="eyebrow">Mesa de Produção</span>
                    <h1 className="page-title">Planejamento</h1>
                </div>

                <button className="btn-primary" onClick={onNovoPlanejamento}>
                    + Novo Planejamento
                </button>
            </div>

            <div className="plan-tabs">
                {[
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'PENDENTES', label: 'Aguardando publicação' },
                    { id: 'PUBLICADOS', label: 'Publicados' },
                    { id: 'ATRASADOS', label: 'Atrasados' }
                ].map((item) => (
                    <button
                        key={item.id}
                        className={`plan-tab ${aba === item.id ? 'active' : ''}`}
                        onClick={() => setAba(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div className="plan-filters">
                <div className="plan-filter-group">
                    <div className="plan-filter-item">
                        <label className="modal-label">Canal</label>
                        <select
                            className="modal-select"
                            value={filtroCanal}
                            onChange={(e) => setFiltroCanal(e.target.value)}
                        >
                            {canais.map((c) => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <span className="plan-count">{filtradas.length} conteúdos</span>
            </div>

            {carregando ? (
                <p className="empty-state">Carregando pautas...</p>
            ) : filtradas.length === 0 ? (
                <p className="empty-state">Nenhum conteúdo encontrado para esse filtro.</p>
            ) : (
                <div className="plan-grid">
                    {filtradas.map((pub) => {
                        const d = new Date(pub.dataPlanejada);
                        const dataStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                        const horaStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                        const jaPostado = ['PUBLICADO_NO_PRAZO', 'PUBLICADO_COM_ATRASO'].includes(pub.status);

                        return (
                            <article className="plan-card" key={pub.id}>
                                <div>
                                    {jaPostado && pub.urlImagem && (
                                        <img src={pub.urlImagem} alt={pub.titulo} className="plan-thumb" />
                                    )}

                                    <div className="plan-body">
                                        <div className="plan-top-meta">
                                            <span className="plan-date">{dataStr} / {horaStr}</span>
                                            <span
                                                className={`badge ${pub.status === 'PUBLICADO_COM_ATRASO' ? 'badge-danger' : ''
                                                    }`}
                                            >
                                                {STATUS_LABEL[pub.status] || pub.status}
                                            </span>
                                        </div>

                                        <h3 className="plan-title">{pub.titulo}</h3>
                                        <div className="plan-channel">
                                            {pub.canal} / {pub.formato}
                                        </div>

                                        {pub.legenda && <p className="plan-legenda">{pub.legenda}</p>}
                                    </div>
                                </div>

                                <div className="plan-footer">
                                    {jaPostado && pub.linkPublicacao && (
                                        <a
                                            href={pub.linkPublicacao}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="plan-link"
                                        >
                                            Ver post →
                                        </a>
                                    )}

                                    <div className="plan-actions">
                                        {!jaPostado && (
                                            <button
                                                className="btn-primary"
                                                onClick={() => abrirModalPublicar(pub)}
                                            >
                                                Marcar postada
                                            </button>
                                        )}
                                        <button
                                            className="btn-outline"
                                            onClick={() => handleExcluir(pub.id)}
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {pubSelecionada && (
                <div className="modal-overlay" onClick={() => setPubSelecionada(null)}>
                    <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                        <button
                            className="modal-close"
                            type="button"
                            onClick={() => setPubSelecionada(null)}
                        >
                            ×
                        </button>

                        <span className="eyebrow">Registro de Publicação</span>
                        <h2 className="modal-title">{pubSelecionada.titulo}</h2>

                        <form onSubmit={confirmarPublicacao}>
                            <div className="modal-row">
                                <div className="modal-field">
                                    <label className="modal-label">Data em que foi publicada</label>
                                    <input
                                        type="date"
                                        className="modal-input"
                                        value={dataReal}
                                        onChange={(e) => setDataReal(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="modal-field">
                                    <label className="modal-label">Horário</label>
                                    <input
                                        type="time"
                                        className="modal-input"
                                        value={horaReal}
                                        onChange={(e) => setHoraReal(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="modal-field">
                                <label className="modal-label">Link da publicação</label>
                                <input
                                    type="url"
                                    className="modal-input"
                                    placeholder="https://instagram.com/p/..."
                                    value={linkPublicacao}
                                    onChange={(e) => setLinkPublicacao(e.target.value)}
                                />
                            </div>

                            <div className="modal-field">
                                <label className="modal-label">Arte / Imagem da publicação</label>

                                {urlImagem ? (
                                    <div className="upload-preview-wrap">
                                        <img src={urlImagem} alt="Prévia" className="upload-preview" />
                                        <button
                                            type="button"
                                            className="btn-outline upload-remove"
                                            onClick={() => setUrlImagem('')}
                                        >
                                            Remover imagem
                                        </button>
                                    </div>
                                ) : (
                                    <label className="upload-box">
                                        <span className="upload-title">+ Adicionar arte</span>
                                        <span className="upload-sub">Clique para escolher uma imagem do computador</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleUploadImagem}
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                )}
                            </div>

                            <div className="modal-actions">
                                <button type="submit" className="btn-primary" disabled={salvando}>
                                    {salvando ? 'Registrando...' : 'Confirmar publicação'}
                                </button>
                                <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={() => setPubSelecionada(null)}
                                >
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