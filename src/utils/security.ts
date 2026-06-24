import type { Cliente, Pagamento } from '../types';

// Interfaces de validação de backup
interface SchemaBackup {
  clientes: any[];
  pagamentos: any[];
}

/**
 * Valida a estrutura e os dados antes de importá-los para o localStorage
 */
export function validarBackup(dado: any): SchemaBackup {
  if (!dado || typeof dado !== 'object') {
    throw new Error('Formato de backup inválido. O arquivo deve ser um JSON válido.');
  }

  const { clientes, pagamentos } = dado;

  if (!Array.isArray(clientes)) {
    throw new Error('A seção de clientes do backup deve ser uma lista válida.');
  }

  if (!Array.isArray(pagamentos)) {
    throw new Error('A seção de pagamentos do backup deve ser uma lista válida.');
  }

  // Validar e higienizar cada cliente
  const clientesValidados: Cliente[] = clientes.map((c: any, index: number) => {
    if (!c.id || typeof c.id !== 'string') {
      throw new Error(`Cliente no índice ${index} possui ID inválido ou ausente.`);
    }
    if (!c.nome || typeof c.nome !== 'string') {
      throw new Error(`Cliente "${c.nome || index}" possui nome inválido.`);
    }
    if (c.telefone && typeof c.telefone !== 'string') {
      throw new Error(`Cliente "${c.nome}" possui telefone inválido.`);
    }
    if (c.plano !== 'semanal' && c.plano !== 'mensal') {
      throw new Error(`Cliente "${c.nome}" possui plano inválido. Esperado "semanal" ou "mensal".`);
    }
    if (!c.dataInicio || typeof c.dataInicio !== 'string') {
      throw new Error(`Cliente "${c.nome}" possui data de início inválida.`);
    }
    if (!c.dataUltimoPagamento || typeof c.dataUltimoPagamento !== 'string') {
      throw new Error(`Cliente "${c.nome}" possui data do último pagamento inválida.`);
    }
    if (!c.proximoVencimento || typeof c.proximoVencimento !== 'string') {
      throw new Error(`Cliente "${c.nome}" possui próxima data de vencimento inválida.`);
    }
    if (c.statusPagamento !== 'pago' && c.statusPagamento !== 'pendente') {
      throw new Error(`Cliente "${c.nome}" possui status de pagamento inválido.`);
    }

    // Retorna dados devidamente higienizados e tipados (prevenindo injeção de propriedades extras indesejadas)
    return {
      id: String(c.id).trim(),
      nome: String(c.nome).trim().substring(0, 100),
      telefone: c.telefone ? String(c.telefone).trim().substring(0, 30) : undefined,
      plano: c.plano as 'semanal' | 'mensal',
      dataInicio: String(c.dataInicio),
      dataUltimoPagamento: String(c.dataUltimoPagamento),
      proximoVencimento: String(c.proximoVencimento),
      statusPagamento: c.statusPagamento as 'pago' | 'pendente',
    };
  });

  // Validar e higienizar cada pagamento
  const pagamentosValidados: Pagamento[] = pagamentos.map((p: any, index: number) => {
    if (!p.id || typeof p.id !== 'string') {
      throw new Error(`Pagamento no índice ${index} possui ID inválido ou ausente.`);
    }
    if (!p.clienteId || typeof p.clienteId !== 'string') {
      throw new Error(`Pagamento no índice ${index} possui ID de cliente associado inválido.`);
    }
    if (!p.dataPagamento || typeof p.dataPagamento !== 'string') {
      throw new Error(`Pagamento no índice ${index} possui data de pagamento inválida.`);
    }
    if (p.plano !== 'semanal' && p.plano !== 'mensal') {
      throw new Error(`Pagamento no índice ${index} possui tipo de plano inválido.`);
    }
    if (typeof p.valor !== 'number' || Number.isNaN(p.valor)) {
      throw new Error(`Pagamento no índice ${index} possui valor financeiro inválido.`);
    }

    return {
      id: String(p.id).trim(),
      clienteId: String(p.clienteId).trim(),
      dataPagamento: String(p.dataPagamento),
      plano: p.plano as 'semanal' | 'mensal',
      valor: Number(p.valor),
    };
  });

  return {
    clientes: clientesValidados,
    pagamentos: pagamentosValidados,
  };
}
