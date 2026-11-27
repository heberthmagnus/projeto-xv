# Backlog de evolução do Clube XV

Este documento complementa o backlog existente do site; não substitui seus itens. Os módulos abaixo são planejamento e não estão autorizados para implementação nesta fase.

## Chatbot de dados com IA local

- Desenvolver um chatbot no site para perguntas sobre peladas, jogos, equipes e classificação, respeitando as permissões de cada usuário. A primeira pergunta de referência é: “Qual time tem mais chance de ganhar o campeonato?”.
- Calcular probabilidades no servidor a partir da classificação, resultados e partidas restantes; apresentar a metodologia, a data dos dados e a incerteza. A IA explica o cálculo, sem executar SQL livre nem alterar dados.
- Hospedar Ollama e um modelo a validar no desktop que fica ligado continuamente para as impressões 3D. Hardware informado: Ryzen 9 5900X, 64 GB de RAM e GPU com 12 GB de VRAM. Confirmar sistema operacional e modelo exato da GPU quando houver acesso ao desktop.
- Conectar o site ao serviço por canal protegido, com autenticação entre servidores, limites de uso e monitoramento. Não expor a API local do Ollama diretamente à internet.
- Testar qualidade e velocidade do modelo antes da liberação aos associados. O Qwen3 8B está instalado no MacBook para experimentos, mas não foi validado para o chatbot; seu uso no Strix teve falhas de chamadas de ferramentas.
- Configurar o desktop e integrar o site quando o proprietário estiver junto à máquina. Até lá, manter apenas como planejamento.

## Bolões on-line — entregue; evoluções futuras

O Bolão XV já possui categorias Adulto e Master independentes, participação de associados ativos, palpites, bloqueio por horário, multiplicador, ranking, regulamento, gestão e recálculo/auditoria quando o resultado oficial muda.

- Criar bolões independentes para Adulto e Master, cada qual com participantes, palpites, multiplicadores, pontuação e classificações próprios. Um associado poderá aderir a um ou aos dois; não haverá classificação combinada.
- Cada participante terá um palpite válido por partida, com gols do mandante e do visitante, editável até dez minutos antes do início previsto. Usar hora autoritativa do servidor/banco e validar o prazo transacionalmente.
- Vitória: cinco pontos pelo vencedor, mais três pelos gols do vencedor e dois pelos gols do perdedor; placar exato totaliza dez. Resultado incorreto vale zero. Empate: cinco pontos pelo empate e dez pelo placar exato; resultado incorreto vale zero. A regra de empate depende de aprovação final.
- Um multiplicador por participante, rodada e bolão dobra os pontos de uma partida, até vinte. A transferência exige que a partida original e a de destino estejam abertas; o multiplicador trava no prazo da partida escolhida.
- Exibir classificação geral do campeonato, classificação por rodada e histórico individual. Desempatar por pontos, placares exatos, resultados corretos e acertos dos gols do vencedor; propor posições compartilhadas se persistir o empate.
- Impedir alterações após o prazo, manipulação direta de pontos, palpites duplicados e alterações não autorizadas de multiplicador. Administradores participantes seguem os mesmos prazos. Auditar correções de resultados e rastrear recálculos. Ocultar palpites de outras pessoas até o fechamento da partida.
- Definir regras para adiamentos, cancelamentos, interrupções, WO, mudanças de horário, correções oficiais, rodadas de tamanho variável, ausência de palpites e ausência de resultados.
- Inicialmente gratuito para associados ativos, sem pagamentos, apostas ou prêmios financeiros. Uma possível taxa futura de R$ 10 exige análise jurídica separada. Reutilizar partidas e resultados oficiais existentes, sem duplicar o cadastro de jogos.

## Interclubes

- Gerenciar equipes nas categorias LIVRE (18–37 anos), 38+, 48+ e 58+, com elegibilidade apurada na data de referência definida pelo regulamento.
- Reutilizar identidades dos atletas; permitir cadastro de equipes, associação de jogadores, verificação de categoria, elencos, calendário, resultados, histórico das equipes e participação dos atletas.
- A Diretoria administra a operação esportiva; associados integrantes acessam a página de sua equipe. Não expor informações privadas a associados sem vínculo.

## Times permanentes

- Manter times fixos do clube separados dos elencos temporários de cada campeonato, reutilizando a identidade única dos atletas e permitindo períodos de vínculo.
- Registrar responsáveis, atletas ativos e históricos por time; a Diretoria administra as alterações e associados visualizam apenas os times aos quais pertencem.
- Permitir que Interclubes e futuros campeonatos usem esses times como origem de elenco sem copiar cadastros ou misturar o histórico esportivo.

## Gestão financeira

- A administração financeira futura pertence ao escopo da Secretaria. Um diretor poderá receber também SECRETARIA quando autorizado; não criar papel FINANCEIRO.
- Planejar mensalidades, histórico de pagamentos, situação mensal, saldos em aberto, registro de pagamentos, relatórios administrativos, visão individual e auditoria financeira. A Secretaria deve identificar associados que precisam ser cobrados.
- Associados poderão consultar seus próprios meses pendentes ou situação de pagamento, sem alterar registros. Modelo financeiro, regras de pagamento e permissões sensíveis dependem de aprovação separada. Não criar tabelas ou operações financeiras nesta fase.

## Evolução dos dados de associados

Já existem ficha única de atleta, nome normalizado, detecção assistida de possíveis duplicidades, mesclagem manual com preservação de histórico, vínculo associado–atleta e a central de pendências cadastrais. A revisão humana da base continua necessária.

- Conciliar códigos oficiais, aprimorar detecção de duplicidades e reconciliação entre associados e atletas, completude cadastral e validação de contatos.
- Planejar histórico de associação, vínculos familiares, relatórios administrativos e integração com registros financeiros futuros. Preservar uma identidade única por associado em todos os módulos.

## Melhorias dos campeonatos

- Melhor ataque, melhor defesa, artilharia, indicadores adicionais de desempenho e estatísticas históricas.
- Melhorar a navegação centrada no jogador e a integração entre perfis e participações. Preservar os cálculos existentes salvo necessidade de compatibilidade.

## Intercâmbio Clube XV e Álvares Cabral

- Planejar página institucional sobre a relação com o Clube de Natação e Regatas Álvares Cabral, em Vitória, Espírito Santo, incluindo história do intercâmbio, informações institucionais, eventos, visitas, fotos e atividades relevantes. Não implementar nesta fase.

## Repescagem e fases finais do Campão 2026

- Repescagem Adulto em 28/11/2026: 13h15, 14h10 e 15h05; Master em 29/11/2026: 08h, 08h55 e 09h50. Jogos de 40 minutos (15 + 10 + 15) e 15 minutos até o próximo jogo. Semifinais em 06/12: Master às 08h00 e 09h15; Adulto às 10h30 e 11h45. Terceiro lugar em 12/12: Master às 14h00 e Adulto às 15h15. Finais em 13/12: Master às 08h30 e Adulto às 09h45. Tolerância de 15 minutos somente para o primeiro jogo de cada dia.
- Ao gerar as partidas oficiais após o fim da classificação, gravar esses horários em `scheduledAt` e conciliar partidas já existentes, para que calendário, súmula e tela pública usem a mesma fonte. Validar conflito de campo antes da gravação.
- Evoluir a chave visual de semifinal e final para uma tabela de jogos com horários, placares e participantes reais. Confirmar as datas dessas fases antes de publicar um calendário oficial; a imagem fornecida serve como referência de estilo.
