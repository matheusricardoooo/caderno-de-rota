# Caderno de Rota — Plataforma de Turismo (MVP)

Protótipo funcional construído em **React (TypeScript + Vite)** no frontend e **Node.js (Express + TypeScript)** no backend, priorizando uso em celulares (**mobile-first**), acessibilidade visual (**WCAG AAA**, fonte sem serifa **Atkinson Hyperlegible**, paleta segura para daltonismo e modo **Alto Contraste**) e navegação livre com cadastro sob demanda.

## Funcionalidades incluídas no MVP

1. **Organizar Cronograma (Manual e Automático)**: monte dia a dia manualmente ou gere automaticamente com base nas datas de ida/volta, orçamento e preferências.
2. **Modo Chuva**: botão de acesso rápido no topo que filtra atrações cobertas (não a céu aberto) na cidade e permite trocar passeios ao ar livre diretamente no cronograma.
3. **Sugestão de Lugares (Explorar)**: catálogo de cidades e atrações com opção de adicionar a um cronograma existente ou criar um novo cronograma a partir do lugar escolhido.
4. **Consulta de Passagens Aéreas e Hotéis**: simulador de planejamento de custos pré-viagem com opção de salvar os valores no controle de gastos.
5. **Diário de Viagem com Compressão de Fotos**: registro de memórias com compressão automática de fotos no navegador (HTML5 Canvas → WebP/JPEG) mostrando o tamanho original vs. comprimido.
6. **Gestão de Gastos**: controle financeiro por viagem e por categoria, saldo restante e barra de progresso acessível (com textura + ícone + texto).
7. **Preferências no Cronograma**: seleção de tipos de restaurante, tipos de atividade e ritmo da viagem.
8. **Navegação Livre + Cadastro Sob Demanda**: visitantes podem explorar destinos, usar o Modo Chuva, consultar voos/hotéis e testar prévias de roteiros sem cadastro; a conta só é pedida ao salvar dados pessoais.
9. **Mobile-First e Responsivo**: navegação inferior pensada para o polegar no celular e barra lateral automática em telas maiores.
10. **Selos de Viagem**: passaporte de conquistas ganhas ao visitar lugares, concluir atividades, usar o Modo Chuva, registrar gastos e criar o diário.
11. **Dashboard do Turista**: resumo de viagens, cidades visitadas, selos, nível do viajante, gastos por categoria e espaço economizado pela compressão de fotos.

## Arquitetura preparada para evoluir

- `server/src/repositories/store.ts` define a interface `IDataRepository`. No MVP, a persistência usa arquivo JSON (`server/data/db.json`) com escrita atômica. Quando o banco de dados for definido (ex.: PostgreSQL/Supabase ou MongoDB), basta implementar `IDataRepository` sem alterar rotas ou regras de negócio.

## Como executar localmente

```bash
# Na raiz do projeto (c:\projeto-turismo)
npm run dev
```

- **Frontend React**: http://localhost:5173
- **API Node.js**: http://localhost:3001
- **Conta de demonstração pré-populada**: `turista@cadernoderota.app` / `rota123`

## Build e testes

```bash
npm run build
npm run test:api
```
