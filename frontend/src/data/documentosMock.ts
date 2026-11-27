/* Documentos ilustrativos do protótipo (SVG em data URI), gerados com os
   dados de cada candidato, para o Manager comparar documento × selfie e
   dados declarados × diploma. Todos levam a marca d'água "EXEMPLO" — não
   imitam documentos reais. */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const fmt = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso)

function svg(w: number, h: number, corpo: string, comMarca = true) {
  const marca = !comMarca ? '' : `<text x='${w / 2}' y='${h / 2}' text-anchor='middle' font-size='${Math.round(w / 9)}' font-weight='700' fill='#4749a8' fill-opacity='0.07' transform='rotate(-24 ${w / 2} ${h / 2})'>EXEMPLO</text>`
  const s = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' font-family='Helvetica, Arial, sans-serif'>${corpo}${marca}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`
}
const rotulo = (x: number, y: number, r: string, v: string, tam = 22) =>
  `<text x='${x}' y='${y}' font-size='13' fill='#5b6b5e' letter-spacing='1'>${esc(r.toUpperCase())}</text><text x='${x}' y='${y + tam + 6}' font-size='${tam}' font-weight='600' fill='#1f2a22'>${esc(v)}</text>`
const linhas = (x: number, y: number, n: number, w: number) =>
  Array.from({ length: n }, (_, i) => `<rect x='${x}' y='${y + i * 22}' width='${w - (i % 3) * 60}' height='9' rx='4' fill='#d9dbe6'/>`).join('')

/** Pele/cabelo do rosto ilustrado (mesma pessoa no documento e na selfie). */
const ROSTO: Record<string, { pele: string; cabelo: string; fundo: string }> = {
  lavender: { pele: '#e8b996', cabelo: '#3b2a20', fundo: '#e4e1f5' },
  pink: { pele: '#c98e6b', cabelo: '#1f1712', fundo: '#f6dfe6' },
  yellow: { pele: '#f1cba8', cabelo: '#6b4a2b', fundo: '#f8ecd2' },
}
const rosto = (cx: number, cy: number, r: number, paleta: string) => {
  const c = ROSTO[paleta] ?? ROSTO.lavender
  return `<ellipse cx='${cx}' cy='${cy + r * 2.25}' rx='${r * 1.9}' ry='${r * 1.2}' fill='#5b6b8c'/>
  <rect x='${cx - r * 0.35}' y='${cy + r * 0.7}' width='${r * 0.7}' height='${r * 0.6}' fill='${c.pele}'/>
  <ellipse cx='${cx}' cy='${cy - r * 0.15}' rx='${r * 1.05}' ry='${r * 1.15}' fill='${c.cabelo}'/>
  <ellipse cx='${cx}' cy='${cy}' rx='${r * 0.85}' ry='${r}' fill='${c.pele}'/>
  <ellipse cx='${cx}' cy='${cy - r * 0.75}' rx='${r * 0.9}' ry='${r * 0.38}' fill='${c.cabelo}'/>
  <circle cx='${cx - r * 0.32}' cy='${cy - r * 0.05}' r='${r * 0.08}' fill='#2b2b2b'/><circle cx='${cx + r * 0.32}' cy='${cy - r * 0.05}' r='${r * 0.08}' fill='#2b2b2b'/>
  <path d='M ${cx - r * 0.28} ${cy + r * 0.45} Q ${cx} ${cy + r * 0.6} ${cx + r * 0.28} ${cy + r * 0.45}' stroke='#8a4b3a' stroke-width='${r * 0.06}' fill='none'/>`
}

export interface DadosDocumento { nome: string; cpf: string; nascimento: string; paleta: string }

export function docIdentidadeFrente(tipo: 'RG' | 'CNH', d: DadosDocumento) {
  const cnh = tipo === 'CNH'
  return svg(860, 540, `<rect width='860' height='540' rx='28' fill='${cnh ? '#e6efe3' : '#e3eaf3'}'/>
  <rect x='0' y='0' width='860' height='78' rx='28' fill='${cnh ? '#2f6b4a' : '#2f4f7a'}'/><rect x='0' y='50' width='860' height='28' fill='${cnh ? '#2f6b4a' : '#2f4f7a'}'/>
  <text x='40' y='34' font-size='16' fill='#fff' letter-spacing='2'>DOCUMENTO DE IDENTIFICAÇÃO · MODELO ILUSTRATIVO</text>
  <text x='40' y='60' font-size='22' font-weight='700' fill='#fff'>${cnh ? 'CARTEIRA DE HABILITAÇÃO' : 'CARTEIRA DE IDENTIDADE'}</text>
  <rect x='40' y='110' width='210' height='270' rx='10' fill='#fff' stroke='#9aa6b2'/>
  <svg x='40' y='110' width='210' height='270'>${rosto(105, 115, 52, d.paleta)}</svg>
  ${rotulo(290, 130, 'Nome', d.nome, 26)}
  ${rotulo(290, 210, 'CPF', d.cpf)}
  ${rotulo(560, 210, 'Data de nascimento', fmt(d.nascimento))}
  ${rotulo(290, 290, cnh ? 'Nº registro' : 'Registro geral', cnh ? '0' + d.cpf.replace(/\D/g, '').slice(0, 10) : d.cpf.replace(/\D/g, '').slice(0, 9).replace(/(\d{2})(\d{3})(\d{3})(\d)/, '$1.$2.$3-$4'))}
  ${rotulo(560, 290, cnh ? 'Validade' : 'Expedição', cnh ? '14/03/2031' : '22/08/2016')}
  <path d='M 60 450 C 120 420, 160 480, 230 440 S 320 430, 360 455' stroke='#1f2a22' stroke-width='2.5' fill='none'/>
  <text x='60' y='490' font-size='12' fill='#5b6b5e'>ASSINATURA DO TITULAR</text>`)
}

export function docIdentidadeVerso(tipo: 'RG' | 'CNH', d: DadosDocumento) {
  return svg(860, 540, `<rect width='860' height='540' rx='28' fill='${tipo === 'CNH' ? '#e6efe3' : '#e3eaf3'}'/>
  ${rotulo(40, 70, 'Filiação', 'Ana Maria de Souza')}
  <text x='40' y='136' font-size='22' font-weight='600' fill='#1f2a22'>José Carlos de Souza</text>
  ${rotulo(40, 190, 'Naturalidade', 'São Paulo · SP')}
  ${rotulo(440, 190, 'Órgão emissor', tipo === 'CNH' ? 'DETRAN · SP' : 'SSP · SP')}
  ${rotulo(40, 270, 'Observações', '—')}
  <rect x='640' y='330' width='170' height='170' fill='#fff'/>
  ${Array.from({ length: 64 }, (_, i) => ((i * 37) % 5 < 2 ? `<rect x='${650 + (i % 8) * 19}' y='${340 + Math.floor(i / 8) * 19}' width='17' height='17' fill='#1f2a22'/>` : '')).join('')}
  <text x='40' y='480' font-size='13' fill='#5b6b5e'>Titular: ${esc(d.nome)}</text>`)
}

export function selfie(paleta: string) {
  const c = ROSTO[paleta] ?? ROSTO.lavender
  return svg(600, 800, `<rect width='600' height='800' fill='${c.fundo}'/><rect width='600' height='800' fill='url(#l)'/>
  <defs><linearGradient id='l' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff' stop-opacity='0.35'/><stop offset='1' stop-color='#000' stop-opacity='0.08'/></linearGradient></defs>
  ${rosto(300, 360, 150, paleta)}`)
}

/** Foto de perfil: o mesmo rosto da selfie, em quadrado e fundo de estúdio. */
export function fotoPerfil(paleta: string) {
  return svg(512, 512, `<defs><radialGradient id='f' cx='0.5' cy='0.35' r='0.8'><stop offset='0' stop-color='#ffffff'/><stop offset='1' stop-color='#dcd9ee'/></radialGradient></defs>
  <rect width='512' height='512' fill='url(#f)'/>${rosto(256, 220, 118, paleta)}`, false) // sem marca: vira avatar na lista
}

export interface DadosDiploma { nome: string; curso: string; instituicao: string; conclusao: string }
export function diplomaFrente(d: DadosDiploma) {
  return svg(1100, 780, `<rect width='1100' height='780' fill='#fbf7ee'/>
  <rect x='26' y='26' width='1048' height='728' fill='none' stroke='#b08d4a' stroke-width='6'/><rect x='44' y='44' width='1012' height='692' fill='none' stroke='#b08d4a' stroke-width='1.5'/>
  <text x='550' y='130' text-anchor='middle' font-size='30' font-weight='700' fill='#3c3224' letter-spacing='3'>${esc(d.instituicao.toUpperCase())}</text>
  <text x='550' y='230' text-anchor='middle' font-size='64' font-family='Georgia, serif' fill='#3c3224'>Diploma</text>
  <text x='550' y='320' text-anchor='middle' font-size='22' fill='#5a4d3a'>O Reitor, no uso de suas atribuições, confere a</text>
  <text x='550' y='385' text-anchor='middle' font-size='40' font-family='Georgia, serif' font-style='italic' fill='#1f1a12'>${esc(d.nome)}</text>
  <text x='550' y='450' text-anchor='middle' font-size='22' fill='#5a4d3a'>o grau de Bacharel em</text>
  <text x='550' y='500' text-anchor='middle' font-size='34' font-weight='700' fill='#1f1a12'>${esc(d.curso.toUpperCase())}</text>
  <text x='550' y='560' text-anchor='middle' font-size='22' fill='#5a4d3a'>com colação de grau em ${esc(fmt(d.conclusao))}.</text>
  <line x1='170' y1='665' x2='450' y2='665' stroke='#3c3224'/><text x='310' y='695' text-anchor='middle' font-size='16' fill='#5a4d3a'>Reitor(a)</text>
  <line x1='650' y1='665' x2='930' y2='665' stroke='#3c3224'/><text x='790' y='695' text-anchor='middle' font-size='16' fill='#5a4d3a'>Diplomado(a)</text>`)
}
export function diplomaVerso(d: DadosDiploma) {
  return svg(1100, 780, `<rect width='1100' height='780' fill='#fbf7ee'/>
  <text x='90' y='120' font-size='24' font-weight='700' fill='#3c3224'>REGISTRO DO DIPLOMA</text>
  ${rotulo(90, 190, 'Diplomado(a)', d.nome)}
  ${rotulo(90, 270, 'Curso', d.curso)}
  ${rotulo(90, 350, 'Instituição', d.instituicao)}
  ${rotulo(90, 430, 'Registro nº', '184.552 · Livro 37 · Folha 112')}
  ${rotulo(90, 510, 'Data do registro', '02/03/2016')}
  <circle cx='870' cy='560' r='110' fill='none' stroke='#7a4b8a' stroke-width='5' opacity='0.6'/>
  <text x='870' y='552' text-anchor='middle' font-size='20' fill='#7a4b8a' opacity='0.7'>REGISTRADO</text>
  <text x='870' y='580' text-anchor='middle' font-size='15' fill='#7a4b8a' opacity='0.7'>Secretaria Geral</text>`)
}

function pagina(titulo: string, subtitulo: string, corpo: string) {
  return svg(820, 1100, `<rect width='820' height='1100' fill='#fff'/><rect x='0' y='0' width='820' height='8' fill='#4749a8'/>
  <text x='70' y='100' font-size='15' fill='#6b6880' letter-spacing='2'>${esc(subtitulo.toUpperCase())}</text>
  <text x='70' y='140' font-size='28' font-weight='700' fill='#1f1b2d'>${esc(titulo)}</text>
  <line x1='70' y1='170' x2='750' y2='170' stroke='#e2e0ec'/>${corpo}`)
}
export function certidaoRegularidade(d: { nome: string; registro: string; uf: string; conselho: string; inscricao: string }) {
  return pagina('Certidão de regularidade', `Conselho Regional · ${d.conselho} ${d.uf}`, `
  ${rotulo(70, 230, 'Profissional', d.nome)}
  ${rotulo(70, 310, 'Registro', `${d.conselho} ${d.registro}`)}
  ${rotulo(420, 310, 'Inscrito desde', fmt(d.inscricao))}
  ${rotulo(70, 390, 'Situação', 'ATIVA · SEM PENDÊNCIAS')}
  <text x='70' y='490' font-size='18' fill='#3a3650'>Certificamos que o(a) profissional acima está regularmente inscrito(a)</text>
  <text x='70' y='516' font-size='18' fill='#3a3650'>e sem processos éticos com decisão transitada em julgado.</text>
  ${linhas(70, 580, 6, 640)}
  <text x='70' y='1010' font-size='14' fill='#6b6880'>Emitida em 20/06/2026 · válida por 30 dias · código de verificação 8F2A-11C9</text>`)
}
export function cartaoCnpj(d: { cnpj: string; razao: string; nome: string }) {
  return pagina('Comprovante de situação cadastral', 'Cadastro nacional da pessoa jurídica', `
  ${rotulo(70, 230, 'Número de inscrição', d.cnpj)}
  ${rotulo(420, 230, 'Data de abertura', '05/02/2019')}
  ${rotulo(70, 310, 'Nome empresarial', d.razao)}
  ${rotulo(70, 390, 'Natureza jurídica', 'Sociedade Limitada Unipessoal')}
  ${rotulo(70, 470, 'Atividade principal', '86.50-0-03 · Atividades de psicologia e psicanálise', 19)}
  ${rotulo(70, 550, 'Sócio administrador', d.nome)}
  ${rotulo(70, 630, 'Situação cadastral', 'ATIVA')}
  ${linhas(70, 720, 5, 640)}`)
}
export function curriculo(d: { nome: string; curso: string; instituicao: string }) {
  return pagina(d.nome, 'Currículo', `
  <text x='70' y='230' font-size='20' font-weight='700' fill='#4749a8'>Experiência</text>
  <text x='70' y='270' font-size='18' font-weight='600' fill='#1f1b2d'>Psicóloga clínica · consultório próprio</text>
  <text x='70' y='296' font-size='15' fill='#6b6880'>2017 — atual · atendimento presencial e online</text>
  ${linhas(70, 315, 3, 620)}
  <text x='70' y='420' font-size='18' font-weight='600' fill='#1f1b2d'>Psicóloga · clínica-escola</text>
  <text x='70' y='446' font-size='15' fill='#6b6880'>2016 — 2017</text>
  ${linhas(70, 465, 2, 620)}
  <text x='70' y='560' font-size='20' font-weight='700' fill='#4749a8'>Formação</text>
  <text x='70' y='600' font-size='18' font-weight='600' fill='#1f1b2d'>${esc(d.curso)} · ${esc(d.instituicao)}</text>
  ${linhas(70, 620, 4, 620)}`)
}
export function certificadoCurso(d: { nome: string; curso: string; instituicao: string; fim: string }) {
  return svg(1100, 780, `<rect width='1100' height='780' fill='#f6f7fb'/><rect x='30' y='30' width='1040' height='720' fill='none' stroke='#4749a8' stroke-width='4'/>
  <text x='550' y='170' text-anchor='middle' font-size='54' font-family='Georgia, serif' fill='#2c2d6b'>Certificado</text>
  <text x='550' y='260' text-anchor='middle' font-size='22' fill='#4a4a66'>${esc(d.instituicao)} certifica que</text>
  <text x='550' y='330' text-anchor='middle' font-size='38' font-family='Georgia, serif' font-style='italic' fill='#1f1b2d'>${esc(d.nome)}</text>
  <text x='550' y='400' text-anchor='middle' font-size='22' fill='#4a4a66'>concluiu o curso de</text>
  <text x='550' y='450' text-anchor='middle' font-size='30' font-weight='700' fill='#1f1b2d'>${esc(d.curso)}</text>
  <text x='550' y='510' text-anchor='middle' font-size='20' fill='#4a4a66'>com carga horária de 360 horas, concluído em ${esc(d.fim.split('-').reverse().join('/'))}.</text>
  <line x1='400' y1='640' x2='700' y2='640' stroke='#1f1b2d'/><text x='550' y='670' text-anchor='middle' font-size='16' fill='#4a4a66'>Coordenação</text>`)
}
