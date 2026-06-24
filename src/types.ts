export type PlanoTipo = 'semanal' | 'mensal';
export type StatusPagamento = 'pago' | 'pendente';

export interface Cliente {
  id: string;
  nome: string;
  telefone?: string;
  plano: PlanoTipo;
  dataInicio: string;
  dataUltimoPagamento: string;
  proximoVencimento: string;
  statusPagamento: StatusPagamento;
}

export interface Pagamento {
  id: string;
  clienteId: string;
  dataPagamento: string;
  plano: PlanoTipo;
  valor: number;
}
