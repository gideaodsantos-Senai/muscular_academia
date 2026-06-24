import React, { useState, useEffect } from 'react';
import { 
  Users, 
  DollarSign, 
  UserPlus, 
  Search, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  History, 
  Download, 
  Upload, 
  X, 
  Phone,
  AlertTriangle,
  FileSpreadsheet
} from 'lucide-react';
import confetti from 'canvas-confetti';

import type { Cliente, Pagamento, PlanoTipo, StatusPagamento } from './types';
import { 
  calcularVencimento, 
  obterStatusVisual, 
  formatarBRL, 
  formatarDataPT, 
  PLANOS, 
} from './utils/dateUtils';
import type { StatusVisual } from './utils/dateUtils';
import { validarBackup } from './utils/security';


const STORAGE_CLIENTES = 'academia_clientes';
const STORAGE_PAGAMENTOS = 'academia_pagamentos';

export default function App() {
  // --- Estados Principais ---
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([]);
  
  // --- Filtros, Busca e Ordenação ---
  const [busca, setBusca] = useState('');
  const [ordenarPor, setOrdenarPor] = useState<'nome' | 'vencimento' | 'status' | 'plano'>('vencimento');
  const [direcaoOrdem, setDirecaoOrdem] = useState<'asc' | 'desc'>('asc');

  // --- Modais ---
  const [modalAberto, setModalAberto] = useState<'cadastrar' | 'editar' | 'detalhes' | 'excluir' | null>(null);
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null);

  // --- Estados do Formulário ---
  const [formNome, setFormNome] = useState('');
  const [formTelefone, setFormTelefone] = useState('');
  const [formPlano, setFormPlano] = useState<PlanoTipo>('mensal');
  const [formDataInicio, setFormDataInicio] = useState(new Date().toISOString().split('T')[0]);
  const [formStatusPagamento, setFormStatusPagamento] = useState<StatusPagamento>('pago');

  // --- Feedbacks / Toasts ---
  const [toast, setToast] = useState<{ mensagem: string; tipo: 'sucesso' | 'erro' } | null>(null);

  // --- Efeitos e Inicialização ---
  useEffect(() => {
    const clientesLocais = localStorage.getItem(STORAGE_CLIENTES);
    const pagamentosLocais = localStorage.getItem(STORAGE_PAGAMENTOS);

    if (clientesLocais) {
      try {
        setClientes(JSON.parse(clientesLocais));
      } catch (e) {
        exibirToast('Erro ao ler clientes do armazenamento local.', 'erro');
      }
    }
    if (pagamentosLocais) {
      try {
        setPagamentos(JSON.parse(pagamentosLocais));
      } catch (e) {
        exibirToast('Erro ao ler pagamentos do armazenamento local.', 'erro');
      }
    }
  }, []);

  const exibirToast = (mensagem: string, tipo: 'sucesso' | 'erro') => {
    setToast({ mensagem, tipo });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const salvarDados = (novosClientes: Cliente[], novosPagamentos: Pagamento[]) => {
    localStorage.setItem(STORAGE_CLIENTES, JSON.stringify(novosClientes));
    localStorage.setItem(STORAGE_PAGAMENTOS, JSON.stringify(novosPagamentos));
    setClientes(novosClientes);
    setPagamentos(novosPagamentos);
  };

  // --- Ações do CRUD ---

  // Abrir modal de cadastro
  const handleAbrirCadastrar = () => {
    setFormNome('');
    setFormTelefone('');
    setFormPlano('mensal');
    setFormDataInicio(new Date().toISOString().split('T')[0]);
    setFormStatusPagamento('pago');
    setModalAberto('cadastrar');
  };

  // Cadastrar Aluno
  const handleCadastrar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim()) {
      exibirToast('O nome completo é obrigatório.', 'erro');
      return;
    }

    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
    const dataUltimoPagamento = formStatusPagamento === 'pago' ? formDataInicio : '';
    const proximoVencimento = formStatusPagamento === 'pago' 
      ? calcularVencimento(formDataInicio, formPlano)
      : formDataInicio; // Se pendente, vence na data de início

    const novoCliente: Cliente = {
      id,
      nome: formNome.trim(),
      telefone: formTelefone.trim() || undefined,
      plano: formPlano,
      dataInicio: formDataInicio,
      dataUltimoPagamento,
      proximoVencimento,
      statusPagamento: formStatusPagamento,
    };

    const novosClientes = [...clientes, novoCliente];
    const novosPagamentos = [...pagamentos];

    if (formStatusPagamento === 'pago') {
      const novoPagamento: Pagamento = {
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
        clienteId: id,
        dataPagamento: formDataInicio,
        plano: formPlano,
        valor: PLANOS[formPlano].valor,
      };
      novosPagamentos.push(novoPagamento);
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.8 } });
    }

    salvarDados(novosClientes, novosPagamentos);
    setModalAberto(null);
    exibirToast('Aluno cadastrado com sucesso!', 'sucesso');
  };

  // Abrir modal de edição
  const handleAbrirEditar = (cliente: Cliente) => {
    setClienteSelecionado(cliente);
    setFormNome(cliente.nome);
    setFormTelefone(cliente.telefone || '');
    setFormPlano(cliente.plano);
    setModalAberto('editar');
  };

  // Editar Aluno
  const handleEditar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteSelecionado) return;
    if (!formNome.trim()) {
      exibirToast('O nome completo é obrigatório.', 'erro');
      return;
    }

    const novosClientes = clientes.map(c => {
      if (c.id === clienteSelecionado.id) {
        return {
          ...c,
          nome: formNome.trim(),
          telefone: formTelefone.trim() || undefined,
          plano: formPlano,
        };
      }
      return c;
    });

    salvarDados(novosClientes, pagamentos);
    setModalAberto(null);
    exibirToast('Cadastro do aluno atualizado com sucesso!', 'sucesso');
  };

  // Marcar como Pago (RF03)
  const handleMarcarComoPago = (cliente: Cliente) => {
    const hojeIso = new Date().toISOString().split('T')[0];
    const novaDataVencimento = calcularVencimento(hojeIso, cliente.plano);

    const novosClientes = clientes.map(c => {
      if (c.id === cliente.id) {
        return {
          ...c,
          statusPagamento: 'pago' as const,
          dataUltimoPagamento: hojeIso,
          proximoVencimento: novaDataVencimento,
        };
      }
      return c;
    });

    const novoPagamento: Pagamento = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      clienteId: cliente.id,
      dataPagamento: hojeIso,
      plano: cliente.plano,
      valor: PLANOS[cliente.plano].valor,
    };

    const novosPagamentos = [...pagamentos, novoPagamento];

    salvarDados(novosClientes, novosPagamentos);
    
    // Atualiza estado do selecionado se modal detalhes estiver aberto
    if (clienteSelecionado?.id === cliente.id) {
      setClienteSelecionado({
        ...clienteSelecionado,
        statusPagamento: 'pago',
        dataUltimoPagamento: hojeIso,
        proximoVencimento: novaDataVencimento,
      });
    }

    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.8 }
    });
    exibirToast(`Pagamento registrado para ${cliente.nome}!`, 'sucesso');
  };

  // Estornar Pagamento / Alterar para Pendente
  const handleMarcarComoPendente = (cliente: Cliente) => {
    const pagamentosDoCliente = pagamentos.filter(p => p.clienteId === cliente.id);
    let novosPagamentos = [...pagamentos];
    let dataUltimoPagamento = '';
    let proximoVencimento = cliente.dataInicio;

    if (pagamentosDoCliente.length > 0) {
      const pagamentosOrdenados = [...pagamentosDoCliente].sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento));
      const ultimoPag = pagamentosOrdenados[0];

      novosPagamentos = pagamentos.filter(p => p.id !== ultimoPag.id);

      if (pagamentosOrdenados.length > 1) {
        const pagAnterior = pagamentosOrdenados[1];
        dataUltimoPagamento = pagAnterior.dataPagamento;
        proximoVencimento = calcularVencimento(pagAnterior.dataPagamento, pagAnterior.plano);
      }
    }

    const novosClientes = clientes.map(c => {
      if (c.id === cliente.id) {
        return {
          ...c,
          statusPagamento: 'pendente' as const,
          dataUltimoPagamento,
          proximoVencimento,
        };
      }
      return c;
    });

    salvarDados(novosClientes, novosPagamentos);

    if (clienteSelecionado?.id === cliente.id) {
      setClienteSelecionado({
        ...clienteSelecionado,
        statusPagamento: 'pendente',
        dataUltimoPagamento,
        proximoVencimento,
      });
    }

    exibirToast(`Pagamento de ${cliente.nome} estornado com sucesso!`, 'sucesso');
  };


  // Abrir confirmação de exclusão
  const handleAbrirExcluir = (cliente: Cliente) => {
    setClienteSelecionado(cliente);
    setModalAberto('excluir');
  };

  // Confirmar Exclusão (RF06)
  const handleConfirmarExclusao = () => {
    if (!clienteSelecionado) return;

    const novosClientes = clientes.filter(c => c.id !== clienteSelecionado.id);
    const novosPagamentos = pagamentos.filter(p => p.clienteId !== clienteSelecionado.id);

    salvarDados(novosClientes, novosPagamentos);
    setModalAberto(null);
    setClienteSelecionado(null);
    exibirToast('Aluno e histórico removidos com sucesso!', 'sucesso');
  };

  // Ver Detalhes (Histórico)
  const handleVerDetalhes = (cliente: Cliente) => {
    setClienteSelecionado(cliente);
    setModalAberto('detalhes');
  };

  // --- Backup e Restauração (RF10) ---

  const handleExportarDados = () => {
    try {
      const backup = {
        clientes,
        pagamentos
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `academia-backup-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
      exibirToast('Backup gerado e baixado com sucesso!', 'sucesso');
    } catch (e) {
      exibirToast('Erro ao exportar dados.', 'erro');
    }
  };

  const handleImportarDados = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const conteudo = JSON.parse(event.target?.result as string);
        const dadosValidados = validarBackup(conteudo);
        
        salvarDados(dadosValidados.clientes, dadosValidados.pagamentos);
        exibirToast('Backup importado e validado com sucesso!', 'sucesso');
      } catch (err: any) {
        exibirToast(err.message || 'Erro ao ler ou validar o arquivo de backup.', 'erro');
      }
    };
    reader.readAsText(file);
    // Limpar input para permitir nova importação do mesmo arquivo
    e.target.value = '';
  };

  // --- Lógica de Dashboard (RF07) ---
  const totalAlunosAtivos = clientes.length;

  const pagamentosDoMes = pagamentos.filter(p => {
    const dataPag = new Date(p.dataPagamento);
    const agora = new Date();
    return dataPag.getMonth() === agora.getMonth() && dataPag.getFullYear() === agora.getFullYear();
  });

  const totalPagamentosRecebidosMes = pagamentosDoMes.length;
  const totalValorRecebidoMes = pagamentosDoMes.reduce((acc, curr) => acc + curr.valor, 0);

  const totalPendentes = clientes.filter(c => c.statusPagamento === 'pendente').length;

  const totalVencidos = clientes.filter(c => {
    return c.statusPagamento === 'pendente' && obterStatusVisual(c) === 'vencido';
  }).length;

  // --- Filtro e Ordenação dos Alunos (RF08 e RF09) ---
  const alunosFiltradosEOrdenados = clientes
    .filter(c => {
      const termo = busca.toLowerCase().trim();
      return c.nome.toLowerCase().includes(termo) || (c.telefone && c.telefone.includes(termo));
    })
    .sort((a, b) => {
      let comparacao = 0;
      if (ordenarPor === 'nome') {
        comparacao = a.nome.localeCompare(b.nome);
      } else if (ordenarPor === 'vencimento') {
        comparacao = a.proximoVencimento.localeCompare(b.proximoVencimento);
      } else if (ordenarPor === 'status') {
        comparacao = a.statusPagamento.localeCompare(b.statusPagamento);
      } else if (ordenarPor === 'plano') {
        comparacao = a.plano.localeCompare(b.plano);
      }
      return direcaoOrdem === 'asc' ? comparacao : -comparacao;
    });

  const alternarOrdem = (campo: 'nome' | 'vencimento' | 'status' | 'plano') => {
    if (ordenarPor === campo) {
      setDirecaoOrdem(direcaoOrdem === 'asc' ? 'desc' : 'asc');
    } else {
      setOrdenarPor(campo);
      setDirecaoOrdem('asc');
    }
  };

  // Cores do Status Visual (RF02)
  const getStatusBadgeClass = (status: StatusVisual) => {
    switch (status) {
      case 'em_dia':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30';
      case 'proximo':
        return 'bg-amber-500/10 text-amber-400 border border-amber-500/30';
      case 'hoje':
        return 'bg-orange-500/10 text-orange-400 border border-orange-500/30';
      case 'vencido':
        return 'bg-red-500/10 text-red-400 border border-red-500/30';
      default:
        return 'bg-gray-500/10 text-gray-400 border border-gray-500/30';
    }
  };

  const getStatusLabel = (status: StatusVisual, statusOriginal: StatusPagamento) => {
    if (statusOriginal === 'pago') return 'Pago';
    switch (status) {
      case 'em_dia': return 'Em dia';
      case 'proximo': return 'Próximo do vencimento';
      case 'hoje': return 'Vence hoje';
      case 'vencido': return 'Vencido';
    }
  };

  return (
    <div className="min-h-screen bg-[#080d19] text-gray-100 flex flex-col antialiased">
      {/* Header Premium */}
      <header className="border-b border-gray-800 bg-[#0b1329]/80 backdrop-blur sticky top-0 z-10 px-4 py-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 p-2.5 rounded-xl shadow-lg shadow-emerald-500/20">
              <Users className="h-6 w-6 text-gray-950" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white m-0 leading-none">Muscular Academia</h1>
              <p className="text-xs text-gray-400 mt-1">Painel Administrativo da Academia</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button 
              onClick={handleExportarDados}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar
            </button>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 transition cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Importar
              <input 
                type="file" 
                accept=".json" 
                onChange={handleImportarDados} 
                className="hidden" 
              />
            </label>

            <button 
              onClick={handleAbrirCadastrar}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg bg-emerald-500 hover:bg-emerald-400 text-gray-950 transition shadow-lg shadow-emerald-500/10"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Novo Aluno
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:px-6 space-y-6">
        {/* Dashboard Grid (RF07) */}
        <section className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-[#0b1329]/50 border border-gray-800/80 p-4 rounded-xl flex flex-col justify-between hover:border-gray-700 transition duration-300">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-xs font-medium">Alunos Ativos</span>
              <Users className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold mt-2 text-white">{totalAlunosAtivos}</p>
          </div>

          <div className="bg-[#0b1329]/50 border border-gray-800/80 p-4 rounded-xl flex flex-col justify-between hover:border-gray-700 transition duration-300">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-xs font-medium">Recebidos no Mês</span>
              <CheckCircle className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold mt-2 text-white">{totalPagamentosRecebidosMes}</p>
          </div>

          <div className="bg-[#0b1329]/50 border border-gray-800/80 p-4 rounded-xl flex flex-col justify-between hover:border-gray-700 transition duration-300">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-xs font-medium">Faturamento Mês</span>
              <DollarSign className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold mt-2 text-white">{formatarBRL(totalValorRecebidoMes)}</p>
          </div>

          <div className="bg-[#0b1329]/50 border border-gray-800/80 p-4 rounded-xl flex flex-col justify-between hover:border-gray-700 transition duration-300">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-xs font-medium">Pendentes</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold mt-2 text-white">{totalPendentes}</p>
          </div>

          <div className="bg-[#0b1329]/50 border border-gray-800/80 p-4 rounded-xl flex flex-col justify-between col-span-2 md:col-span-1 hover:border-gray-700 transition duration-300">
            <div className="flex items-center justify-between text-gray-400">
              <span className="text-xs font-medium">Vencidos</span>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            <p className="text-2xl font-bold mt-2 text-white">{totalVencidos}</p>
          </div>
        </section>

        {/* Barra de Pesquisa e Filtros (RF08 e RF09) */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-[#0b1329]/40 border border-gray-800/60 p-4 rounded-xl">
          <div className="relative w-full sm:max-w-md">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
              <Search className="h-4 w-4" />
            </span>
            <input 
              type="text"
              placeholder="Buscar aluno por nome ou telefone..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500/80 focus:ring-1 focus:ring-emerald-500/80 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-gray-500 outline-none transition"
            />
            {busca && (
              <button 
                onClick={() => setBusca('')}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Ordenação Dropdown / Controles em tela menor */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
            <span className="text-gray-400">Ordenar por:</span>
            <div className="flex bg-[#080d19] border border-gray-800 rounded-lg p-0.5">
              <button 
                onClick={() => alternarOrdem('vencimento')}
                className={`px-3 py-1 rounded-md transition ${ordenarPor === 'vencimento' ? 'bg-emerald-500 text-gray-950 font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                Vencimento
              </button>
              <button 
                onClick={() => alternarOrdem('nome')}
                className={`px-3 py-1 rounded-md transition ${ordenarPor === 'nome' ? 'bg-emerald-500 text-gray-950 font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                Nome
              </button>
              <button 
                onClick={() => alternarOrdem('status')}
                className={`px-3 py-1 rounded-md transition ${ordenarPor === 'status' ? 'bg-emerald-500 text-gray-950 font-bold' : 'text-gray-400 hover:text-white'}`}
              >
                Status
              </button>
            </div>
          </div>
        </div>

        {/* Tabela / Cards de Alunos */}
        <div className="bg-[#0b1329]/30 border border-gray-850 rounded-xl overflow-hidden">
          {alunosFiltradosEOrdenados.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <Users className="h-12 w-12 mx-auto text-gray-750 mb-3" />
              <p className="text-sm">Nenhum aluno encontrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-400 text-xs font-semibold uppercase tracking-wider bg-[#0b1329]/60">
                    <th className="py-4 px-6">Aluno</th>
                    <th className="py-4 px-4">Plano</th>
                    <th className="py-4 px-4 text-center">Status</th>
                    <th className="py-4 px-4">Último Pagamento</th>
                    <th className="py-4 px-4">Próximo Vencimento</th>
                    <th className="py-4 px-6 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60 text-sm">
                  {alunosFiltradosEOrdenados.map((aluno) => {
                    const statusVisual = obterStatusVisual(aluno);
                    return (
                      <tr 
                        key={aluno.id}
                        className="hover:bg-[#0b1329]/40 transition duration-150 group"
                      >
                        <td className="py-3.5 px-6">
                          <div className="font-semibold text-white">{aluno.nome}</div>
                          {aluno.telefone ? (
                            <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <Phone className="h-3 w-3" />
                              {aluno.telefone}
                            </div>
                          ) : (
                            <span className="text-xs text-gray-600">Sem telefone</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-gray-300">
                            {PLANOS[aluno.plano].nome}
                          </span>
                          <span className="text-xs text-gray-500 block">
                            {formatarBRL(PLANOS[aluno.plano].valor)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getStatusBadgeClass(statusVisual)}`}>
                            {getStatusLabel(statusVisual, aluno.statusPagamento)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-300">
                          {aluno.dataUltimoPagamento ? formatarDataPT(aluno.dataUltimoPagamento) : '-'}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-300">
                          {formatarDataPT(aluno.proximoVencimento)}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {aluno.statusPagamento === 'pendente' && (
                              <button 
                                onClick={() => handleMarcarComoPago(aluno)}
                                className="px-2.5 py-1 text-xs font-bold text-gray-950 bg-emerald-500 hover:bg-emerald-400 rounded transition"
                                title="Marcar como Pago"
                              >
                                Pagar
                              </button>
                            )}
                            {aluno.statusPagamento === 'pago' && (
                              <button 
                                onClick={() => handleMarcarComoPendente(aluno)}
                                className="px-2.5 py-1 text-xs font-semibold text-rose-400 hover:text-rose-300 border border-rose-500/30 hover:bg-rose-500/10 rounded transition"
                                title="Estornar pagamento (marcar como pendente)"
                              >
                                Estornar
                              </button>
                            )}

                            <button 
                              onClick={() => handleVerDetalhes(aluno)}
                              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition"
                              title="Histórico de Pagamentos"
                            >
                              <History className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleAbrirEditar(aluno)}
                              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition"
                              title="Editar"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleAbrirExcluir(aluno)}
                              className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition"
                              title="Excluir"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* --- Modal: Novo Aluno --- */}
      {modalAberto === 'cadastrar' && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#0b1329] border border-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <h2 className="text-lg font-bold text-white m-0">Cadastrar Novo Aluno</h2>
              <button onClick={() => setModalAberto(null)} className="text-gray-400 hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCadastrar} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Nome Completo <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  placeholder="Ex: Carlos Silva"
                  className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Telefone (opcional)
                </label>
                <input 
                  type="text" 
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(e.target.value)}
                  placeholder="Ex: (11) 98888-7777"
                  className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                    Plano
                  </label>
                  <select 
                    value={formPlano}
                    onChange={(e) => setFormPlano(e.target.value as PlanoTipo)}
                    className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                  >
                    <option value="semanal">Semanal (R$ 20,00)</option>
                    <option value="mensal">Mensal (R$ 80,00)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                    Data de Início
                  </label>
                  <input 
                    type="date" 
                    value={formDataInicio}
                    onChange={(e) => setFormDataInicio(e.target.value)}
                    className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Status Inicial
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormStatusPagamento('pago')}
                    className={`py-2 text-sm font-semibold rounded-lg border transition ${formStatusPagamento === 'pago' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500' : 'bg-transparent text-gray-400 border-gray-800 hover:border-gray-700'}`}
                  >
                    Pago
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormStatusPagamento('pendente')}
                    className={`py-2 text-sm font-semibold rounded-lg border transition ${formStatusPagamento === 'pendente' ? 'bg-amber-500/10 text-amber-400 border-amber-500' : 'bg-transparent text-gray-400 border-gray-800 hover:border-gray-700'}`}
                  >
                    Pendente
                  </button>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setModalAberto(null)}
                  className="px-4 py-2 text-sm font-semibold text-gray-400 hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold text-gray-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition"
                >
                  Salvar Aluno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- Modal: Editar Aluno --- */}
      {modalAberto === 'editar' && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b1329] border border-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <h2 className="text-lg font-bold text-white m-0">Editar Aluno</h2>
              <button onClick={() => setModalAberto(null)} className="text-gray-400 hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleEditar} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Nome Completo
                </label>
                <input 
                  type="text" 
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Telefone (opcional)
                </label>
                <input 
                  type="text" 
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(e.target.value)}
                  className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-gray-400 mb-1.5">
                  Plano
                </label>
                <select 
                  value={formPlano}
                  onChange={(e) => setFormPlano(e.target.value as PlanoTipo)}
                  className="w-full bg-[#080d19] border border-gray-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-lg px-3 py-2 text-sm text-white outline-none transition"
                >
                  <option value="semanal">Semanal (R$ 20,00)</option>
                  <option value="mensal">Mensal (R$ 80,00)</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setModalAberto(null)}
                  className="px-4 py-2 text-sm font-semibold text-gray-400 hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold text-gray-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- Modal: Detalhes & Histórico de Pagamentos --- */}
      {modalAberto === 'detalhes' && clienteSelecionado && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b1329] border border-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-800 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-white m-0">{clienteSelecionado.nome}</h2>
                <p className="text-xs text-gray-400 mt-1">{clienteSelecionado.telefone || 'Sem telefone registrado'}</p>
              </div>
              <button onClick={() => setModalAberto(null)} className="text-gray-400 hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Resumo Rápido */}
              <div className="grid grid-cols-2 gap-4 bg-[#080d19] p-4 rounded-xl border border-gray-800/80">
                <div>
                  <span className="text-xs text-gray-500 uppercase block font-semibold">Plano Atual</span>
                  <span className="text-sm font-medium text-white">
                    {PLANOS[clienteSelecionado.plano].nome} ({formatarBRL(PLANOS[clienteSelecionado.plano].valor)})
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase block font-semibold">Vencimento</span>
                  <span className="text-sm font-medium text-white">
                    {formatarDataPT(clienteSelecionado.proximoVencimento)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase block font-semibold">Último Pagamento</span>
                  <span className="text-sm font-medium text-white">
                    {clienteSelecionado.dataUltimoPagamento ? formatarDataPT(clienteSelecionado.dataUltimoPagamento) : 'Nenhum'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-500 uppercase block font-semibold">Status de Pagamento</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold mt-0.5 ${getStatusBadgeClass(obterStatusVisual(clienteSelecionado))}`}>
                    {getStatusLabel(obterStatusVisual(clienteSelecionado), clienteSelecionado.statusPagamento)}
                  </span>
                </div>
              </div>

              {/* Botão de Pagar se estiver pendente */}
              {clienteSelecionado.statusPagamento === 'pendente' && (
                <button
                  onClick={() => handleMarcarComoPago(clienteSelecionado)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold rounded-xl transition shadow-lg shadow-emerald-500/10"
                >
                  <CheckCircle className="h-5 w-5" />
                  Registrar Novo Pagamento
                </button>
              )}

              {/* Botão de Estornar se estiver pago */}
              {clienteSelecionado.statusPagamento === 'pago' && (
                <button
                  onClick={() => handleMarcarComoPendente(clienteSelecionado)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold rounded-xl transition shadow-lg shadow-rose-500/5"
                >
                  <AlertTriangle className="h-5 w-5 text-rose-400" />
                  Estornar Pagamento (Mudar para Pendente)
                </button>
              )}


              {/* Tabela do Histórico */}
              <div>
                <h3 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-3 flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                  Histórico de Pagamentos
                </h3>
                <div className="max-h-48 overflow-y-auto border border-gray-800 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-800 bg-gray-900/50 text-gray-400 font-semibold uppercase">
                        <th className="py-2.5 px-4">Data</th>
                        <th className="py-2.5 px-4">Plano</th>
                        <th className="py-2.5 px-4 text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/50">
                      {pagamentos
                        .filter(p => p.clienteId === clienteSelecionado.id)
                        .sort((a, b) => b.dataPagamento.localeCompare(a.dataPagamento))
                        .map(pag => (
                          <tr key={pag.id} className="hover:bg-gray-800/30">
                            <td className="py-2 px-4 text-gray-300">
                              {formatarDataPT(pag.dataPagamento)}
                            </td>
                            <td className="py-2 px-4 text-gray-400">
                              {PLANOS[pag.plano].nome}
                            </td>
                            <td className="py-2 px-4 text-right font-medium text-white">
                              {formatarBRL(pag.valor)}
                            </td>
                          </tr>
                        ))}
                      {pagamentos.filter(p => p.clienteId === clienteSelecionado.id).length === 0 && (
                        <tr>
                          <td colSpan={3} className="py-6 text-center text-gray-500">
                            Nenhum pagamento registrado no histórico.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- Modal: Confirmar Exclusão --- */}
      {modalAberto === 'excluir' && clienteSelecionado && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#0b1329] border border-gray-800 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Excluir Aluno?</h3>
              <p className="text-sm text-gray-400 leading-relaxed mb-6">
                Tem certeza que deseja excluir <strong>{clienteSelecionado.nome}</strong>? Isso também removerá todo o histórico de pagamentos associado a ele.
              </p>
              
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setModalAberto(null)}
                  className="px-4 py-2 text-sm font-semibold text-gray-400 hover:text-white transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmarExclusao}
                  className="px-5 py-2 text-sm font-bold bg-red-500 hover:bg-red-400 text-white rounded-lg transition"
                >
                  Excluir Aluno
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl transition duration-300 animate-slide-up bg-[#0b1329] border-gray-850">
          <div className={`w-2 h-2 rounded-full ${toast.tipo === 'sucesso' ? 'bg-emerald-500' : 'bg-red-500'}`} />
          <span className="text-xs font-semibold text-white">{toast.mensagem}</span>
        </div>
      )}
    </div>
  );
}
