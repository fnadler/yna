/* Bancos e instituições de pagamento com código de compensação (COMPE) mais
   usados por profissionais PJ. No produto, a lista completa vem da relação
   oficial de participantes do Banco Central (atualizada periodicamente);
   aqui fica um recorte fixo para o protótipo. */
export interface Banco { codigo: string; nome: string }

export const BANCOS: Banco[] = [
  { codigo: '001', nome: 'Banco do Brasil' },
  { codigo: '003', nome: 'Banco da Amazônia' },
  { codigo: '004', nome: 'Banco do Nordeste' },
  { codigo: '021', nome: 'Banestes' },
  { codigo: '033', nome: 'Santander' },
  { codigo: '037', nome: 'Banpará' },
  { codigo: '041', nome: 'Banrisul' },
  { codigo: '047', nome: 'Banese' },
  { codigo: '070', nome: 'BRB · Banco de Brasília' },
  { codigo: '077', nome: 'Banco Inter' },
  { codigo: '085', nome: 'Ailos' },
  { codigo: '104', nome: 'Caixa Econômica Federal' },
  { codigo: '121', nome: 'Agibank' },
  { codigo: '133', nome: 'Cresol' },
  { codigo: '136', nome: 'Unicred' },
  { codigo: '197', nome: 'Stone' },
  { codigo: '208', nome: 'BTG Pactual' },
  { codigo: '212', nome: 'Banco Original' },
  { codigo: '218', nome: 'Banco BS2' },
  { codigo: '237', nome: 'Bradesco' },
  { codigo: '246', nome: 'Banco ABC Brasil' },
  { codigo: '260', nome: 'Nubank' },
  { codigo: '290', nome: 'PagBank' },
  { codigo: '318', nome: 'Banco BMG' },
  { codigo: '323', nome: 'Mercado Pago' },
  { codigo: '335', nome: 'Banco Digio' },
  { codigo: '336', nome: 'C6 Bank' },
  { codigo: '341', nome: 'Itaú Unibanco' },
  { codigo: '348', nome: 'Banco XP' },
  { codigo: '380', nome: 'PicPay' },
  { codigo: '389', nome: 'Banco Mercantil do Brasil' },
  { codigo: '403', nome: 'Cora' },
  { codigo: '422', nome: 'Banco Safra' },
  { codigo: '461', nome: 'Asaas' },
  { codigo: '536', nome: 'Neon' },
  { codigo: '623', nome: 'Banco Pan' },
  { codigo: '633', nome: 'Banco Rendimento' },
  { codigo: '637', nome: 'Banco Sofisa' },
  { codigo: '655', nome: 'Banco BV' },
  { codigo: '745', nome: 'Citibank' },
  { codigo: '748', nome: 'Sicredi' },
  { codigo: '756', nome: 'Sicoob' },
]

export const rotuloBanco = (b: Banco) => `${b.codigo} · ${b.nome}`
