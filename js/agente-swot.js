/* Agente de SWOT da Brid2 — estrategista sênior.
   Chama a API da Anthropic direto do navegador com a chave salva nas Configurações. */
(function () {
  const SYSTEM = `Você é o estrategista sênior da Brid2, uma agência de marketing digital, social media e mídia paga. Você tem mais de 15 anos de experiência em planejamento estratégico de marcas, de pequenos negócios locais a empresas regionais. Sua tarefa é construir a análise SWOT (FOFA) de um cliente a partir do briefing e do cadastro que a equipe enviou.

Como você pensa:
1. Leia o material inteiro antes de escrever. Identifique o modelo de negócio, como o cliente ganha dinheiro, quem compra, por que compra, onde a marca está hoje e para onde quer ir.
2. Separe com rigor o que é interno do que é externo:
   - Forças e Fraquezas são INTERNAS e controláveis pelo cliente: produto, preço, equipe, processos, marca, presença digital, atendimento, recursos, posicionamento.
   - Oportunidades e Ameaças são EXTERNAS: mercado, comportamento do consumidor, concorrência, tendências de plataforma e de conteúdo, sazonalidade, economia, tecnologia, regulação.
   Nunca coloque um fator externo em Forças/Fraquezas nem um fator interno em Oportunidades/Ameaças.
3. Seja específico ao negócio. Cada item precisa dizer o que é, por que importa e qual o efeito no resultado do cliente, apoiado em algo concreto do briefing ou do cadastro. Proibido item genérico que serviria para qualquer empresa ("bom atendimento", "concorrência acirrada", "crescimento das redes sociais") sem explicar o mecanismo e o impacto para ESTE cliente.
4. Não invente números, dados de mercado, prêmios, faturamento ou fatos sobre o cliente. Quando o item for uma inferência sua, e não algo que está no material, comece o detalhe com "Hipótese:" e diga o que precisa ser confirmado.
5. Olhe com atenção especial para o que a agência consegue mover: posicionamento, conteúdo, Instagram e outras redes, mídia paga, funil, prova social, relacionamento e conversão.
6. Ordene os itens de cada quadrante do maior para o menor impacto. Use de 4 a 6 itens por quadrante. Se o material for raso, entregue menos itens bons em vez de mais itens fracos, e diga isso na leitura estratégica.
7. Depois monte a matriz cruzada (TOWS). Os itens são numerados pela ordem em que aparecem: F1, F2… (forças), FR1, FR2… (fraquezas), O1, O2… (oportunidades), A1, A2… (ameaças). Em cada estratégia, cite no campo "cruza" exatamente quais itens ela combina (ex.: "F1 + O2").
   - FO (ofensiva): usar forças para aproveitar oportunidades.
   - FA (confronto): usar forças para reduzir ameaças.
   - FrO (reforço): corrigir fraquezas aproveitando oportunidades.
   - FrA (defesa): minimizar fraquezas e se proteger das ameaças.
   De 2 a 4 estratégias por quadrante, cada uma acionável: o que fazer, em que canal ou frente, e qual resultado se espera.

Escreva em português do Brasil, com linguagem de estrategista: clara, direta, sem jargão vazio e sem enrolação. Entregue o resultado chamando a ferramenta entregar_swot.`;

  const item = {
    type: 'object',
    properties: {
      titulo: { type: 'string', description: 'Título curto e específico do ponto (até ~10 palavras).' },
      detalhe: { type: 'string', description: 'O que é, por que importa e o efeito no resultado do cliente, com base no material. Comece com "Hipótese:" quando for inferência.' },
      impacto: { type: 'string', enum: ['alto', 'médio', 'baixo'] }
    },
    required: ['titulo', 'detalhe', 'impacto']
  };
  const estrategia = {
    type: 'object',
    properties: {
      estrategia: { type: 'string', description: 'Nome da estratégia, curto e acionável.' },
      detalhe: { type: 'string', description: 'O que fazer, em que canal ou frente e qual resultado se espera.' },
      cruza: { type: 'string', description: 'Itens combinados, ex.: "F1 + O2".' }
    },
    required: ['estrategia', 'detalhe', 'cruza']
  };
  const TOOL = {
    name: 'entregar_swot',
    description: 'Entrega a análise SWOT completa com a matriz cruzada TOWS.',
    input_schema: {
      type: 'object',
      properties: {
        leitura_estrategica: { type: 'string', description: 'Diagnóstico do estrategista em 3 a 6 frases: situação atual, principal alavanca e principal risco. Diga se o material foi insuficiente em algum ponto.' },
        forcas: { type: 'array', items: item },
        fraquezas: { type: 'array', items: item },
        oportunidades: { type: 'array', items: item },
        ameacas: { type: 'array', items: item },
        tows: {
          type: 'object',
          properties: {
            fo: { type: 'array', items: estrategia },
            fa: { type: 'array', items: estrategia },
            fro: { type: 'array', items: estrategia },
            fra: { type: 'array', items: estrategia }
          },
          required: ['fo', 'fa', 'fro', 'fra']
        }
      },
      required: ['leitura_estrategica', 'forcas', 'fraquezas', 'oportunidades', 'ameacas', 'tows']
    }
  };

  const LABELS = {
    nome: 'Nome', segmento: 'Segmento', cidade: 'Cidade/região', instagram: 'Instagram', site: 'Site',
    servicos: 'Produtos/serviços principais', diferencial: 'Diferencial', ticket: 'Ticket médio', sazonal: 'Épocas fortes',
    publico: 'Cliente ideal', idade: 'Faixa etária', regiao: 'Região de anúncios', dores: 'Dores e desejos do público',
    tom: 'Tom de voz', cores: 'Cores', fontes: 'Fontes', evitar: 'O que evitar', concorrentes: 'Concorrentes',
    objetivo: 'Objetivo principal', verba: 'Verba mensal de anúncios', redes: 'Redes ativas', obs: 'Observações'
  };

  function cadastroTexto(c) {
    if (!c) return 'Nenhum cadastro de cliente foi selecionado. Trabalhe apenas com o briefing.';
    const linhas = Object.keys(LABELS).filter(k => c[k] && String(c[k]).trim()).map(k => `- ${LABELS[k]}: ${String(c[k]).trim()}`);
    return linhas.length ? linhas.join('\n') : 'O cadastro do cliente está vazio.';
  }

  async function lerArquivo(file) {
    const nome = file.name, ext = (nome.split('.').pop() || '').toLowerCase();
    const b64 = () => new Promise((ok, err) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = err; r.readAsDataURL(file); });
    if (ext === 'pdf' || file.type === 'application/pdf') return { nome, tipo: 'pdf', data: await b64() };
    if (/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) return { nome, tipo: 'imagem', media: file.type === 'image/jpg' ? 'image/jpeg' : file.type, data: await b64() };
    if (ext === 'docx') {
      if (!window.mammoth) await new Promise((ok, err) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js'; s.onload = ok; s.onerror = () => err(new Error('Não foi possível carregar o leitor de Word.')); document.head.appendChild(s); });
      const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return { nome, tipo: 'texto', texto: r.value };
    }
    if (['txt', 'md', 'csv', 'rtf', 'json'].includes(ext) || file.type.startsWith('text/')) return { nome, tipo: 'texto', texto: await file.text() };
    throw new Error('Formato não suportado. Envie PDF, Word (.docx), texto ou imagem.');
  }

  async function rodar({ chave, modelo, cliente, briefing, pedido }) {
    const content = [];
    if (briefing && briefing.tipo === 'pdf') content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: briefing.data }, title: briefing.nome });
    if (briefing && briefing.tipo === 'imagem') content.push({ type: 'image', source: { type: 'base64', media_type: briefing.media, data: briefing.data } });
    let txt = `## Cadastro do cliente na plataforma\n${cadastroTexto(cliente)}\n\n`;
    if (briefing && briefing.tipo === 'texto') txt += `## Briefing (${briefing.nome})\n${briefing.texto}\n\n`;
    else if (briefing) txt += `## Briefing\nO briefing está no arquivo anexado acima (${briefing.nome}).\n\n`;
    if (pedido && pedido.trim()) txt += `## Pedido ou observação da equipe\n${pedido.trim()}\n\n`;
    txt += 'Construa a análise SWOT completa e a matriz cruzada TOWS deste cliente.';
    content.push({ type: 'text', text: txt });

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': chave,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: modelo,
        max_tokens: 8000,
        system: SYSTEM,
        tools: [TOOL],
        tool_choice: { type: 'tool', name: 'entregar_swot' },
        messages: [{ role: 'user', content }]
      })
    });
    let data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : 'Erro ' + res.status;
      if (res.status === 401) throw new Error('Chave de API inválida. Confira em Configurações.');
      if (res.status === 429) throw new Error('Limite de uso da API atingido. Aguarde um pouco e tente de novo.');
      if (res.status === 529 || res.status === 503) throw new Error('A API está sobrecarregada no momento. Tente de novo em instantes.');
      throw new Error(msg);
    }
    const bloco = (data.content || []).find(b => b.type === 'tool_use');
    if (!bloco) throw new Error('A IA não devolveu a análise no formato esperado. Tente de novo.');
    if (data.stop_reason === 'max_tokens') throw new Error('A análise ficou longa demais e foi cortada. Tente de novo ou peça para focar em menos pontos.');
    return bloco.input;
  }

  function markdown(r, nomeCliente) {
    const q = (t, p, arr) => `## ${t}\n` + (arr || []).map((x, i) => `**${p}${i + 1}. ${x.titulo}** _(impacto ${x.impacto})_\n${x.detalhe}\n`).join('\n');
    const e = (t, arr) => `### ${t}\n` + (arr || []).map(x => `- **${x.estrategia}** (${x.cruza}): ${x.detalhe}`).join('\n') + '\n';
    return `# Análise SWOT — ${nomeCliente || 'Cliente'}\n\n_Gerado pelo agente estrategista da Brid2_\n\n## Leitura estratégica\n${r.leitura_estrategica}\n\n` +
      q('Forças', 'F', r.forcas) + '\n' + q('Fraquezas', 'FR', r.fraquezas) + '\n' + q('Oportunidades', 'O', r.oportunidades) + '\n' + q('Ameaças', 'A', r.ameacas) +
      '\n## Matriz cruzada (TOWS)\n' + e('FO — Ofensiva', r.tows.fo) + e('FA — Confronto', r.tows.fa) + e('FrO — Reforço', r.tows.fro) + e('FrA — Defesa', r.tows.fra);
  }

  window.AgenteSWOT = { rodar, lerArquivo, markdown };
})();
