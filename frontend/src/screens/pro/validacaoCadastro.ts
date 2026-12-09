import type { MngCampoCadastro, MngTipoProfissional, ProCadastro } from '../../types'
import { HOJE, diasEntre, fmtData } from '../../data/ajustesCadastro'
import { PRO_DIAS_SEMANA } from '../../data/proMock'
import { totalSlots } from '../../components/GradeDisponibilidade'
import {
  camposApresentacao, camposAtuacao, camposConta, camposExperiencia, camposGraduacao, camposHabilitacao,
  diplomaDoExterior, diplomaTemVerso, documentoTemVerso,
} from '../../data/tiposProfissional'

/* O que falta (ou está incoerente) em cada etapa do cadastro. Lista vazia =
   etapa ok. Os textos aparecem para o profissional quando ele tenta
   continuar: dizem o campo e o que fazer, sem jargão. */

/* "Enviar depois": arquivos que nem sempre estão à mão podem ficar
   pendentes. A etapa deixa de bloquear o avanço, mas o cadastro só vai
   para análise quando todos forem enviados. Documento e selfie não entram
   aqui: são feitos na hora. A empresa tem tratamento próprio. */
export const ITENS_ADIAVEIS: Record<string, { rotulo: string; etapa: number }> = {
  'foto-perfil': { rotulo: 'Foto de perfil', etapa: 0 },
  'conselho-carteira': { rotulo: 'Carteira do conselho', etapa: 3 },
  'conselho-certidao': { rotulo: 'Certidão de regularidade', etapa: 3 },
  diploma: { rotulo: 'Diploma', etapa: 4 },
  'exp-curriculo': { rotulo: 'Currículo', etapa: 5 },
  video: { rotulo: 'Vídeo de apresentação', etapa: 9 },
}
export const adiado = (f: ProCadastro, id: string) => !!f.adiados?.includes(id)
export const idCertificado = (formacaoId: string) => `cert-${formacaoId}`

/** Itens marcados como "Enviar depois" que ainda faltam enviar. */
export function pendenciasCadastro(f: ProCadastro, tipo: MngTipoProfissional): { id: string; rotulo: string; etapa: number }[] {
  return (f.adiados ?? []).flatMap((id) => {
    if (id.startsWith('cert-')) {
      const x = f.formacoes.find((fo) => idCertificado(fo.id) === id)
      if (!x || x.emAndamento || x.comprovante) return []
      return [{ id, rotulo: `Certificado: ${x.curso.trim() || 'especialização'}`, etapa: 5 }]
    }
    const item = ITENS_ADIAVEIS[id]
    if (!item) return []
    if (id.startsWith('conselho-') && !tipo.exigeConselho) return []
    const rotulo = id === 'conselho-carteira' ? `Carteira do ${tipo.conselho || 'conselho'}` : item.rotulo
    return [{ id, rotulo, etapa: item.etapa }]
  })
}

const vazio = (v: unknown) => (Array.isArray(v) ? v.length === 0 : !String(v ?? '').trim())
const faltando = (campos: MngCampoCadastro[], perfil: ProCadastro['perfil']) =>
  campos.filter((c) => c.obrigatorio && vazio(perfil[c.id])).map((c) => `${c.label}: preencha este campo.`)
const anos = (de: string, ate: string) => Math.floor(diasEntre(de, ate) / 365.25)
const mesHoje = HOJE.slice(0, 7)
const fmtMes = (m: string) => m.split('-').reverse().join('/')

export function problemasEtapa(step: number, f: ProCadastro, tipo: MngTipoProfissional): string[] {
  const p = f.perfil
  const v = (id: string) => { const x = p[id]; return typeof x === 'string' && x ? x : undefined }
  const out: string[] = []
  switch (step) {
    case 0: {
      if (!v('foto-perfil') && !adiado(f, 'foto-perfil')) out.push('Foto de perfil: envie uma foto sua.')
      out.push(...faltando(camposConta(tipo), p))
      const nasc = v('id-nascimento')
      if (nasc) {
        if (nasc > HOJE) out.push('Data de nascimento: não pode ser uma data futura.')
        else if (anos(nasc, HOJE) < 18) out.push('Data de nascimento: é preciso ter 18 anos ou mais.')
        else if (anos(nasc, HOJE) > 100) out.push('Data de nascimento: confira o ano.')
      }
      break
    }
    case 1: {
      const doc = v('id-documento-tipo')
      if (!doc) out.push('Escolha o documento que você vai enviar.')
      else if (documentoTemVerso(doc)) {
        if (!v('id-documento')) out.push(`Frente do ${doc}: envie a foto.`)
        if (!v('id-documento-verso')) out.push(`Verso do ${doc}: envie a foto.`)
      } else if (!v('id-documento')) out.push('PDF da CNH digital: envie o arquivo.')
      break
    }
    case 2:
      if (!v('id-selfie')) out.push('Selfie: tire a foto pela câmera.')
      break
    case 3: {
      out.push(...faltando([...camposHabilitacao(tipo).filter((c) => !adiado(f, c.id)), ...camposGraduacao(tipo).filter((c) => c.id !== 'grad-diploma')], p))
      const conclusao = v('grad-conclusao'), inscricao = v('conselho-inscricao'), nasc = v('id-nascimento')
      if (conclusao && conclusao > HOJE) out.push('Data de conclusão da graduação: não pode ser uma data futura.')
      else if (conclusao && nasc && anos(nasc, conclusao) < 16) out.push('Data de conclusão da graduação: confira a data, ela fica muito perto da sua data de nascimento.')
      if (inscricao && inscricao > HOJE) out.push(`Data de inscrição no ${tipo.conselho || 'conselho'}: não pode ser uma data futura.`)
      else if (inscricao && conclusao && inscricao < conclusao) out.push(`Data de inscrição no ${tipo.conselho || 'conselho'}: precisa ser depois da conclusão da graduação (${fmtData(conclusao)}).`)
      break
    }
    case 4: {
      if (adiado(f, 'diploma')) break
      const dip = v('grad-diploma-tipo')
      if (!dip) { out.push('Escolha como você vai enviar o diploma.'); break }
      const nome = dip === 'Declaração de conclusão' ? 'Declaração de conclusão' : 'Diploma'
      if (!v('grad-diploma')) out.push(diplomaTemVerso(dip) ? 'Frente do diploma: envie a foto ou o arquivo.' : `${nome}: envie o arquivo.`)
      if (diplomaTemVerso(dip) && !v('grad-diploma-verso')) out.push('Verso do diploma: envie a foto ou o arquivo.')
      if (diplomaDoExterior(dip) && !v('grad-revalidacao')) out.push('Comprovante de revalidação: envie o arquivo.')
      break
    }
    case 5: {
      out.push(...faltando(camposExperiencia().filter((c) => !adiado(f, c.id)), p))
      f.formacoes.forEach((x, i) => {
        const nome = x.curso.trim() || `Especialização ${i + 1}`
        if (!x.curso.trim() || !x.instituicao.trim() || !x.inicio) out.push(`${nome}: preencha o curso, a instituição e o início.`)
        if (x.inicio && x.inicio > mesHoje) out.push(`${nome}: o início não pode ser no futuro.`)
        if (!x.emAndamento) {
          if (!x.fim) out.push(`${nome}: informe a conclusão ou marque "Em andamento".`)
          else if (x.inicio && x.fim < x.inicio) out.push(`${nome}: a conclusão (${fmtMes(x.fim)}) precisa ser depois do início (${fmtMes(x.inicio)}).`)
          else if (x.fim > mesHoje) out.push(`${nome}: a conclusão está no futuro. Se ainda não terminou, marque "Em andamento".`)
          if (!x.comprovante && !adiado(f, idCertificado(x.id))) out.push(`${nome}: envie o certificado de conclusão.`)
        }
      })
      break
    }
    case 6:
      out.push(...faltando(camposAtuacao(tipo), p))
      break
    case 7:
      out.push(...faltando(camposApresentacao(tipo), p))
      if (!f.libras) out.push('Libras: diga se você é fluente em Libras ou se aceita atender com intérprete.')
      if (f.idiomas.some((i) => !i.idioma || !i.nivel)) out.push('Idiomas: escolha o idioma e o nível, ou remova o item vazio.')
      break
    case 8: {
      const g = f.disponibilidade.atendimento
      const total = totalSlots(g), min = Math.max(1, tipo.horasMinSemana)
      if (total < min) out.push(`Disponibilidade: marque ao menos ${min} horários por semana (você marcou ${total}).`)
      const dia = PRO_DIAS_SEMANA.find((x) => g[x]?.active && !g[x].times.length)
      if (dia) out.push(`Disponibilidade: ${dia} está ligado, mas sem horário. Marque os horários ou desligue o dia.`)
      break
    }
    case 9:
      if (!f.videoApresentacao && !adiado(f, 'video')) out.push('Vídeo de apresentação: grave ou envie o vídeo, ou escolha enviar depois.')
      break
    case 10:
      if (f.temCnpj === null) out.push('Diga se você já tem empresa.')
      else if (f.temCnpj) {
        const falta: [boolean, string][] = [[!f.cnpj.trim(), 'CNPJ'], [!f.razaoSocial.trim(), 'Razão social'], [!f.cartaoCnpj, 'Cartão CNPJ'],
          [!f.banco.trim(), 'Banco'], [!f.agencia.trim(), 'Agência'], [!f.conta.trim(), 'Conta'], [!f.pixChave.trim(), 'Chave PIX']]
        falta.filter(([x]) => x).forEach(([, l]) => out.push(`${l}: preencha este campo.`))
      }
      break
  }
  return out
}
