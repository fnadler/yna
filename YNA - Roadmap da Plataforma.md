# YNA — Roadmap da Plataforma

Itens decididos como **fora do MVP**, registrados para as próximas fases. Cada item indica o que o MVP faz hoje e o que muda na evolução.

Última atualização: 26/11/2026

---

## Profissionais — habilitação e verificação

**Premissa do MVP:** simplificar, sem integrações complexas. Toda a verificação do candidato é **manual**, feita pelo backoffice YNA no Manager (checklist de verificação), a partir dos documentos e dados enviados no cadastro.

### PRO-RM-01 — Verificação de identidade automatizada (KYC)
- **MVP:** o candidato envia um documento com foto (RG ou CNH) e uma selfie segurando o documento. O backoffice compara as imagens e confere nome, CPF e data de nascimento manualmente.
- **Roadmap:** integrar uma solução de mercado de verificação de identidade (ex.: unico, idwall, Serpro Datavalid). Ela faz OCR do documento, prova de vida na selfie, comparação facial e validação do CPF e da data de nascimento na base da Receita.
- **Ganho:** menos tempo de análise e menos risco de fraude de identidade.

### PRO-RM-02 — Consulta automática ao conselho de classe
- **MVP:** o backoffice consulta manualmente o registro no site do conselho (ex.: Cadastro Nacional de Psicólogos do CFP) e confere a situação (ativo), a data de inscrição e a certidão de regularidade enviada pelo candidato.
- **Roadmap:** consulta automática por integração ou serviço de consulta, com revalidação periódica (ex.: mensal) da situação do registro dos profissionais habilitados.
- **Ganho:** detectar suspensões ou cancelamentos de registro depois da habilitação.

### PRO-RM-03 — Consulta automática do CNPJ
- **MVP:** o candidato informa o CNPJ e envia o cartão CNPJ. O backoffice confere manualmente a situação cadastral (ativa), a atividade econômica (CNAE) compatível com a profissão, o candidato como sócio ou titular e que a empresa não é MEI.
- **Roadmap:** consulta automática à Receita Federal (API pública ou serviço de dados cadastrais), com alertas de divergência e revalidação periódica.

### PRO-RM-04 — Verificação de antecedentes e certidões
- **MVP:** não exigido. Fica pendente de validação jurídica (LGPD e legislação aplicável).
- **Roadmap:** se aprovado pelo jurídico, consulta de antecedentes criminais (federal e estadual) por serviço especializado, com consentimento explícito do candidato.

### PRO-RM-05 — Agendamento da entrevista na plataforma
- **MVP:** a entrevista é obrigatória para todos os candidatos e é agendada **fora da plataforma** (e-mail, telefone, WhatsApp). O Manager só registra o status, a data e o parecer.
- **Roadmap:** agendamento dentro da plataforma (horários do entrevistador, convite por e-mail, sala de vídeo integrada, lembretes).

### PRO-RM-06 — Abertura de CNPJ com parceiro integrada
- **MVP:** o candidato sem CNPJ pode se candidatar e ser **aprovado**, mas só começa a atender com a empresa regularizada. A YNA indica um parceiro contábil (contato fora da plataforma), e o backoffice confirma manualmente a empresa depois de aberta.
- **Roadmap:** fluxo integrado com o parceiro (encaminhamento com dados pré-preenchidos, acompanhamento do status da abertura e liberação automática quando o CNPJ estiver ativo).

### PRO-RM-07 — Validações jurídicas e regulatórias por tipo de profissional
- **MVP:** validação manual, caso a caso, das exigências de cada conselho para o atendimento online (ex.: cadastro no e-Psi para psicólogos) e do registro da empresa no conselho, quando aplicável.
- **Roadmap:** regras configuráveis por tipo de profissional (documentos exigidos, validade e revalidação), com o checklist de verificação gerado a partir do tipo.
