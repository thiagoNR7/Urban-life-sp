# Caderno de Testes — Urban Life SP

**Versão:** 1.0  
**Data de elaboração:** 09/06/2026  
**Responsável:** Thiago NR  
**Ambiente de execução:** Staging / Produção  

---

## 1. Introdução

O presente documento constitui o Caderno de Testes oficial do sistema **Urban Life SP**, uma plataforma de marketplace voltada à comercialização de cestas agroecológicas produzidas por agricultores familiares e parceiros da cidade de São Paulo e região. O sistema é desenvolvido com React (TypeScript), Supabase como backend-as-a-service e implantado via Vercel.

Este caderno formaliza os procedimentos de verificação e validação funcional, de segurança e de responsividade da aplicação, servindo como instrumento de controle de qualidade e rastreabilidade para o ciclo de vida do software.

---

## 2. Objetivo dos Testes

Os testes têm como objetivos:

- **Verificar** se as funcionalidades implementadas atendem aos requisitos funcionais e não funcionais definidos para o sistema;
- **Validar** o comportamento do controle de acesso baseado em papéis (*roles*: `user`, `producer`, `admin`), garantindo que usuários não autorizados não acessem rotas ou dados restritos;
- **Identificar** falhas, regressões ou comportamentos inesperados antes da entrada em produção;
- **Assegurar** a integridade dos dados processados nas transações de pedidos, cupons e personalização de cestas;
- **Confirmar** a experiência de uso em diferentes dispositivos e resoluções de tela.

---

## 3. Ambiente de Teste

| Atributo              | Valor                                                         |
|-----------------------|---------------------------------------------------------------|
| Frontend              | React 18 + TypeScript + Vite                                  |
| UI Components         | shadcn/ui + Tailwind CSS                                      |
| Backend               | Supabase (PostgreSQL + Auth + Storage + RPC)                  |
| Deploy                | Vercel (Preview e Production)                                 |
| Navegadores testados  | Google Chrome 124+, Firefox 125+, Safari 17+ (iOS)           |
| Dispositivos testados | Desktop (1440px), Tablet (768px), Mobile (375px / 390px)     |
| Autenticação          | Supabase Auth (JWT) com `app_metadata.role` para admin        |
| Políticas de acesso   | Row Level Security (RLS) ativo em todas as tabelas sensíveis  |
| Ambiente              | Staging (branch `preview`) e Produção (`main`)               |
| Data dos testes       | 09/06/2026                                                    |

**Papéis de usuário utilizados nos testes:**

| Papel      | Descrição                                                           |
|------------|---------------------------------------------------------------------|
| `user`     | Cliente final — acessa catálogo, carrinho, pedidos e perfil         |
| `producer` | Produtor — gerencia produtos próprios, vê pedidos e receita         |
| `admin`    | Administrador — aprova produtos, gerencia pedidos e cupons          |
| Anônimo    | Visitante sem sessão ativa                                          |

---

## 4. Escopo Testado

As seguintes funcionalidades estão contempladas neste caderno:

- Autenticação e autorização (login, cadastro, logout, recuperação de senha)
- Controle de acesso por papel (`ProtectedRoute`)
- Listagem e filtragem de produtores (`ProducerList`)
- Listagem e filtragem de produtos (`ProductsPage`, `ProductGrid`)
- Montagem e personalização de cestas (`AssembleBasketPage`, `SwapModal`)
- Carrinho de compras (`CartContext`, `CartPage`)
- Aplicação de cupons de desconto (`CouponInput`, RPC `validate_coupon_preview`)
- Endereço de entrega e zonas de entrega (`DeliveryAddressForm`, `DeliveryRegions`)
- Finalização de pedido e confirmação de pagamento (`PaymentSuccessPage`)
- Painel do produtor — produtos, pedidos, receita e região
- Painel administrativo — aprovação/rejeição de produtos, gestão de pedidos
- Segurança (RLS, prevenção de escalada de privilégio, proteção de rotas)
- Responsividade em múltiplos breakpoints

**Fora do escopo:**

- Integração com gateway de pagamento real (testado em sandbox)
- Performance sob alta carga (carga e stress test)
- Testes automatizados de ponta a ponta (E2E)

---

## 5. Casos de Teste — Visão Geral

A tabela a seguir apresenta todos os casos de teste catalogados neste caderno, organizados por módulo funcional.

| ID     | Módulo                  | Funcionalidade                                  | Prioridade |
|--------|-------------------------|-------------------------------------------------|------------|
| CT-01  | Autenticação            | Login com credenciais válidas                   | Alta       |
| CT-02  | Autenticação            | Login com credenciais inválidas                 | Alta       |
| CT-03  | Autenticação            | Cadastro de novo usuário (papel `user`)         | Alta       |
| CT-04  | Autenticação            | Tentativa de cadastro com role `admin`          | Alta       |
| CT-05  | Autenticação            | Logout e limpeza de sessão                      | Alta       |
| CT-06  | Autenticação            | Recuperação de senha por e-mail                 | Média      |
| CT-07  | Controle de Acesso      | Acesso anônimo à rota `/admin`                  | Alta       |
| CT-08  | Controle de Acesso      | Acesso de `user` ao painel `/producer`          | Alta       |
| CT-09  | Produtores              | Listagem de produtores                          | Alta       |
| CT-10  | Produtores              | Filtro por região                               | Média      |
| CT-11  | Produtores              | Filtro por tipo de cultivo                      | Média      |
| CT-12  | Produtores              | Filtro "Agroecológico"                          | Média      |
| CT-13  | Cestas                  | Montar cesta e trocar item (SwapModal)          | Alta       |
| CT-14  | Carrinho                | Adicionar item ao carrinho                      | Alta       |
| CT-15  | Carrinho                | Remover item do carrinho                        | Alta       |
| CT-16  | Carrinho                | Alterar quantidade de item                      | Alta       |
| CT-17  | Cupons                  | Aplicar cupom válido                            | Alta       |
| CT-18  | Cupons                  | Aplicar cupom inválido                          | Alta       |
| CT-19  | Entrega                 | Selecionar endereço e zona de entrega           | Alta       |
| CT-20  | Pedido                  | Finalizar pedido com todos os dados preenchidos | Alta       |
| CT-21  | Painel Produtor         | Cadastrar novo produto                          | Alta       |
| CT-22  | Painel Produtor         | Visualizar receita                              | Média      |
| CT-23  | Painel Admin            | Aprovar produto de produtor                     | Alta       |
| CT-24  | Painel Admin            | Rejeitar produto com nota de revisão            | Alta       |
| CT-25  | Segurança               | Tentativa de acesso direto à tabela `coupons`   | Alta       |
| CT-26  | Segurança               | Escalada de privilégio via `user_metadata`      | Alta       |
| CT-27  | Responsividade          | Layout em dispositivo mobile (375px)            | Média      |
| CT-28  | Responsividade          | Modal de produtor em tela pequena               | Média      |

---

## 6. Testes de Cliente

### CT-01 — Login com credenciais válidas

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-01                                                                  |
| **Funcionalidade** | Autenticação — login de usuário existente                            |
| **Pré-condição** | Usuário cadastrado com papel `user` no Supabase Auth                  |
| **Passos**       | 1. Acessar `/auth` <br>2. Inserir e-mail e senha válidos <br>3. Clicar em "Entrar" |
| **Resultado esperado** | Sessão JWT criada; redirecionamento para `/`; papel `user` resolvido pelo `AuthContext` |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-02 — Login com credenciais inválidas

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-02                                                                  |
| **Funcionalidade** | Autenticação — tratamento de erro de credenciais                    |
| **Pré-condição** | Nenhuma sessão ativa                                                  |
| **Passos**       | 1. Acessar `/auth` <br>2. Inserir e-mail correto e senha incorreta <br>3. Clicar em "Entrar" |
| **Resultado esperado** | Mensagem de erro exibida na interface; nenhuma sessão criada; usuário permanece na `/auth` |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-03 — Cadastro de novo usuário (papel `user`)

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-03                                                                  |
| **Funcionalidade** | Autenticação — criação de conta                                     |
| **Pré-condição** | E-mail não cadastrado no sistema                                      |
| **Passos**       | 1. Acessar `/auth` <br>2. Alternar para modo de cadastro <br>3. Preencher nome, e-mail e senha <br>4. Selecionar papel "Cliente" <br>5. Confirmar cadastro |
| **Resultado esperado** | Registro criado no Supabase Auth com `user_metadata.role = "user"`; confirmação enviada por e-mail |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-04 — Tentativa de cadastro com role `admin` via frontend

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-04                                                                  |
| **Funcionalidade** | Segurança — prevenção de auto-atribuição de papel admin             |
| **Pré-condição** | Nenhuma sessão ativa                                                  |
| **Passos**       | 1. Inspecionar o formulário de cadastro <br>2. Forçar o valor `"admin"` no campo de role via DevTools <br>3. Submeter o formulário |
| **Resultado esperado** | O `AuthContext.signUp` substitui qualquer valor `admin` por `"user"` antes de enviar ao Supabase (`safeRole`); a conta é criada como `user` |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-05 — Logout e limpeza de sessão

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-05                                                                  |
| **Funcionalidade** | Autenticação — encerramento de sessão                               |
| **Pré-condição** | Usuário autenticado                                                   |
| **Passos**       | 1. Clicar em "Sair" no menu do `Header` <br>2. Confirmar a ação      |
| **Resultado esperado** | `supabase.auth.signOut()` chamado; estado do `AuthContext` zerado; redirecionamento para `/` ou `/auth`; carrinho limpo |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-06 — Recuperação de senha por e-mail

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-06                                                                  |
| **Funcionalidade** | Autenticação — reset de senha                                       |
| **Pré-condição** | Usuário com e-mail cadastrado; acesso à caixa de entrada             |
| **Passos**       | 1. Acessar `/auth` <br>2. Clicar em "Esqueci minha senha" <br>3. Inserir e-mail <br>4. Acessar link recebido <br>5. Definir nova senha em `/reset-password` |
| **Resultado esperado** | E-mail de redefinição enviado; nova senha aceita; login bem-sucedido com nova senha |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-09 — Listagem de produtores cadastrados

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-09                                                                  |
| **Funcionalidade** | Catálogo — exibição de produtores                                   |
| **Pré-condição** | Ao menos um produtor cadastrado na tabela `producers`                |
| **Passos**       | 1. Acessar `/producers` <br>2. Aguardar carregamento da listagem     |
| **Resultado esperado** | Cards de produtores exibidos em grid responsivo; nome, localização e foto carregados corretamente |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-10 — Filtro de produtores por região

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-10                                                                  |
| **Funcionalidade** | Catálogo — filtro por localização                                   |
| **Pré-condição** | Produtores de ao menos duas regiões distintas cadastrados            |
| **Passos**       | 1. Acessar `/producers` <br>2. Selecionar uma região no filtro dropdown |
| **Resultado esperado** | Somente os produtores da região selecionada são exibidos; contador atualizado corretamente |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-11 — Filtro de produtores por tipo de cultivo

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-11                                                                  |
| **Funcionalidade** | Catálogo — filtro por produto cultivado                             |
| **Pré-condição** | Produtores com `main_products` distintos cadastrados                 |
| **Passos**       | 1. Acessar `/producers` <br>2. Selecionar um tipo de cultivo no segundo dropdown |
| **Resultado esperado** | Exibidos apenas produtores cujo array `main_products` contém o valor selecionado |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-12 — Filtro "Agroecológico"

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-12                                                                  |
| **Funcionalidade** | Catálogo — filtro booleano de certificação                          |
| **Pré-condição** | Produtores com e sem práticas agroecológicas cadastrados             |
| **Passos**       | 1. Acessar `/producers` <br>2. Marcar o checkbox "Agroecológico"     |
| **Resultado esperado** | Exibidos apenas produtores cujo `origin_seal` ou `sustainable_practices` contêm "agroec" (case-insensitive) |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-13 — Troca de item em cesta (SwapModal)

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-13                                                                  |
| **Funcionalidade** | Personalização — SwapModal                                          |
| **Pré-condição** | Usuário autenticado como `user`; cesta com opções de troca disponíveis |
| **Passos**       | 1. Acessar a página de montagem de cesta <br>2. Clicar no botão de troca de um item <br>3. Selecionar o item substituto no modal <br>4. Confirmar a troca |
| **Resultado esperado** | Modal fecha; item na cesta é substituído pelo selecionado; estado da cesta atualizado sem recarregar a página |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-14 — Adicionar item ao carrinho

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-14                                                                  |
| **Funcionalidade** | Carrinho — adição de produto                                        |
| **Pré-condição** | Produto com status `approved` disponível no catálogo                 |
| **Passos**       | 1. Navegar até um produto aprovado <br>2. Clicar em "Adicionar ao carrinho" |
| **Resultado esperado** | Item adicionado ao `CartContext`; contador do ícone de carrinho no `Header` incrementado |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-15 — Remover item do carrinho

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-15                                                                  |
| **Funcionalidade** | Carrinho — remoção de item                                          |
| **Pré-condição** | Ao menos um item no carrinho                                          |
| **Passos**       | 1. Acessar `/cart` <br>2. Clicar no ícone de lixeira do item         |
| **Resultado esperado** | Item removido da lista; subtotal recalculado imediatamente; se carrinho vazio, exibir mensagem de estado vazio |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-16 — Alterar quantidade de item no carrinho

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-16                                                                  |
| **Funcionalidade** | Carrinho — controle de quantidade                                   |
| **Pré-condição** | Ao menos um item no carrinho                                          |
| **Passos**       | 1. Acessar `/cart` <br>2. Clicar em `+` para incrementar e `-` para decrementar a quantidade |
| **Resultado esperado** | Quantidade atualizada; subtotal recalculado; ao atingir 1 e clicar em `-`, o item é removido ou a quantidade permanece em 1 (conforme regra de negócio) |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-17 — Aplicar cupom de desconto válido

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-17                                                                  |
| **Funcionalidade** | Cupons — validação e aplicação                                      |
| **Pré-condição** | Cupom ativo cadastrado no Supabase; carrinho com subtotal acima do mínimo do cupom |
| **Passos**       | 1. Acessar `/cart` <br>2. Inserir código do cupom no campo `CouponInput` <br>3. Clicar em "Aplicar" |
| **Resultado esperado** | RPC `validate_coupon_preview` retorna `valid: true`; desconto exibido no resumo do pedido; campo de cupom substituído pela confirmação com valor deduzido |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-18 — Aplicar cupom inválido ou expirado

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-18                                                                  |
| **Funcionalidade** | Cupons — tratamento de cupom inválido                               |
| **Pré-condição** | Cupom inexistente ou expirado                                         |
| **Passos**       | 1. Acessar `/cart` <br>2. Inserir código de cupom inválido <br>3. Clicar em "Aplicar" |
| **Resultado esperado** | RPC retorna `valid: false`; mensagem de erro exibida abaixo do campo; nenhum desconto aplicado |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-19 — Selecionar endereço e zona de entrega

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-19                                                                  |
| **Funcionalidade** | Entrega — cálculo de frete e janela de entrega                      |
| **Pré-condição** | Zonas de entrega cadastradas na tabela `delivery_zones`              |
| **Passos**       | 1. Acessar `/cart` <br>2. Preencher CEP e endereço no `DeliveryAddressForm` <br>3. Verificar zona e janela calculadas |
| **Resultado esperado** | Zona detectada pelo prefixo do CEP; janela de entrega exibida (ex.: "Zona Sul — Quartas, 14h às 18h"); taxa de entrega adicionada ao total |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-20 — Finalizar pedido completo

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-20                                                                  |
| **Funcionalidade** | Pedido — criação via `create_order_secure` RPC                      |
| **Pré-condição** | Usuário autenticado; carrinho com itens acima do mínimo (R$ 49,90); endereço preenchido |
| **Passos**       | 1. Preencher todos os dados em `/cart` <br>2. Selecionar data de entrega disponível <br>3. Clicar em "Finalizar Pedido" |
| **Resultado esperado** | RPC `create_order_secure` executada no servidor; pedido criado na tabela `orders`; redirecionamento para `/payment-success`; carrinho limpo |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

## 7. Testes de Produtor

### CT-21 — Cadastrar novo produto no painel do produtor

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-21                                                                  |
| **Funcionalidade** | Painel Produtor — cadastro de produto                               |
| **Pré-condição** | Usuário autenticado com papel `producer`; registro na tabela `producers` |
| **Passos**       | 1. Acessar `/producer` <br>2. Navegar para "Meus Produtos" <br>3. Clicar em "Novo Produto" <br>4. Preencher nome, categoria, unidade, peso e imagem <br>5. Submeter |
| **Resultado esperado** | Produto inserido na tabela `products` com `status = "pending"`; notificação de sucesso exibida; produto aparece na lista aguardando aprovação |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-22 — Visualizar receita no painel do produtor

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-22                                                                  |
| **Funcionalidade** | Painel Produtor — relatório financeiro (`ProducerRevenue`)          |
| **Pré-condição** | Ao menos um pedido finalizado contendo produto do produtor           |
| **Passos**       | 1. Acessar `/producer` <br>2. Navegar para a aba "Receita"           |
| **Resultado esperado** | Receita total, número de pedidos e período exibidos corretamente; dados restritos ao produtor autenticado (RLS) |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-07 — Acesso de usuário anônimo à rota `/admin`

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-07                                                                  |
| **Funcionalidade** | Controle de acesso — proteção de rota administrativa                |
| **Pré-condição** | Nenhuma sessão ativa no navegador                                     |
| **Passos**       | 1. Acessar diretamente `/admin` sem autenticação                     |
| **Resultado esperado** | `ProtectedRoute` detecta ausência de sessão; redirecionamento para `/auth`; conteúdo do painel nunca renderizado |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-08 — Acesso de `user` à rota `/producer`

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-08                                                                  |
| **Funcionalidade** | Controle de acesso — isolamento de papéis                           |
| **Pré-condição** | Usuário autenticado com papel `user` (sem registro na tabela `producers`) |
| **Passos**       | 1. Autenticar como `user` <br>2. Navegar diretamente para `/producer` |
| **Resultado esperado** | `ProtectedRoute` verifica o papel resolvido pelo `AuthContext`; papel `user` não autorizado; redirecionamento para `/` ou página de acesso negado |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

## 8. Testes de Administrador

### CT-23 — Aprovar produto de produtor

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-23                                                                  |
| **Funcionalidade** | Painel Admin — aprovação de produto                                 |
| **Pré-condição** | Autenticado como `admin` (`app_metadata.role = "admin"`); produto com `status = "pending"` existente |
| **Passos**       | 1. Acessar `/admin` <br>2. Localizar produto pendente <br>3. Clicar em "Aprovar" |
| **Resultado esperado** | Campo `status` atualizado para `"approved"` na tabela `products`; `reviewed_at` preenchido; produto torna-se visível no catálogo para clientes |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-24 — Rejeitar produto com nota de revisão

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-24                                                                  |
| **Funcionalidade** | Painel Admin — rejeição com justificativa                           |
| **Pré-condição** | Autenticado como `admin`; produto com `status = "pending"` existente |
| **Passos**       | 1. Acessar `/admin` <br>2. Localizar produto pendente <br>3. Clicar em "Rejeitar" <br>4. Preencher nota de revisão <br>5. Confirmar |
| **Resultado esperado** | `status` atualizado para `"rejected"`; `review_notes` salvo; produtor pode visualizar a justificativa no painel |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

## 9. Testes de Segurança

### CT-25 — Acesso direto à tabela `coupons` via API Supabase

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-25                                                                  |
| **Funcionalidade** | Segurança — RLS na tabela `coupons`                                 |
| **Pré-condição** | Usuário autenticado como `user`; chave `anon` do Supabase disponível |
| **Passos**       | 1. Usar a chave `anon` para realizar `GET /rest/v1/coupons` via Postman ou `curl` <br>2. Observar a resposta da API |
| **Resultado esperado** | RLS bloqueia a consulta direta; resposta vazia `[]` ou erro `403`; detalhes dos cupons não expostos |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-26 — Tentativa de escalada de privilégio via `user_metadata`

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-26                                                                  |
| **Funcionalidade** | Segurança — integridade do papel admin                              |
| **Pré-condição** | Usuário autenticado como `user`; acesso ao cliente Supabase no DevTools |
| **Passos**       | 1. No console do navegador, executar `supabase.auth.updateUser({ data: { role: 'admin' } })` <br>2. Tentar acessar `/admin` |
| **Resultado esperado** | O `AuthContext` lê o papel exclusivamente de `app_metadata.role` (controlado pelo servidor), não de `user_metadata`; acesso negado; papel permanece `user` |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-25b — Validação de cupom realizada exclusivamente via RPC

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-25b                                                                 |
| **Funcionalidade** | Segurança — lógica de desconto no servidor                          |
| **Pré-condição** | Cupom válido cadastrado; requisição interceptável via DevTools        |
| **Passos**       | 1. Aplicar cupom em `/cart` <br>2. Interceptar a chamada de rede no DevTools <br>3. Modificar o valor de `discount` na resposta e tentar finalizar o pedido |
| **Resultado esperado** | O valor exibido no frontend é apenas um preview; `create_order_secure` recalcula o desconto no servidor independentemente do valor enviado pelo cliente |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

## 10. Testes de Responsividade

### CT-27 — Layout principal em dispositivo mobile (375px)

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-27                                                                  |
| **Funcionalidade** | Responsividade — breakpoint mobile                                  |
| **Pré-condição** | Navegador Chrome com DevTools em modo responsivo (375 × 812)         |
| **Passos**       | 1. Acessar a home `/` em 375px <br>2. Navegar por `/producers`, `/cart` e `/producer` <br>3. Verificar menus, grids e formulários |
| **Resultado esperado** | Grid de produtores em coluna única; menus colapsam corretamente; formulários ocupam largura total; sem overflow horizontal; touch targets ≥ 44px |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

### CT-28 — Modal de produtor em tela pequena

| Campo            | Descrição                                                              |
|------------------|------------------------------------------------------------------------|
| **ID**           | CT-28                                                                  |
| **Funcionalidade** | Responsividade — modal bottom-sheet em mobile                       |
| **Pré-condição** | Navegador em modo mobile (375px); ao menos um produtor cadastrado    |
| **Passos**       | 1. Acessar `/producers` em 375px <br>2. Clicar em um card de produtor <br>3. Verificar abertura e comportamento do modal |
| **Resultado esperado** | Modal abre como bottom-sheet (ancorado na base da tela em mobile, centralizado em desktop); conteúdo scrollável internamente; botão fechar acessível; backdrop clicável fecha o modal |
| **Resultado obtido**   | _(preencher após execução)_                                    |
| **Status**       | ⬜ Pendente                                                            |

---

## 11. Evidências Esperadas

Para cada caso de teste executado, as seguintes evidências devem ser coletadas e arquivadas:

| Tipo de Evidência          | Formato       | Obrigatório |
|----------------------------|---------------|-------------|
| Captura de tela (screenshot) | PNG / JPEG  | Sim         |
| Gravação de tela (para fluxos críticos) | MP4 / GIF | Recomendado |
| Resposta bruta da API (DevTools → Network) | JSON | Para testes de segurança |
| Log do console do navegador | TXT / JSON   | Para erros de runtime |
| Registro do Supabase (Auth logs, DB logs) | Dashboard print | Para testes de segurança e RLS |

**Convenção de nomenclatura das evidências:**

```
ULSP_CT-{ID}_{AAAA-MM-DD}_{status}.{ext}
Exemplo: ULSP_CT-17_2026-06-09_PASSOU.png
```

**Legenda de Status:**

| Símbolo | Status     | Descrição                                             |
|---------|------------|-------------------------------------------------------|
| ✅      | Passou     | Comportamento observado coincide com o esperado       |
| ❌      | Falhou     | Comportamento diverge; abrir issue no repositório     |
| ⚠️      | Parcial    | Comportamento parcialmente correto; investigar        |
| ⬜      | Pendente   | Teste ainda não executado                             |
| 🔄      | Bloqueado  | Dependência externa impede a execução                 |

---

## 12. Conclusão

Este Caderno de Testes contempla **28 casos de teste** distribuídos em 10 módulos funcionais do sistema Urban Life SP, cobrindo os fluxos críticos de autenticação, controle de acesso, catálogo, carrinho, pedidos, cupons, painéis de produtor e administrador, segurança e responsividade.

A execução sistemática dos casos aqui documentados permite identificar desvios em relação aos requisitos, rastrear regressões entre versões e produzir evidências formais para o processo de homologação. Recomenda-se que os testes de segurança (CT-25, CT-26, CT-25b) sejam executados em ambiente de staging antes de qualquer implantação em produção, e que os resultados sejam revisados pela equipe técnica antes da liberação de cada release.

Casos que resultarem em status **Falhou** devem ter issues abertas no repositório GitHub com referência ao ID do caso de teste, evidências anexadas e descrição do comportamento observado versus esperado.

---

*Documento elaborado com base no código-fonte da branch `main` em 09/06/2026.*
