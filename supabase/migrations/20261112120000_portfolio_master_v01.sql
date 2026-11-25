-- Complemento do Cadastro Mestre do Portfólio VG v0.1.

alter table portfolio_products add column if not exists standalone_sale text not null default 'Não informado';

alter table portfolio_products add column if not exists scope jsonb not null default '[]'::jsonb;

alter table portfolio_products add column if not exists deliverables jsonb not null default '[]'::jsonb;

alter table portfolio_products add column if not exists conclusion_criteria text not null default '';

alter table portfolio_products add column if not exists prospecting_questions jsonb not null default '[]'::jsonb;

alter table portfolio_products drop constraint if exists portfolio_products_scope_array;

alter table portfolio_products add constraint portfolio_products_scope_array check (jsonb_typeof(scope) = 'array');

alter table portfolio_products drop constraint if exists portfolio_products_deliverables_array;

alter table portfolio_products add constraint portfolio_products_deliverables_array check (jsonb_typeof(deliverables) = 'array');

alter table portfolio_products drop constraint if exists portfolio_products_prospecting_questions_array;

alter table portfolio_products add constraint portfolio_products_prospecting_questions_array check (jsonb_typeof(prospecting_questions) = 'array');



-- Carga idempotente validada: 18 Serviços e 88 Produtos.

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PES-01','Estrutura Organizacional e Carreira','GESTÃO DE PESSOAS','Estruturação','Organiza a estrutura formal da empresa, cargos, caminhos de evolução profissional e ações de desenvolvimento vinculadas à carreira, criando base para remuneração, liderança e desempenho.','Plano de Carreira é obrigatório quando a contratação comercial corresponder ao Plano de Carreira completo. Pesquisa salarial externa é opcional e pode gerar custo direto adicional.','active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PES-01';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P01','Estrutura e Organograma','Estruturação e representação da organização, áreas, relações de reporte e níveis de responsabilidade.','Sim','["Levantar a estrutura atual e desejada","Identificar áreas, cargos e relações de reporte","Propor ajustes estruturais quando necessários","Construir e validar o organograma"]'::jsonb,'["Organograma validado","Relação de áreas, cargos e linhas de reporte","Registro dos ajustes estruturais aprovados"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas unidades/empresas fazem parte do escopo?","Quantas áreas/departamentos existem?","Quantos cargos/funções existem hoje?","Existe organograma atual? Está atualizado?","Há previsão de criação, fusão ou extinção de áreas/cargos?","Quantos gestores precisam participar da validação?","A estrutura é única ou varia por unidade?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P02','Descrição de Cargos','Estruturação ou revisão das responsabilidades, requisitos e atribuições dos cargos da organização.','Sim','["Levantar informações com gestores e ocupantes","Analisar responsabilidades, interfaces e requisitos","Redigir ou revisar as descrições","Validar o conteúdo com os responsáveis"]'::jsonb,'["Descrições de cargos padronizadas e editáveis","Registro dos requisitos e responsabilidades de cada cargo","Base validada para carreira e desempenho"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos cargos distintos serão descritos?","Quantos colaboradores ocupam esses cargos?","Quantas unidades possuem variações do mesmo cargo?","Já existem descrições? Em que nível de atualização?","Quantos gestores/setores participarão das entrevistas e validações?","Há cargos administrativos, operacionais e de liderança?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01 desejável',2
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P03','Plano de Carreira','Estruturação dos níveis, trilhas e critérios de evolução profissional a partir da estrutura e das descrições de cargos validadas.','Condicional','["Analisar cargos e responsabilidades validados","Definir critérios de nivelamento e progressão","Organizar cargos em níveis e famílias quando aplicável","Construir trilhas de carreira verticais e/ou horizontais","Definir critérios de movimentação, crescimento e requisitos por nível","Validar o modelo de carreira com a gestão"]'::jsonb,'["Arquitetura de cargos e níveis","Trilhas de carreira","Critérios de progressão e movimentação","Requisitos de crescimento por cargo/nível","Mapa consolidado do Plano de Carreira"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos cargos participarão do Plano de Carreira?","Quantas famílias de cargos existem?","A empresa já utiliza níveis? Quantos?","A empresa deseja carreira vertical, horizontal ou ambas?","Existem critérios atuais de promoção?","Há exigências técnicas, certificações ou tempo mínimo por função?","Há diferenças relevantes entre unidades?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional / obrigatório no plano completo','P01 + P02',3
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P04','Plano de Cargos e Salários','Estruturação interna das faixas salariais e critérios de enquadramento associados aos cargos e níveis definidos no Plano de Carreira.','Condicional','["Consolidar cargos e níveis validados","Definir critérios de enquadramento salarial","Construir faixas/tabelas salariais","Analisar distorções internas","Incorporar pesquisa salarial externa quando contratada"]'::jsonb,'["Matriz comparativa de cargos e salários","Tabela/faixas salariais","Critérios de enquadramento e evolução remuneratória","Análise de distorções","Pesquisa salarial externa, quando contratada"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos cargos e níveis serão incluídos?","Quantos colaboradores serão analisados para enquadramento?","Será necessária pesquisa salarial externa?","Quais mercados/regiões devem ser comparados?","Existem políticas atuais de remuneração?","Benefícios ou remuneração variável entram na análise?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / condicional','P02 + P03',4
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P05','Desenvolvimento de Lideranças','Programa estruturado para desenvolver competências de gestão e liderança, combinando capacitação, reflexão e aplicação prática.','Sim','["Diagnosticar necessidades das lideranças","Definir trilha de desenvolvimento","Realizar encontros, workshops e/ou sessões individuais","Aplicar atividades práticas","Acompanhar evolução e compromissos"]'::jsonb,'["Plano/trilha de desenvolvimento","Materiais e encontros de capacitação","Planos de ação individuais ou coletivos","Relatório de acompanhamento do programa"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas lideranças participarão?","Quantos níveis de liderança existem?","Quais competências são prioritárias?","Formato individual, grupo ou híbrido?","Quantos encontros desejados?","Duração média por encontro?","Presencial, online ou híbrido?","Será necessária avaliação inicial/final?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / independente',null,5
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-01-P06','Treinamentos Corporativos','Capacitações customizadas para desenvolver conhecimentos, comportamentos ou práticas necessárias às equipes.','Sim','["Diagnosticar necessidade e público","Definir conteúdo e abordagem","Preparar materiais","Realizar treinamento","Aplicar atividade ou avaliação quando previsto"]'::jsonb,'["Plano de treinamento","Material didático","Execução do treinamento","Registro de presença e avaliação, quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual tema/competência será trabalhado?","Quantos participantes?","Quantas turmas?","Duração desejada por turma?","Presencial, online ou híbrido?","Será necessária personalização com casos da empresa?","Haverá dinâmica, avaliação ou material de apoio?","Local e necessidade de deslocamento?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / independente',null,6
from portfolio_services s cross join portfolio_products p where s.code='PES-01' and p.code='PES-01-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PES-02','Clima e Cultura','GESTÃO DE PESSOAS','Diagnóstico','Diagnostica percepções, práticas e padrões relacionados ao clima e à cultura organizacional, gerando evidências e prioridades para decisões de gestão.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PES-02';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-02-P01','Diagnóstico de Clima Organizacional','Avaliação padronizada da percepção dos colaboradores por ferramenta e entrevistas, gerando informações quantitativas e qualitativas.','Sim','["Aplicar a metodologia padrão de clima da VG","Conduzir ferramenta e entrevistas previstas","Consolidar dados quantitativos e qualitativos","Analisar resultados por dimensões e recortes acordados","Identificar pontos fortes, críticos e prioridades"]'::jsonb,'["Relatório de Diagnóstico de Clima","Resultados por dimensão e recortes acordados","Principais pontos fortes e críticos","Plano de ação recomendado"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores participarão?","Quantas unidades/áreas devem ser analisadas separadamente?","Quais recortes precisam aparecer no relatório?","Já existe pesquisa anterior para comparação?","Existe necessidade de aplicação presencial ou apoio de mobilização?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Independente',null,1
from portfolio_services s cross join portfolio_products p where s.code='PES-02' and p.code='PES-02-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-02-P02','Diagnóstico de Cultura Organizacional','Diagnóstico padronizado por entrevistas semiestruturadas para compreender valores, comportamentos e práticas predominantes.','Sim','["Alinhar cultura e comportamentos desejados","Aplicar entrevistas semiestruturadas com foco em cultura","Identificar práticas e padrões atuais","Comparar cultura atual e desejada","Definir prioridades de evolução"]'::jsonb,'["Relatório de Diagnóstico de Cultura","Comparativo cultura atual x desejada","Comportamentos prioritários","Plano de ação recomendado"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos sócios/líderes participarão do alinhamento?","Quantos colaboradores serão entrevistados?","Quantas unidades/culturas locais existem?","Missão, visão e valores já estão definidos?","Existem comportamentos desejados formalizados?","Há histórico de mudanças culturais recentes?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Independente',null,2
from portfolio_services s cross join portfolio_products p where s.code='PES-02' and p.code='PES-02-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PES-03','Desempenho','GESTÃO DE PESSOAS','Implantação / Desenvolvimento','Estrutura e implanta os instrumentos de avaliação e acompanhamento de desempenho e experiência, incluindo a camada tecnológica quando aplicável.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PES-03';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-03-P01','Avaliação de Desempenho','Estruturação e execução do ciclo de avaliação de desempenho com base nos cargos, competências e requisitos de crescimento já definidos.','Sim','["Configurar instrumentos e critérios de avaliação","Orientar avaliadores e avaliados","Acompanhar a aplicação e o preenchimento","Compilar resultados","Treinar lideranças para condução dos feedbacks","Estruturar PDIs decorrentes dos resultados"]'::jsonb,'["Instrumentos/fichas de avaliação","Resultados consolidados","Relatórios individuais e/ou gerenciais","Orientações e treinamento para feedback","Planos de Desenvolvimento Individual"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores serão avaliados?","Quantos gestores/avaliadores participarão?","Qual modelo: gestor, autoavaliação, 180° ou 360°?","Quantos critérios/competências serão avaliados?","A avaliação será por aplicativo, planilha ou formulário?","Quantos ciclos por ano?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','Estrutura Organizacional implantada',1
from portfolio_services s cross join portfolio_products p where s.code='PES-03' and p.code='PES-03-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-03-P02','Avaliação de Experiência','Avaliação estruturada do desempenho e adaptação do colaborador durante o período de experiência.','Sim','["Configurar ou aplicar instrumento existente","Orientar gestor responsável","Consolidar avaliação do período","Registrar decisão e pontos de desenvolvimento"]'::jsonb,'["Ficha/registro de avaliação de experiência","Resultado consolidado","Recomendação de efetivação/desenvolvimento conforme critérios definidos"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas admissões médias por mês?","A avaliação será em 45, 90 dias ou outro marco?","Quantos gestores participam?","Existe instrumento atual?","A VG aplica/coleta ou apenas disponibiliza e consolida?","O fluxo precisa integrar RH/DP ou sistema do cliente?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Critérios do cargo definidos',2
from portfolio_services s cross join portfolio_products p where s.code='PES-03' and p.code='PES-03-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-03-P03','Implantação do Aplicativo','Configuração e implantação do aplicativo utilizado para suportar os ciclos de avaliação de desempenho e/ou experiência.','Condicional','["Definir parâmetros e estrutura do aplicativo","Configurar usuários, perfis, formulários e ciclos","Cadastrar ou importar as bases necessárias","Realizar testes e ajustes de configuração","Apoiar a entrada em operação"]'::jsonb,'["Aplicativo configurado","Usuários e perfis cadastrados","Instrumentos/ciclos parametrizados","Registro dos testes e ajustes","Ambiente liberado para uso"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual aplicativo será utilizado?","Quantos usuários serão cadastrados?","Quantos perfis de acesso existem?","Quantos formulários/ciclos precisam ser configurados?","Existem dados a importar?","Há integrações ou customizações necessárias?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','Aplicativo selecionado / necessidade tecnológica',3
from portfolio_services s cross join portfolio_products p where s.code='PES-03' and p.code='PES-03-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-03-P04','Treinamento do Aplicativo','Capacitação dos usuários e lideranças para utilização adequada do aplicativo de avaliação.','Condicional','["Definir público e necessidades de treinamento","Preparar material de apoio","Realizar treinamento de uso","Orientar fluxos, responsabilidades e boas práticas","Esclarecer dúvidas iniciais"]'::jsonb,'["Treinamento realizado","Material de apoio/manual rápido","Registro de participantes","Orientações de uso"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos usuários precisam ser treinados?","Quantos perfis de usuário existem?","Quantas turmas serão necessárias?","Qual duração prevista por turma?","Treinamento presencial, online ou híbrido?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','P03',4
from portfolio_services s cross join portfolio_products p where s.code='PES-03' and p.code='PES-03-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PES-04','Assessoria em Gestão de Pessoas','GESTÃO DE PESSOAS','Recorrência','Serviço contínuo de apoio técnico à gestão de pessoas. A VG orienta, monitora e evolui subsistemas e práticas, enquanto a execução principal permanece com o cliente.','Contrato contínuo. Dimensionamento comercial por turnos. Prazo mínimo de referência: 6 meses.','active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PES-04';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P01','Política de Gestão de Pessoas','Acompanhamento da aplicação e evolução de uma Política de Gestão de Pessoas já existente no cliente.','Não presumida','["Revisar a aplicação da política existente","Orientar interpretações e ajustes de uso","Atualizar pontos necessários conforme evolução da empresa","Apoiar comunicação e aderência interna"]'::jsonb,'["Política atualizada quando necessário","Registro de orientações e ajustes","Recomendações de aplicação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Existe Política de Gestão de Pessoas formalizada?","Quais temas ela abrange?","Quais pontos geram dúvidas ou baixa aderência?","Quantas unidades/CNPJs utilizam a política?","Há apoio jurídico/contábil externo quando necessário?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','Política já existente no cliente',1
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P02','Monitoramento e Evolução dos Processos de Gestão de Pessoas (Subsistemas)','Monitoramento contínuo e evolução dos processos e subsistemas de Gestão de Pessoas existentes ao longo da assessoria.','Condicional','["Revisar demandas recorrentes dos subsistemas","Monitorar execução e aderência dos processos","Atualizar documentos, instrumentos e controles","Ajustar estruturas conforme mudanças do negócio","Sinalizar reestruturações de maior porte"]'::jsonb,'["Processos e documentos atualizados","Registro das alterações realizadas","Recomendações de evolução","Status periódico dos subsistemas monitorados"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quais subsistemas/processos já existem?","Quantos documentos/rotinas tendem a sofrer atualização por mês?","Quantas unidades estão no escopo?","Quais mudanças organizacionais estão previstas?","Qual frequência de acompanhamento desejada?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Subsistemas/processos existentes',2
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P03','Seleção','Apoio técnico nas etapas de seleção de candidatos, sem execução do recrutamento/captação.','Sim','["Apoiar definição de perfil e critérios","Revisar etapas de seleção","Conduzir ou apoiar entrevistas conforme contratação","Aplicar critérios/testes quando previstos","Emitir parecer ou recomendação"]'::jsonb,'["Perfil/critérios de seleção estruturados","Entrevistas e avaliações realizadas conforme escopo","Pareceres/recomendações","Registro do processo seletivo"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas vagas médias por mês?","Quais tipos de vaga: operacional, técnica ou liderança?","Quem fará a captação e triagem inicial?","Em quais etapas a VG participará?","Quantos candidatos médios por vaga chegam para seleção?","Há testes ou ferramentas específicas?","As vagas estão em uma ou várias cidades?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Candidatos captados pelo cliente ou parceiro',3
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P04','Onboarding e Integração','Suporte à preparação, atualização e aplicação do processo de integração de novos colaboradores.','Sim','["Revisar jornada de integração","Atualizar materiais","Orientar responsáveis","Apoiar aplicações quando previsto","Acompanhar melhorias do processo"]'::jsonb,'["Roteiro/checklist de onboarding atualizado","Materiais de integração","Orientações para aplicação","Registro de melhorias"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas admissões médias por mês?","Quantas unidades/cargos possuem jornadas diferentes?","Existe material atual?","A VG apenas atualiza ou também participa das integrações?","Qual duração atual da integração?","Há conteúdos obrigatórios de áreas específicas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,4
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P05','Escuta Ativa','Rotina estruturada de escuta de colaboradores para identificar percepções, conflitos, riscos e oportunidades de melhoria no ambiente de trabalho.','Sim','["Definir metodologia e frequência","Realizar escutas individuais ou em grupos","Registrar temas e recorrências","Classificar pontos críticos","Consolidar recomendações para gestão"]'::jsonb,'["Registros consolidados das escutas","Relatório periódico de temas e tendências","Sinalização de pontos críticos","Recomendações e encaminhamentos"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores serão abrangidos?","Qual frequência mensal de escuta por colaborador ou grupo?","Quantas unidades/prédios existem?","Atendimento individual, grupo ou ambos?","É necessário relatório por unidade?","Quem receberá e tratará os encaminhamentos internos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,5
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P06','Apoio a Endomarketing e Comunicação Interna','Apoio ao planejamento e organização de ações internas de comunicação, reconhecimento e engajamento.','Sim','["Planejar calendário de ações","Apoiar definição de campanhas e conteúdos","Organizar responsabilidades e cronogramas","Acompanhar execução e resultados"]'::jsonb,'["Calendário/plano de ações","Briefings e orientações de campanhas","Relatório de acompanhamento"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas ações/campanhas por mês ou trimestre?","Quantas unidades e públicos internos?","A VG cria conteúdo ou apenas planeja/orienta?","Existe equipe/design interno?","Há orçamento de mídia, brindes ou eventos?","Quais canais internos são utilizados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,6
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P07','Apoio a Lideranças e Gestão de Conflitos','Acompanhamento consultivo de gestores em situações de liderança, comunicação, desempenho e conflitos de equipe.','Sim','["Realizar reuniões de orientação","Analisar situações e alternativas","Definir planos de ação","Acompanhar encaminhamentos e evolução"]'::jsonb,'["Orientações e planos de ação","Registros de acompanhamento","Recomendações para a gestão"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas lideranças serão atendidas?","Qual frequência de encontros?","Atendimento individual, grupo ou ambos?","Existem conflitos/situações já mapeadas?","Será necessária mediação com colaboradores?","Qual duração contratual?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,7
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P07'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-04-P08','Entrevistas de Desligamento','Condução ou apoio às entrevistas de desligamento para captar causas, percepções e oportunidades de melhoria.','Sim','["Aplicar roteiro de entrevista","Registrar motivos e percepções","Classificar temas recorrentes","Consolidar recomendações"]'::jsonb,'["Registro das entrevistas","Relatório periódico de desligamentos","Análise de causas e recomendações"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos desligamentos médios por mês?","A entrevista será realizada pela VG ou pela equipe interna?","Formato online/presencial?","É necessário relatório individual e consolidado?","Quantas unidades devem ser separadas na análise?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,8
from portfolio_services s cross join portfolio_products p where s.code='PES-04' and p.code='PES-04-P08'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PES-05','Terceirização de Gestão de Pessoas','GESTÃO DE PESSOAS','Operação / Recorrência','A VG assume a execução recorrente dos processos de Gestão de Pessoas contratados como extensão especializada da empresa.','Modelo híbrido validado: Produtos + volumes estimados determinam internamente a capacidade; a proposta apresenta escopo e turnos necessários.','active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PES-05';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P01','Gestão e Planejamento das Rotinas de GP','Núcleo operacional da terceirização de Gestão de Pessoas, responsável por organizar a agenda, prioridades, demandas e rotinas da área.','Não','["Construir calendário recorrente","Organizar prioridades e demandas","Executar e acompanhar rotinas contratadas","Gerir pendências e responsáveis","Realizar reuniões de governança"]'::jsonb,'["Plano/calendário de rotinas","Controle de demandas e pendências","Relatório de execução e governança"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores e unidades?","Quantas horas/turnos semanais de atuação são esperados?","Presencial, remoto ou híbrido?","Quais rotinas serão terceirizadas?","Quantos responsáveis internos interagem com a VG?","Qual tempo mínimo contratual?","Há sazonalidades relevantes ao longo do ano?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P02','Operação de Seleção','Execução recorrente das etapas de seleção previstas no contrato, sem captação/recrutamento de candidatos.','Sim','["Receber candidatos captados pelo cliente ou parceiro","Executar triagem técnica quando aplicável","Conduzir entrevistas e etapas contratadas","Aplicar critérios/testes previstos","Apresentar pareceres e acompanhar decisão"]'::jsonb,'["Processos de seleção executados","Pareceres/shortlists de candidatos","Controle de vagas e status"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas vagas médias por mês?","Quais perfis e níveis de cargo?","Quem fará a captação dos candidatos?","Quantos candidatos médios por vaga chegam para seleção?","Existem testes obrigatórios?","Quantas cidades/unidades?","Qual SLA desejado para conclusão da seleção?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Candidatos captados pelo cliente ou parceiro',2
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P03','Onboarding e Integração','Execução recorrente do processo de integração de novos colaboradores conforme padrão definido.','Sim','["Preparar agenda e materiais","Conduzir etapas contratadas","Coordenar participantes internos","Registrar conclusão e pendências"]'::jsonb,'["Integrações realizadas","Checklist de onboarding por colaborador","Materiais atualizados","Registro de conclusão"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas admissões médias por mês?","Quantas jornadas de onboarding diferentes?","Quem participa internamente?","Quanto tempo dura cada integração?","A VG executará presencialmente?","Há múltiplas unidades?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,3
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P04','Gestão de Descrições de Cargos e Carreira','Manutenção recorrente das descrições, níveis e trilhas de carreira já implantados.','Condicional','["Atualizar cargos conforme mudanças","Revisar requisitos e responsabilidades","Ajustar níveis/trilhas quando necessário","Registrar histórico de alterações"]'::jsonb,'["Descrições e estruturas de carreira atualizadas","Registro de revisões","Recomendações de ajustes"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos cargos existentes?","Quantas alterações médias por trimestre?","Há expansão/reorganização prevista?","Quantas unidades utilizam estruturas diferentes?","Qual frequência de revisão formal desejada?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / condicional','Estrutura mínima ou projeto prévio',4
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P05','Avaliação de Experiência','Operação recorrente das avaliações do período de experiência dos novos colaboradores.','Sim','["Controlar datas de avaliação","Disponibilizar instrumentos","Cobrar e acompanhar preenchimentos","Consolidar resultados","Registrar recomendações"]'::jsonb,'["Avaliações executadas no prazo","Registros consolidados","Controle de colaboradores avaliados"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas admissões médias por mês?","Quais marcos de avaliação?","Quantos gestores avaliadores?","A VG faz cobrança e consolidação?","Existe sistema ou instrumento atual?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Critérios do cargo definidos',5
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P06','Gestão do Ciclo de Desempenho','Operação recorrente dos ciclos de avaliação de desempenho já estruturados.','Condicional','["Planejar ciclo","Atualizar base e instrumentos","Acompanhar aplicação","Consolidar resultados","Apoiar feedbacks e PDIs","Controlar plano pós-avaliação"]'::jsonb,'["Ciclos executados","Resultados consolidados","Relatórios e PDIs","Controle de pendências"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores?","Quantos ciclos anuais?","Quantos avaliadores?","Qual modelo de avaliação?","Quantos instrumentos diferentes?","A VG conduz feedback?","Qual ferramenta/sistema é utilizado?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / condicional','Base de cargos e ferramenta de avaliação',6
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P07','Clima e Escuta Contínua','Rotina recorrente de monitoramento do clima e percepção dos colaboradores, combinando escuta ativa e diagnósticos periódicos quando contratados.','Condicional','["Executar escutas conforme frequência","Consolidar temas","Aplicar diagnóstico periódico quando previsto","Apresentar tendências e ações recomendadas"]'::jsonb,'["Relatórios periódicos de escuta","Diagnóstico periódico quando contratado","Mapa de temas recorrentes","Recomendações de ação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores/unidades?","Qual frequência de escuta?","Quantos turnos por unidade?","Haverá diagnóstico de clima anual?","Qual formato de relatório?","Quem recebe e trata encaminhamentos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional / condicional','Periodicidade e metodologia definidas',7
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P07'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P08','Entrevistas de Desligamento','Execução recorrente das entrevistas de desligamento e consolidação dos motivos de saída.','Sim','["Agendar e realizar entrevistas","Registrar informações","Classificar causas","Consolidar tendências"]'::jsonb,'["Entrevistas realizadas","Relatórios individuais quando previstos","Relatório consolidado de causas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos desligamentos médios por mês?","Quantas unidades?","Formato presencial/online?","Relatório individual é necessário?","Periodicidade do relatório consolidado?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,8
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P08'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P09','Endomarketing e Comunicação Interna','Planejamento e execução recorrente das ações de endomarketing e comunicação interna previstas no contrato.','Sim','["Planejar calendário","Criar/organizar ações e campanhas conforme escopo","Coordenar aprovações e fornecedores","Acompanhar execução"]'::jsonb,'["Calendário de ações","Campanhas/ações executadas dentro do escopo","Relatório de execução"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas ações por mês?","Quantas unidades/públicos?","A VG cria peças ou coordena terceiro/equipe interna?","Existe orçamento por ação?","Há eventos presenciais?","Quais canais são utilizados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional',null,9
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P09'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PES-05-P10','Governança, Relatórios e Indicadores de GP','Camada obrigatória de controle da terceirização, consolidando execução, pendências e indicadores de Gestão de Pessoas.','Não','["Definir indicadores e rotina de reporte","Consolidar dados dos produtos contratados","Realizar reunião de governança","Registrar decisões e planos de ação"]'::jsonb,'["Painel/relatório periódico de GP","Status das rotinas contratadas","Indicadores e pontos de atenção","Plano de ação e decisões"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual frequência de reporte?","Quais indicadores são prioritários?","Quantas unidades precisam de visão separada?","Quem participa da reunião de governança?","Existem dados/sistemas para alimentar os indicadores?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',10
from portfolio_services s cross join portfolio_products p where s.code='PES-05' and p.code='PES-05-P10'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-01','Diagnóstico Empresarial','ESTRATÉGIA','Entrada','Diagnóstico integrado que identifica maturidade, problemas, riscos e prioridades nas dimensões Estratégia, Cliente/Comercial, Pessoas, Processos e Financeiro.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-01';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-01-P01','Diagnóstico Empresarial Integrado','Diagnóstico amplo da empresa para identificar nível de maturidade, principais problemas, riscos e prioridades de atuação nas frentes de Estratégia, Pessoas, Processos e Financeiro.','Sim','["Realizar levantamento com sócios e gestores","Analisar informações, documentos e indicadores disponíveis","Avaliar as principais dimensões de gestão","Priorizar problemas e oportunidades","Construir direcionamento inicial de atuação"]'::jsonb,'["Relatório de Diagnóstico Empresarial","Mapa de prioridades e riscos","Recomendações por vertical","Plano macro de ação e próximos projetos recomendados"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas empresas/CNPJs e unidades serão analisadas?","Quantos sócios e gestores participarão?","Quantas áreas/departamentos existem?","Qual número de colaboradores?","Quais informações e indicadores já estão disponíveis?","Haverá visitas presenciais? Quantas unidades?","Existe alguma frente prioritária a ser aprofundada?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='EST-01' and p.code='EST-01-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-02','Planejamento e Direcionamento Estratégico','ESTRATÉGIA','Estruturação','Transforma diagnóstico e direcionadores em objetivos, prioridades, ações e modelo de acompanhamento estratégico.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-02';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P01','Diagnóstico Estratégico e Análise de Cenários','Análise da situação estratégica atual da empresa, considerando contexto interno, ambiente externo, desafios, oportunidades e riscos relevantes.','Sim','["Levantar visão da liderança","Analisar cenário interno e externo","Mapear forças, fragilidades, oportunidades e ameaças","Identificar temas estratégicos prioritários"]'::jsonb,'["Diagnóstico estratégico","Análises de cenário","Mapa de temas prioritários","Síntese de riscos e oportunidades"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos sócios/gestores participarão?","Quantas unidades/negócios compõem a empresa?","Quantos mercados/segmentos são atendidos?","Existe planejamento anterior?","Quais dados de mercado e desempenho estão disponíveis?","Será necessária pesquisa externa complementar?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P02','Diretrizes Estratégicas','Definição ou revisão dos elementos que orientam as decisões de longo prazo da organização, como propósito, missão, visão, valores e direcionadores.','Condicional','["Revisar elementos existentes","Conduzir alinhamento com lideranças","Definir ou atualizar diretrizes","Validar linguagem e aplicação prática"]'::jsonb,'["Missão, visão, valores e/ou propósito validados","Direcionadores estratégicos formalizados","Documento síntese das diretrizes"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quais diretrizes já existem?","Quantos decisores participarão?","Há divergências relevantes entre sócios?","Quantas unidades/marcas precisam ser contempladas?","Será necessário envolver colaboradores na construção?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',2
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P03','Objetivos, Prioridades e Mapa Estratégico','Transformação das diretrizes em objetivos estratégicos organizados por prioridades e relações de causa e efeito.','Condicional','["Definir objetivos estratégicos","Priorizar temas","Organizar objetivos por perspectiva/eixo","Construir mapa estratégico","Validar coerência e foco"]'::jsonb,'["Mapa estratégico","Objetivos e prioridades definidos","Relações entre objetivos e direcionadores"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos objetivos a empresa pretende trabalhar?","Quantas áreas precisam estar representadas?","Existe metodologia preferida, como BSC ou outra?","Quantos decisores participarão dos workshops?","Há planejamento vigente a ser aproveitado?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01 + P02',3
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P04','Plano de Ação Estratégico','Desdobramento dos objetivos estratégicos em iniciativas, responsáveis, prazos e ações executáveis.','Condicional','["Definir iniciativas prioritárias","Desdobrar ações","Definir responsáveis e prazos","Estabelecer marcos de acompanhamento"]'::jsonb,'["Plano de ação estratégico","Matriz de responsáveis e prazos","Cronograma macro de execução"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos objetivos estratégicos serão desdobrados?","Quantas áreas/responsáveis estarão envolvidos?","Qual horizonte do plano: anual, semestral, outro?","A empresa já possui iniciativas em andamento?","Qual nível de detalhamento esperado das ações?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P03',4
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P05','OKRs e KPIs Estratégicos','Estruturação de indicadores, metas e resultados-chave para acompanhar o desempenho da estratégia.','Sim','["Definir indicadores e resultados-chave","Estabelecer fórmulas, metas, fontes e responsáveis","Construir rotina de apuração","Validar capacidade de mensuração"]'::jsonb,'["Matriz de OKRs/KPIs","Ficha técnica dos indicadores","Metas e responsáveis","Modelo de acompanhamento"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos objetivos/áreas serão monitorados?","Quantos indicadores já existem?","Quais sistemas/fontes fornecem os dados?","Qual frequência de apuração?","Existem metas históricas?","Quantas pessoas participarão da definição?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P03 desejável',5
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-02-P06','Modelo de Acompanhamento da Estratégia','Definição dos rituais, responsabilidades e instrumentos para garantir acompanhamento contínuo da estratégia após sua formulação.','Condicional','["Definir agenda de acompanhamento","Estruturar pauta e relatórios","Definir responsáveis e fluxo de atualização","Estabelecer tratamento de desvios"]'::jsonb,'["Calendário de governança estratégica","Modelo de reunião e pauta","Painel/relatório de acompanhamento","Fluxo de decisões e planos de ação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual frequência de acompanhamento desejada?","Quantos participantes do ritual?","Existe conselho/comitê atual?","Quais indicadores serão acompanhados?","Qual ferramenta será usada para registrar ações e decisões?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P03 + P04',6
from portfolio_services s cross join portfolio_products p where s.code='EST-02' and p.code='EST-02-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-03','Governança e Gestão por Resultados','ESTRATÉGIA','Governança / Recorrência','Estrutura e acompanha indicadores, conselho e rituais de gestão voltados à tomada de decisão e execução dos planos de ação.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-03';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-03-P01','Estruturação de OKRs e KPIs','Criação ou revisão de um sistema de indicadores e metas para suportar a governança e a gestão por resultados.','Sim','["Mapear objetivos de gestão","Definir indicadores e metas","Estruturar fontes, fórmulas e responsáveis","Criar rotina de coleta e atualização"]'::jsonb,'["Matriz de indicadores e metas","Fichas técnicas","Modelo de painel","Rotina de apuração"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas áreas serão monitoradas?","Quantos indicadores existem hoje?","Quais sistemas armazenam os dados?","Qual frequência de atualização?","Há metas atuais?","Qual nível de automação desejado?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','obrigatório quando o cliente não possui indicadores adequados',1
from portfolio_services s cross join portfolio_products p where s.code='EST-03' and p.code='EST-03-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-03-P02','Estruturação do Conselho de Gestão','Criação da estrutura de governança para reuniões periódicas de análise de resultados, decisões e acompanhamento de ações.','Sim','["Definir objetivo e escopo do conselho","Definir participantes e responsabilidades","Estruturar calendário, pauta e informações necessárias","Definir fluxo de decisões e acompanhamento"]'::jsonb,'["Regimento/modelo de funcionamento do conselho","Calendário e pauta padrão","Papéis e responsabilidades","Modelo de ata e plano de ação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos participantes terão assento?","Qual frequência desejada?","Já existem indicadores adequados?","Quais áreas deverão reportar resultados?","Existe conselho/comitê atual?","Qual duração média esperada das reuniões?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Produto principal','indicadores adequados já existentes ou contratação de EST-03-P01',2
from portfolio_services s cross join portfolio_products p where s.code='EST-03' and p.code='EST-03-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-03-P03','Acompanhamento do Conselho de Gestão','Participação recorrente da VG na preparação, condução e acompanhamento das reuniões do Conselho de Gestão.','Condicional','["Preparar informações e pauta","Conduzir ou apoiar reuniões","Analisar resultados e desvios","Registrar decisões","Acompanhar planos de ação"]'::jsonb,'["Reuniões de conselho realizadas","Atas e decisões","Status dos indicadores","Planos de ação acompanhados"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual frequência das reuniões?","Qual duração média?","Quantos participantes?","Quantos indicadores serão analisados?","A VG fará preparação de dados ou apenas análise?","Qual duração contratual do acompanhamento?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','P02 ou conselho já existente',3
from portfolio_services s cross join portfolio_products p where s.code='EST-03' and p.code='EST-03-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-03-P04','Rituais de Gestão e Planos de Ação','Estruturação e acompanhamento de rotinas gerenciais para transformar indicadores e decisões em ações monitoradas.','Condicional','["Definir rituais e cadências","Estruturar modelo de plano de ação","Definir responsáveis","Acompanhar prazos e bloqueios"]'::jsonb,'["Calendário de rituais","Modelo de plano de ação","Controle de ações e pendências","Relatório de acompanhamento"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas áreas participarão?","Quantos rituais diferentes serão criados?","Qual frequência?","Quantos gestores participam?","Existe ferramenta para gestão de ações?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P01 e/ou P02',4
from portfolio_services s cross join portfolio_products p where s.code='EST-03' and p.code='EST-03-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-04','Gestão Comercial','ESTRATÉGIA','Estruturação / Implantação','Organiza direcionamento, operação, regras, metas e acompanhamento da gestão comercial.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-04';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-04-P01','Direcionamento Estratégico Comercial','Definição das prioridades, objetivos e diretrizes que orientarão a atuação comercial da empresa.','Sim','["Analisar cenário comercial atual","Definir prioridades e objetivos","Revisar segmentos, canais e proposta de atuação","Estabelecer direcionadores comerciais"]'::jsonb,'["Diagnóstico/direcionamento comercial","Objetivos e prioridades comerciais","Recomendações de canais/segmentos"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos produtos/serviços a empresa comercializa?","Quantos canais de venda?","Quantos segmentos/clientes-alvo?","Quantos vendedores/unidades comerciais?","Existem metas e dados históricos?","Há estratégia comercial documentada?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='EST-04' and p.code='EST-04-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-04-P02','Estruturação da Operação Comercial','Organização dos processos, papéis, ferramentas e etapas necessárias para executar a estratégia comercial.','Condicional','["Mapear jornada e funil comercial","Definir etapas, papéis e responsabilidades","Revisar ferramentas e registros","Padronizar rotina de gestão comercial"]'::jsonb,'["Fluxo/processo comercial","Papéis e responsabilidades","Funil e etapas padronizadas","Rotinas e controles comerciais"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos vendedores/equipes?","Quantos canais e tipos de venda?","Existe CRM? Qual?","Quantas etapas possui o funil atual?","Há equipes em diferentes unidades?","Existem pré-venda, venda e pós-venda separados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',2
from portfolio_services s cross join portfolio_products p where s.code='EST-04' and p.code='EST-04-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-04-P03','Política Comercial','Formalização das regras que orientam preços, descontos, negociação, metas, comissionamento, responsabilidades e condições comerciais.','Sim','["Levantar regras atuais","Definir alçadas e critérios","Estruturar regras de negociação e exceção","Validar e formalizar política"]'::jsonb,'["Política Comercial editável","Matriz de alçadas e regras","Critérios de desconto, negociação e comissionamento quando incluídos"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos canais/equipes comerciais?","Quantas categorias de produto/serviço têm regras diferentes?","Existem descontos e alçadas atuais?","Há comissão/premiação?","Quantos níveis de aprovação?","A política precisa contemplar representantes/franquias/unidades?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P02 desejável',3
from portfolio_services s cross join portfolio_products p where s.code='EST-04' and p.code='EST-04-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-04-P04','Metas e Indicadores Comerciais','Definição de metas e indicadores para acompanhar produtividade, conversão, receita e eficiência do processo comercial.','Sim','["Selecionar KPIs","Definir metas","Estruturar fórmula e fonte","Criar rotina de acompanhamento"]'::jsonb,'["Matriz de indicadores comerciais","Metas e responsáveis","Modelo de painel/relatório"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos vendedores/equipes?","Quais dados históricos existem?","Quantos canais?","Qual frequência de acompanhamento?","Há CRM estruturado?","As metas serão individuais, por equipe ou ambos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P01 + P02 desejáveis',4
from portfolio_services s cross join portfolio_products p where s.code='EST-04' and p.code='EST-04-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-04-P05','Implantação e Acompanhamento da Gestão Comercial','Acompanhamento da aplicação prática da estrutura comercial definida, apoiando equipe e liderança na adoção dos novos processos e controles.','Condicional','["Planejar implantação","Orientar equipe","Acompanhar execução","Monitorar indicadores e adesão","Ajustar rotinas"]'::jsonb,'["Plano de implantação","Acompanhamento de execução","Registro de ajustes","Relatório de evolução"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos vendedores/gestores serão acompanhados?","Qual duração desejada do acompanhamento?","Qual frequência de reuniões?","Quantas unidades?","A implantação será presencial, remota ou híbrida?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P02 + P04',5
from portfolio_services s cross join portfolio_products p where s.code='EST-04' and p.code='EST-04-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-05','Desenvolvimento de Negócios','ESTRATÉGIA','Diagnóstico / Estruturação','Apoia decisões de expansão, novos negócios e mercado por meio de pesquisa e estruturação do Plano de Negócios.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-05';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-05-P01','Pesquisa de Mercado','Levantamento e análise de informações de mercado, concorrentes, clientes e oportunidades para apoiar decisões de posicionamento ou expansão.','Sim','["Definir problema e escopo da pesquisa","Selecionar fontes e metodologia","Levantar dados","Analisar concorrência e mercado","Consolidar recomendações"]'::jsonb,'["Relatório de pesquisa de mercado","Análise concorrencial","Principais oportunidades e riscos","Recomendações"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual mercado/segmento será pesquisado?","Qual região geográfica?","Quantos concorrentes devem ser analisados?","Será necessária pesquisa primária com clientes? Quantos?","Quais temas precisam ser investigados?","Existem bases pagas/terceiros necessários?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Alternativo (mín. 1)',null,1
from portfolio_services s cross join portfolio_products p where s.code='EST-05' and p.code='EST-05-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-05-P02','Plano de Negócios','Estruturação integrada do modelo de negócio, operação, mercado, projeções e viabilidade para orientar implantação, expansão ou investimento.','Sim','["Definir modelo e proposta de valor","Analisar mercado","Estruturar operação e recursos","Projetar receitas, custos e investimentos","Simular cenários e riscos"]'::jsonb,'["Plano de Negócios","Modelo operacional","Projeções econômico-financeiras","Cenários e análise de viabilidade quando contratada"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Negócio novo ou expansão?","Quantos produtos/serviços?","Quantas unidades previstas?","Qual horizonte de projeção?","Existem dados históricos?","Será necessária Pesquisa de Mercado?","Quais investimentos iniciais são previstos?","A análise de viabilidade/cenários será incluída?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Alternativo (mín. 1)',null,2
from portfolio_services s cross join portfolio_products p where s.code='EST-05' and p.code='EST-05-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('EST-06','Mentoria Estratégica','ESTRATÉGIA','Recorrência','Acompanhamento recorrente de sócios e gestores para análise de decisões, cenários e prioridades.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='EST-06';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('EST-06-P01','Ciclo de Mentoria Estratégica','Acompanhamento recorrente de sócios ou gestores para análise de decisões, cenários, prioridades e desafios de gestão.','Sim','["Realizar encontros periódicos","Analisar temas e dados trazidos pela gestão","Construir alternativas e recomendações","Definir e acompanhar ações"]'::jsonb,'["Encontros de mentoria","Direcionamentos e recomendações","Planos de ação e registros de decisões"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas pessoas participarão?","Quantas horas/encontros por mês?","Qual duração de cada encontro?","Qual período contratual?","Presencial, online ou híbrido?","Há temas prioritários já conhecidos?","Será necessário trabalho analítico entre encontros?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='EST-06' and p.code='EST-06-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PRO-01','Arquitetura de Processos','PROCESSOS','Estruturação','Estrutura a lógica operacional de uma operação nova ou ainda não definida, da cadeia de valor à implantação inicial.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PRO-01';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-01-P01','Arquitetura do Negócio e Cadeia de Valor','Estruturação da lógica operacional do negócio, definindo como valor é criado, entregue e suportado e quais macroprocessos sustentam a operação.','Condicional','["Alinhar diretrizes do negócio","Construir cadeia de valor","Identificar macroprocessos","Definir interfaces entre áreas"]'::jsonb,'["Cadeia de valor","Mapa de macroprocessos","Diretrizes de integração entre áreas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas unidades/negócios serão incluídos?","Quantas áreas existem ou existirão?","Negócio já opera ou está em implantação?","Quantos produtos/serviços são entregues?","Quantos sócios/gestores participarão dos workshops?","Há modelo operacional atual a aproveitar?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','Diretrizes do negócio definidas',1
from portfolio_services s cross join portfolio_products p where s.code='PRO-01' and p.code='PRO-01-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-01-P02','Estrutura Funcional e Matriz de Responsabilidades','Definição da estrutura funcional necessária para operar os processos e da distribuição de responsabilidades entre funções e áreas.','Condicional','["Definir papéis e funções","Estruturar organograma funcional","Mapear responsabilidades por processo","Validar sobreposições e lacunas"]'::jsonb,'["Organograma funcional","Matriz de responsabilidades","Definição de papéis por macroprocesso"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas áreas e funções?","Quantos cargos-chave?","Quantos processos devem entrar na matriz?","Já existe organograma?","Há terceirizados/fornecedores envolvidos?","Existem múltiplas unidades com papéis diferentes?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',2
from portfolio_services s cross join portfolio_products p where s.code='PRO-01' and p.code='PRO-01-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-01-P03','Modelagem e Documentação de Processos','Desenho detalhado dos processos necessários à operação, incluindo etapas, regras, responsáveis, sistemas e documentos.','Condicional','["Modelar fluxos","Definir regras de negócio","Identificar sistemas e documentos","Criar checklists e controles","Validar com responsáveis"]'::jsonb,'["Fluxogramas","Manual de Processos","Regras de negócio","Matriz de responsabilidades/checklists quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos serão modelados?","Quantas áreas participam?","Quantos sistemas/ferramentas se integram?","Qual nível de detalhamento esperado?","Há subprocessos relevantes?","Quantos responsáveis precisam ser entrevistados/validar?","Será necessária observação presencial?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01 + P02',3
from portfolio_services s cross join portfolio_products p where s.code='PRO-01' and p.code='PRO-01-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-01-P04','Homologação e Implantação Inicial','Validação e aplicação inicial dos processos definidos, garantindo que a estrutura desenhada seja compreendida e passe a operar na prática.','Condicional','["Homologar processos com decisores","Planejar entrada em operação","Apoiar implantação inicial","Monitorar dificuldades","Realizar ajustes finos"]'::jsonb,'["Processos homologados","Plano de implantação","Registro de ajustes","Status inicial de aderência"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos serão implantados?","Quantas áreas/unidades serão afetadas?","Qual data de entrada em operação?","Quantos responsáveis participarão?","Será necessária presença em campo?","Quantos ciclos de ajuste/validação são esperados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P03',4
from portfolio_services s cross join portfolio_products p where s.code='PRO-01' and p.code='PRO-01-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-01-P05','Treinamento Operacional','Capacitação das equipes para executar os processos, regras e controles definidos no projeto.','Condicional','["Preparar conteúdo","Organizar turmas","Realizar treinamento","Esclarecer dúvidas","Aplicar avaliação/prática quando prevista"]'::jsonb,'["Treinamentos realizados","Materiais de apoio","Registro de participantes","Avaliação de aprendizagem quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores?","Quantas turmas?","Quantos processos serão treinados?","Duração por turma?","Presencial/online?","Quantas unidades?","Há necessidade de material específico por função?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P03/P04',5
from portfolio_services s cross join portfolio_products p where s.code='PRO-01' and p.code='PRO-01-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PRO-02','Otimização e Redesenho de Processos','PROCESSOS','Diagnóstico / Redesenho','Mapeia a operação existente, redesenha processos e implanta melhorias estruturadas.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PRO-02';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-02-P01','Diagnóstico e Mapeamento As-Is','Levantamento detalhado de como os processos existentes são executados atualmente, identificando etapas, responsáveis, sistemas, documentos, gargalos e riscos.','Sim','["Observar e entrevistar responsáveis","Mapear fluxo atual","Registrar regras e exceções","Identificar gargalos, retrabalho e riscos"]'::jsonb,'["Mapas As-Is","Diagnóstico de problemas e riscos","Registro de responsabilidades e sistemas atuais"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos serão analisados?","Quantas áreas/unidades participam?","Quantas pessoas precisam ser entrevistadas?","É necessária observação in loco?","Quantos sistemas/documentos estão envolvidos?","Há processos com grande volume de exceções?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','Processo em operação',1
from portfolio_services s cross join portfolio_products p where s.code='PRO-02' and p.code='PRO-02-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-02-P02','Redesenho To-Be','Redesenho dos processos atuais para eliminar gargalos, reduzir riscos e melhorar integração, controle e eficiência.','Condicional','["Analisar causas dos problemas","Definir melhorias","Redesenhar fluxos","Revisar responsabilidades, controles e integrações","Validar cenário futuro"]'::jsonb,'["Mapas To-Be","Lista de melhorias aprovadas","Regras e controles revisados","Plano de transição"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos serão redesenhados?","Qual nível de mudança esperado?","Haverá mudança de sistema/ferramenta?","Quantas áreas serão impactadas?","Existem restrições legais/operacionais?","Quantos ciclos de validação serão necessários?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',2
from portfolio_services s cross join portfolio_products p where s.code='PRO-02' and p.code='PRO-02-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-02-P03','Modelagem e Documentação de Processos','Formalização dos processos redesenhados em fluxos, manuais, regras e instrumentos de operação.','Condicional','["Documentar processos aprovados","Detalhar regras e responsabilidades","Criar checklists/controles","Organizar materiais editáveis"]'::jsonb,'["Fluxogramas finais","Manual de Processos","Checklists e controles","Matriz de responsabilidades quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos/documentos?","Qual nível de detalhamento?","Quantos checklists/controles serão necessários?","Existe padrão documental do cliente?","Quantas revisões/validações previstas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P02',3
from portfolio_services s cross join portfolio_products p where s.code='PRO-02' and p.code='PRO-02-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-02-P04','Homologação e Implantação Inicial','Validação e implantação dos processos redesenhados na rotina existente.','Condicional','["Homologar desenho final","Planejar implantação","Acompanhar aplicação","Corrigir desvios iniciais","Validar funcionamento"]'::jsonb,'["Processos homologados","Plano de implantação","Registro de ajustes","Relatório inicial de implantação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos e áreas?","Qual prazo de implantação?","Quantas unidades?","Quantos acompanhamentos presenciais/remotos?","Há necessidade de piloto antes da expansão?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P03',4
from portfolio_services s cross join portfolio_products p where s.code='PRO-02' and p.code='PRO-02-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-02-P05','Treinamento Operacional','Capacitação das equipes para executar os processos redesenhados.','Condicional','["Preparar treinamento","Realizar turmas","Orientar uso de materiais e controles","Avaliar entendimento"]'::jsonb,'["Treinamentos realizados","Materiais de apoio","Registros de participação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos colaboradores?","Quantas turmas/unidades?","Quantos processos entram no treinamento?","Qual duração?","Presencial ou online?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P03/P04',5
from portfolio_services s cross join portfolio_products p where s.code='PRO-02' and p.code='PRO-02-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('PRO-03','Governança e Melhoria Contínua de Processos','PROCESSOS','Monitoramento','Audita aderência, monitora correções e acompanha planos de ação de processos já estruturados.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='PRO-03';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-03-P01','Auditoria de Processos','Avaliação da aderência entre os processos definidos e a execução real, identificando desvios, riscos e oportunidades de melhoria.','Condicional','["Revisar padrões definidos","Observar execução","Coletar evidências","Identificar não conformidades","Analisar causas e recomendações"]'::jsonb,'["Relatório de Auditoria de Processos","Registro de desvios e evidências","Mapa de riscos","Plano de ação corretivo"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos processos serão auditados?","Quantas unidades?","Quantos pontos/amostras por processo?","Qual frequência da auditoria?","Será necessário trabalho presencial?","Existem checklists/padrões formalizados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','projeto anterior ou processos previamente estruturados',1
from portfolio_services s cross join portfolio_products p where s.code='PRO-03' and p.code='PRO-03-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-03-P02','Reauditoria e Monitoramento de Aderência','Ciclo posterior à auditoria para verificar correções, reincidências e evolução da aderência aos processos.','Condicional','["Revisar plano de ação anterior","Verificar evidências de correção","Reavaliar pontos críticos","Atualizar status de aderência"]'::jsonb,'["Relatório de reauditoria","Status das não conformidades","Registro de reincidências","Recomendações adicionais"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos itens/não conformidades serão reavaliados?","Quantos processos/unidades?","Qual intervalo entre auditoria e reauditoria?","Quantos ciclos de monitoramento serão contratados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P01',2
from portfolio_services s cross join portfolio_products p where s.code='PRO-03' and p.code='PRO-03-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('PRO-03-P03','Acompanhamento de Planos de Ação','Governança da execução dos planos de ação originados de auditorias, melhorias ou projetos de processos.','Condicional','["Organizar ações e responsáveis","Acompanhar prazos","Cobrar evidências","Tratar bloqueios","Reportar evolução"]'::jsonb,'["Plano de ação atualizado","Relatório de status","Registro de bloqueios e decisões"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas ações serão acompanhadas?","Quantos responsáveis?","Qual frequência de acompanhamento?","Qual duração do ciclo?","Haverá reuniões por área ou consolidadas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','plano de ação definido',3
from portfolio_services s cross join portfolio_products p where s.code='PRO-03' and p.code='PRO-03-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('FIN-01','Consultoria Financeira','FINANCEIRO','Estruturação','Estrutura ou reorganiza a gestão financeira, criando bases gerenciais, modelos e indicadores para apoiar decisões.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='FIN-01';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P01','Diagnóstico Financeiro','Avaliação estruturada da gestão financeira atual para identificar nível de organização, qualidade dos controles, riscos, lacunas e prioridades de melhoria.','Sim','["Levantar rotinas, sistemas e responsáveis","Revisar controles e informações financeiras","Analisar qualidade das bases e classificações","Identificar riscos, gargalos e oportunidades","Priorizar ações de melhoria"]'::jsonb,'["Relatório de Diagnóstico Financeiro","Mapa de riscos e pontos de atenção","Recomendações priorizadas","Plano macro de ação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas empresas/CNPJs e unidades?","Quantas contas bancárias/cartões/caixas?","Quantos sistemas financeiros são utilizados?","Qual volume médio mensal de lançamentos?","Existem controles de contas a pagar/receber?","Existe DRE/Fluxo de Caixa atual?","Quantos meses de histórico estão disponíveis?","Será necessário acesso presencial ou remoto aos processos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P02','Plano de Contas Gerencial','Estruturação ou revisão da lógica de classificação das receitas, custos, despesas e demais movimentações financeiras para suportar análises gerenciais consistentes.','Sim','["Analisar categorias atuais","Definir estrutura de grupos e contas","Mapear regras de classificação","Validar com a gestão","Preparar orientação de uso"]'::jsonb,'["Plano de Contas Gerencial validado","Regras de categorização","Mapa de correspondência quando houver estrutura anterior"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas categorias/contas existem hoje?","Existe Plano de Contas atual?","Quantas unidades/centros de custo precisam ser considerados?","Existem diferentes linhas de negócio?","Há necessidade de integração com contabilidade/ERP?","Quantos meses de lançamentos serão usados para validar a estrutura?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01 desejável',2
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P03','Modelo de Fluxo de Caixa','Construção de um modelo gerencial replicável para registrar, projetar e acompanhar entradas, saídas e disponibilidade financeira.','Sim','["Definir estrutura do modelo","Organizar fontes de entrada e saída","Definir periodicidade e horizonte","Configurar visão realizada/projetada conforme escopo","Validar utilização com a gestão"]'::jsonb,'["Modelo de Fluxo de Caixa replicável","Regras de alimentação e atualização","Estrutura de acompanhamento gerencial"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas contas bancárias/caixas serão consolidadas?","Quantas unidades/centros de custo?","Qual horizonte de projeção desejado?","Qual periodicidade de atualização?","Existem contas a pagar/receber estruturadas?","O modelo precisa separar realizado e projetado?","Qual ferramenta será utilizada?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P02',3
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P04','DRE Gerencial Histórica','Reconstrução do resultado gerencial de períodos anteriores mediante recategorização dos lançamentos conforme o Plano de Contas validado.','Sim','["Receber e organizar base histórica","Revisar e recategorizar movimentações","Tratar inconsistências","Consolidar DRE por período e centros de custo quando aplicável"]'::jsonb,'["DRE Gerencial histórica do período contratado","Base recategorizada","Registro de ajustes e premissas relevantes"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos blocos de 6 meses serão reconstruídos?","Qual volume médio de lançamentos por mês?","Quantas contas bancárias/cartões/caixas?","Quantos centros de custo/unidades?","Qual qualidade das bases históricas?","Existem documentos/extratos para conferência?","Há necessidade de rateios entre unidades?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P02 + base histórica disponível',4
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P05','Modelo de DRE Gerencial','Estruturação do modelo de Demonstração do Resultado Gerencial que será replicado nos períodos seguintes.','Sim','["Definir estrutura de receitas, custos e despesas","Relacionar Plano de Contas à DRE","Definir centros de custo/visões","Construir modelo e validar leitura gerencial"]'::jsonb,'["Modelo de DRE Gerencial","Regras de composição","Visões por unidade/centro de custo quando contratadas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas unidades/centros de custo?","Quantas linhas de negócio?","Existe DRE atual?","Qual nível de detalhamento desejado?","Há necessidade de consolidado + DRE por unidade?","Existem rateios gerenciais necessários?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P02',5
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P06','Indicadores Financeiros','Definição dos indicadores financeiros prioritários para acompanhar desempenho, liquidez, margem, estrutura de custos e demais resultados relevantes.','Sim','["Selecionar indicadores","Definir fórmulas e fontes","Estabelecer frequência e responsáveis","Definir metas/referências quando disponíveis","Construir matriz de acompanhamento"]'::jsonb,'["Matriz de Indicadores Financeiros","Fichas de cálculo e fontes","Modelo de acompanhamento"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quais objetivos financeiros são prioritários?","Quantas unidades/linhas de negócio?","Quais dados estão disponíveis?","Qual frequência de acompanhamento?","Existem metas ou referências históricas?","Quantos indicadores a gestão deseja acompanhar?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P03/P05 e dados disponíveis',6
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-01-P07','Plano de Ação Financeiro','Consolidação das ações necessárias para corrigir fragilidades e desenvolver a gestão financeira após o diagnóstico e demais entregas.','Não','["Priorizar problemas e oportunidades","Definir ações, responsáveis e prazos","Relacionar ações aos riscos e resultados","Validar prioridades com a gestão"]'::jsonb,'["Plano de Ação Financeiro priorizado","Responsáveis, prazos e marcos","Registro de prioridades"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos pontos críticos foram identificados?","Quantas áreas/responsáveis estarão envolvidos?","Qual horizonte de implementação?","Há ações dependentes de sistemas ou terceiros?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01',7
from portfolio_services s cross join portfolio_products p where s.code='FIN-01' and p.code='FIN-01-P07'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('FIN-02','Acompanhamento Financeiro Gerencial','FINANCEIRO','Recorrência','Acompanha tecnicamente uma estrutura financeira já implantada, com análises periódicas, revisão de controles e evolução do plano de ação.','Serviço dependente de estrutura financeira previamente implantada. Prazo mínimo de referência: 6 meses.','active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='FIN-02';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P01','Análise Periódica de DRE e Fluxo de Caixa','Acompanhamento recorrente dos demonstrativos financeiros já estruturados para apoiar interpretação dos resultados e tomada de decisão.','Não','["Revisar DRE e Fluxo de Caixa do período","Analisar variações e tendências","Identificar pontos de atenção","Preparar e realizar reunião de análise"]'::jsonb,'["Análise periódica de resultados","Relatório/pauta gerencial","Recomendações e pontos de atenção"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual frequência: mensal, quinzenal ou outra?","Quantas empresas/unidades?","Quantas DREs/visões serão analisadas?","Quem prepara os dados antes da análise?","Qual volume/complexidade das informações?","Quantos participantes da reunião?","Qual período contratual? (referência mínima: 6 meses)"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','Diagnóstico/Consultoria Financeira concluída e dados periódicos disponíveis',1
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P02','Indicadores e Análise Gerencial','Acompanhamento recorrente dos indicadores financeiros e apoio à gestão na interpretação dos resultados.','Não','["Atualizar/analisar indicadores","Comparar metas e histórico","Investigar desvios relevantes","Recomendar ações"]'::jsonb,'["Painel/relatório de indicadores","Análise de desvios","Recomendações gerenciais"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos indicadores?","Qual frequência de apuração?","Quantas unidades/centros de custo?","Os dados chegam prontos ou precisam ser consolidados?","Existem metas definidas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','dados confiáveis',2
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P03','Acompanhamento do Plano de Ação Financeiro','Governança recorrente das ações de melhoria definidas no Diagnóstico/Consultoria Financeira.','Não','["Atualizar status das ações","Cobrar responsáveis e evidências","Tratar bloqueios","Repriorizar quando necessário","Reportar evolução"]'::jsonb,'["Plano de ação atualizado","Relatório de status","Registro de bloqueios e decisões"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas ações serão acompanhadas?","Quantos responsáveis?","Qual frequência das reuniões?","Qual duração estimada do acompanhamento?","Existem ações dependentes de terceiros/sistemas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','Plano de Ação definido no Diagnóstico/Consultoria',3
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P04','Revisão Técnica de Classificações e Controles','Revisão periódica da aplicação do Plano de Contas, controles e rotinas executadas pela equipe do cliente.','Não','["Amostralmente revisar lançamentos e classificações","Revisar controles e rotinas","Orientar correções","Identificar reincidências"]'::jsonb,'["Relatório de revisão técnica","Lista de ajustes","Orientações para a equipe"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual volume mensal de lançamentos?","Qual tamanho da amostra ou período a revisar?","Quantas pessoas executam o financeiro?","Quantas contas/unidades?","Qual frequência da revisão?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','rotinas e registros financeiros do cliente',4
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P05','Auditoria de Conciliação','Verificação independente da aderência entre extratos/saldos e registros financeiros, identificando diferenças e pendências de conciliação.','Sim','["Selecionar período e contas","Conferir saldos e movimentações","Identificar divergências","Classificar causas e pendências","Apresentar recomendações"]'::jsonb,'["Relatório de Auditoria de Conciliação","Lista de divergências e pendências","Recomendações corretivas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas contas bancárias/cartões/caixas?","Quantos meses serão auditados?","Qual volume médio de transações?","Existem investimentos/aplicações?","Qual sistema é utilizado?","Há conciliação atual ou será reconstruída?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','controles e conciliações disponíveis',5
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-02-P06','Auditoria de Lançamentos','Revisão integral dos lançamentos financeiros do período para verificar aderência às regras de categorização, consistência das informações e qualidade da base gerencial.','Sim','["Definir período de revisão","Revisar integralmente os lançamentos do período","Verificar categorias, centros de custo e demais classificações","Identificar inconsistências e padrões de erro","Consolidar correções e recomendações"]'::jsonb,'["Relatório de Auditoria de Lançamentos","Lista de divergências/inconsistências","Recomendações de ajuste e padronização"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos lançamentos existem no período?","Quantos meses serão auditados?","Quantas categorias/centros de custo existem?","Existe Plano de Contas validado?","Há múltiplos responsáveis pelos lançamentos?","Quais sistemas/bases serão utilizados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Plano de Contas e lançamentos disponíveis',6
from portfolio_services s cross join portfolio_products p where s.code='FIN-02' and p.code='FIN-02-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('FIN-03','BPO Financeiro','FINANCEIRO','Operação / Recorrência','Executa rotinas financeiras contratadas, da organização e conciliação aos módulos adicionais de pagamentos, recebimentos, faturamento, cobrança e análise.','Composição livre por cliente. Núcleo mínimo: Plano de Contas e Categorização + Conciliação Bancária + Fechamento Financeiro e DRE. A VG agenda pagamentos; a autorização/liquidação final permanece com o cliente.','active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='FIN-03';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P01','Plano de Contas e Categorização','Núcleo do BPO responsável por manter a estrutura de classificação e categorizar as movimentações financeiras conforme regras gerenciais validadas.','Sim','["Implantar/revisar Plano de Contas","Categorizar movimentações","Manter regras de classificação","Tratar exceções e ajustes"]'::jsonb,'["Plano de Contas mantido","Movimentações categorizadas","Base gerencial organizada"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos lançamentos médios por mês?","Quantas contas bancárias/cartões/caixas?","Quantas unidades/centros de custo?","Quantas categorias existem?","Existem rateios?","Qual sistema será utilizado?","Quantos documentos chegam sem classificação clara?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório',null,1
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P02','Conciliação Bancária','Conferência recorrente das movimentações registradas contra extratos e saldos das instituições financeiras.','Sim','["Importar/consultar extratos","Conferir movimentações","Identificar pendências","Ajustar/encaminhar divergências","Fechar saldos do período"]'::jsonb,'["Conciliações atualizadas","Lista de pendências","Saldos conferidos"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas contas bancárias?","Quantos cartões/maquininhas/carteiras?","Volume médio mensal de transações?","Qual frequência de conciliação?","Existe integração bancária?","Há aplicações/investimentos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','Acessos/extratos',2
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P02'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P03','Fechamento Financeiro e DRE','Fechamento periódico das informações financeiras e apuração do DRE Gerencial com base nas movimentações categorizadas e conciliadas.','Sim','["Conferir fechamento do período","Validar classificações e competências","Apurar DRE","Revisar consistência","Preparar apresentação"]'::jsonb,'["DRE Gerencial periódico","Fechamento financeiro concluído","Relatório/reunião de resultados conforme contratação"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas unidades/centros de custo?","Qual frequência de fechamento?","Qual volume mensal de lançamentos?","Existem rateios?","Qual prazo desejado após o fechamento do mês?","É necessária reunião de apresentação?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','P01 + P02',3
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P03'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P04','Fluxo de Caixa Projetado','Manutenção recorrente da projeção de entradas, saídas e saldos futuros para apoiar decisões de liquidez.','Sim','["Consolidar compromissos e recebimentos previstos","Projetar saldos","Atualizar horizonte","Sinalizar déficits/sobras","Apoiar decisões de curto prazo"]'::jsonb,'["Fluxo de Caixa Projetado atualizado","Projeção de saldos","Alertas de liquidez"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Qual horizonte de projeção: 4, 8, 12 semanas ou outro?","Quantas contas/unidades?","Qual frequência de atualização?","Contas a pagar/receber estão estruturadas?","Existem receitas/despesas sazonais?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','dados financeiros atualizados',4
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P04'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P05','Fechamento de Caixa','Conferência recorrente dos caixas físicos ou pontos de venda, comparando registros, recebimentos e saldos.','Sim','["Receber fechamentos","Conferir valores e meios de pagamento","Identificar diferenças","Registrar pendências","Consolidar resultado"]'::jsonb,'["Fechamentos conferidos","Registro de diferenças","Relatório de pendências"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos caixas/PDVs/unidades?","Qual frequência de fechamento?","Qual volume médio de operações por caixa?","Quantos meios de pagamento?","Existe sistema de PDV integrado?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Controle de caixa existente',5
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P05'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P06','Provisão de Contas a Pagar','Gestão operacional da provisão dos compromissos a pagar, desde o recebimento e conferência dos documentos até o lançamento e organização dos vencimentos.','Sim','["Receber documentos/solicitações","Conferir informações e aprovações","Criar e lançar/provisionar contas no sistema","Organizar vencimentos","Preparar a base para pagamento/agendamento quando contratado"]'::jsonb,'["Contas a pagar provisionadas e atualizadas","Agenda de vencimentos","Controle de pendências/documentos","Base preparada para agendamento quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos pagamentos médios por mês?","Quantos fornecedores/colaboradores solicitantes?","Quantas unidades/CNPJs?","Qual fluxo de aprovação?","Qual antecedência mínima para pagamento?","Quantos sistemas/bancos?","Existem pagamentos recorrentes/fixos?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Fluxo de documentos e aprovações definido',6
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P06'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P07','Agendamento de Pagamentos','Agendamento bancário das contas previamente conferidas e aprovadas, mantendo a liquidação/autorização final sob responsabilidade do cliente.','Condicional','["Receber contas aprovadas","Acessar banco conforme permissões","Agendar pagamentos","Registrar comprovante/status do agendamento","Sinalizar pendências"]'::jsonb,'["Pagamentos agendados","Controle de agendamentos","Pendências de autorização sinalizadas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos pagamentos médios por mês?","Quantos bancos/CNPJs?","Qual frequência dos lotes de pagamento?","Há múltiplos aprovadores?","Quais tipos de pagamento são utilizados?","Existe token/permissão adequada para perfil de agendamento?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','P06 + autorização/acesso bancário',7
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P07'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P08','Provisão de Contas a Receber','Criação e gestão dos lançamentos/títulos a receber, com controle de vencimentos, recebimentos e baixas.','Sim','["Criar/lançar títulos no sistema","Controlar vencimentos","Identificar recebimentos","Realizar baixas e conferências","Sinalizar atrasos para cobrança quando contratada"]'::jsonb,'["Contas a receber provisionadas e atualizadas","Controle de vencimentos e recebimentos","Lista de inadimplências para cobrança quando aplicável"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos títulos/clientes por mês?","Quantas formas de recebimento?","Quantas unidades/CNPJs?","Existe sistema de cobrança/ERP?","Qual frequência de atualização?","Há parcelamentos/recorrências?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Base de faturamento/recebimentos',8
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P08'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P09','Faturamento / Emissão de NF e Boletos','Emissão recorrente dos documentos de faturamento definidos no contrato, como notas fiscais e boletos.','Sim','["Receber gatilho/informação de faturamento","Conferir dados","Emitir NF/boleto","Enviar ou disponibilizar conforme fluxo","Registrar emissão"]'::jsonb,'["Documentos de faturamento emitidos","Controle de emissões e pendências"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantas notas/boletos por mês?","Quantos tipos de serviço/produto?","Quantos municípios/regras fiscais envolvidos?","Qual sistema de NF e banco?","Quem fornece os dados para emissão?","Existe faturamento recorrente ou variável?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','P08 desejável',9
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P09'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P10','Cobrança e Inadimplência','Execução da régua de cobrança definida com o cliente para títulos vencidos ou próximos do vencimento.','Condicional','["Definir/aplicar régua","Identificar títulos em atraso","Realizar contatos pelos canais contratados","Registrar retornos e promessas","Escalonar situações"]'::jsonb,'["Régua de cobrança executada","Registro de contatos","Relatório de inadimplência e tratativas"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos clientes/títulos vencidos em média?","Qual frequência da cobrança?","Quais canais: WhatsApp, e-mail, telefone?","Quantas etapas possui a régua?","Qual política de negociação?","Quem aprova descontos/renegociações?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Condicional','P08',10
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P10'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P11','Cálculo de Comissionamento','Apuração periódica das comissões conforme regras comerciais previamente validadas.','Sim','["Receber base de vendas/recebimentos","Aplicar regras de comissão","Tratar exceções","Conferir valores","Disponibilizar memória de cálculo"]'::jsonb,'["Cálculo de comissões","Memória de cálculo","Relatório de divergências/exceções"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos comissionados?","Quantas regras diferentes?","Qual base: venda, faturamento ou recebimento?","Qual frequência do cálculo?","Existem metas/faixas/aceleradores?","Quais sistemas fornecem os dados?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','Regra de comissão validada',11
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P11'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-03-P12','Indicadores e Análise Gerencial','Camada opcional de análise dos resultados produzidos pelo BPO para apoiar decisões da gestão.','Sim','["Atualizar indicadores","Analisar tendências","Preparar reunião gerencial","Recomendar ações"]'::jsonb,'["Painel/relatório de indicadores","Reunião de análise quando contratada","Recomendações gerenciais"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos indicadores?","Qual frequência?","Quantas unidades/centros de custo?","Quem participa da reunião?","Existem metas definidas?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Opcional','DRE/Fluxo confiáveis',12
from portfolio_services s cross join portfolio_products p where s.code='FIN-03' and p.code='FIN-03-P12'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();

insert into portfolio_services(code,name,vertical,role,description,notes,status)
values('FIN-04','Precificação e Rentabilidade','FINANCEIRO','Estruturação','Analisa custos, margens e rentabilidade e constrói critérios/modelos de formação de preços.',null,'active')
on conflict(code) do update set name=excluded.name,vertical=excluded.vertical,role=excluded.role,description=excluded.description,notes=excluded.notes,status='active',archived_at=null,updated_at=now();

delete from portfolio_service_products using portfolio_services s where portfolio_service_products.service_id=s.id and s.code='FIN-04';

insert into portfolio_products(code,name,description,standalone_sale,scope,deliverables,conclusion_criteria,prospecting_questions,status)
values('FIN-04-P01','Precificação e Rentabilidade','Projeto completo para entender estrutura de custos, margens e rentabilidade e construir critérios/modelos de formação de preços.','Sim','["Levantar custos, despesas, volumes e preços atuais","Classificar custos diretos/indiretos e variáveis/fixos","Calcular margens e rentabilidade","Definir critérios de rateio quando necessários","Simular cenários","Construir recomendação/modelo de preços"]'::jsonb,'["Diagnóstico de custos e rentabilidade","Modelo de formação de preços","Simulações de cenários","Recomendação de preços/margens","Ferramenta ou planilha editável conforme escopo"]'::jsonb,'Escopo contratado executado e entregáveis/evidências aplicáveis validados pelo responsável do cliente.','["Quantos produtos/serviços serão analisados?","Quantas unidades/centros de custo?","Existem fichas técnicas/estrutura de custos?","Qual volume de SKUs/itens?","Há rateios entre unidades/produtos?","Qual histórico de vendas/custos disponível?","Quantos cenários/tabelas de preço são necessários?","Existem canais com margens diferentes?","Será necessário levantamento de mercado/concorrência?"]'::jsonb,'active')
on conflict(code) do update set name=excluded.name,description=excluded.description,standalone_sale=excluded.standalone_sale,scope=excluded.scope,deliverables=excluded.deliverables,conclusion_criteria=excluded.conclusion_criteria,prospecting_questions=excluded.prospecting_questions,status='active',archived_at=null,updated_at=now();

insert into portfolio_service_products(service_id,product_id,relation,dependency_rule,sequence)
select s.id,p.id,'Obrigatório','dados de custos, despesas, produtos/serviços e receitas',1
from portfolio_services s cross join portfolio_products p where s.code='FIN-04' and p.code='FIN-04-P01'
on conflict(service_id,product_id) do update set relation=excluded.relation,dependency_rule=excluded.dependency_rule,sequence=excluded.sequence,updated_at=now();
