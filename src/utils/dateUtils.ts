import { addDays, differenceInDays, parseISO, format, isValid } from 'date-fns';
import type { Cliente, PlanoTipo } from '../types';

export const PLANOS = {
  semanal: {
    nome: 'Semanal',
    valor: 20.0,
    diasDuracao: 7,
  },
  mensal: {
    nome: 'Mensal',
    valor: 80.0,
    diasDuracao: 30,
  },
};

/**
 * Calcula a data de vencimento com base na data de pagamento e no tipo de plano
 */
export function calcularVencimento(dataPagamento: string, plano: PlanoTipo): string {
  const data = parseISO(dataPagamento);
  if (!isValid(data)) {
    return format(new Date(), 'yyyy-MM-dd');
  }
  const dias = PLANOS[plano].diasDuracao;
  const proximoVencimento = addDays(data, dias);
  return format(proximoVencimento, 'yyyy-MM-dd');
}

/**
 * Retorna o status visual do aluno baseado na data de vencimento e status do pagamento
 */
export type StatusVisual = 'em_dia' | 'proximo' | 'hoje' | 'vencido';

export function obterStatusVisual(cliente: Cliente): StatusVisual {
  if (cliente.statusPagamento === 'pendente') {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const vencimento = parseISO(cliente.proximoVencimento);
    vencimento.setHours(0, 0, 0, 0);

    const diferencaDias = differenceInDays(vencimento, hoje);

    if (diferencaDias < 0) {
      return 'vencido';
    } else if (diferencaDias === 0) {
      return 'hoje';
    } else if (diferencaDias <= 2) {
      return 'proximo';
    }
  }
  return 'em_dia';
}

/**
 * Formata moeda BRL
 */
export function formatarBRL(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
}

/**
 * Formata data ISO para PT-BR
 */
export function formatarDataPT(dataIso: string): string {
  try {
    const date = parseISO(dataIso);
    if (!isValid(date)) return '';
    return format(date, 'dd/MM/yyyy');
  } catch {
    return '';
  }
}
