import {
  LANDING_INTROS,
  VIDEOS_LANDING,
  ARTIGOS_LANDING,
  type PublicoConteudo,
  type VideoApoio,
  type ArtigoApoio,
} from '../data/conteudoApoioMock'
import { ARTIGOS_BIBLIOTECA, type ArtigoBiblioteca } from '../data/artigosBiblioteca'

const delay = (ms: number) => new Promise<void>((res) => setTimeout(res, ms))
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min

export interface ConteudoLandingAba {
  intro: string
  videos: VideoApoio[]
  artigos: ArtigoApoio[]
}

export const conteudoService = {
  /** Biblioteca de apoio da landing pós-avaliação (`/conhecer-yna`): só
     artigos nesta fase, na ordem dos materiais. O filtro por editoria é
     feito na página. */
  biblioteca: async (): Promise<ArtigoBiblioteca[]> => {
    await delay(rand(250, 500))
    return ARTIGOS_BIBLIOTECA
  },

  /** Fora de uso desde que a landing passou a mostrar só artigos, por
     editoria (`biblioteca`). Volta quando a landing tiver vídeos.
     Conteúdos da landing pós-avaliação (`/conhecer-yna`), um bloco por
     público ("Para você" / "Para quem lidera"). O vídeo em destaque vem
     primeiro em cada aba. Rascunho editorial, pendente de curadoria
     clínica (ver `conteudoApoioMock.ts`). */
  landing: async (): Promise<Record<PublicoConteudo, ConteudoLandingAba>> => {
    await delay(rand(250, 500))
    const aba = (publico: PublicoConteudo): ConteudoLandingAba => ({
      intro: LANDING_INTROS[publico],
      videos: VIDEOS_LANDING.filter((v) => v.publico === publico).sort((a, b) => Number(!!b.destaque) - Number(!!a.destaque)),
      artigos: ARTIGOS_LANDING.filter((a) => a.publico === publico),
    })
    return { colaborador: aba('colaborador'), lideranca: aba('lideranca') }
  },
}
