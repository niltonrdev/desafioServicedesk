# Desafio ServiceDesk Plus - Importação em Massa via API

Este projeto é uma solução Full Stack para o desafio de importação de dados no **ManageEngine ServiceDesk Plus**. A aplicação permite o upload de arquivos CSV para criar estruturas de serviço (Categorias > Subcategorias > Itens (Descrição Item)) e Tickets (Solicitações) de forma automatizada via API.

## Tecnologias Utilizadas

* **Frontend:** React.js
* **Backend:** Node.js (Express, Axios, Multer)
* **Integração:** API REST do ServiceDesk Plus (OAuth 2.0)

---

## Pré-requisitos

Antes de começar, certifique-se de ter instalado:
* [Node.js](https://nodejs.org/) (v14 ou superior)
* Uma conta ativa no ServiceDesk Plus com credenciais de desenvolvedor (Client ID e Secret).

---

## Configuração e Instalação

### 1. Backend
1.  Acesse a pasta do servidor.
2.  Instale as dependências:
    ```bash
    npm install
    ```
3.  Crie um arquivo `.env` na raiz do backend com as suas credenciais OAuth:
    ```env
    CLIENT_ID=seu_client_id
    CLIENT_SECRET=seu_client_secret
    REFRESH_TOKEN=seu_refresh_token
    ```
4.  Inicie o servidor (rodará na porta 3001):
    ```bash
    node server.js
    ```

### 2. Frontend
1.  Acesse a pasta do frontend.
2.  Instale as dependências:
    ```bash
    npm install
    ```
3.  Inicie a aplicação (rodará na porta 3000):
    ```bash
    npm start
    ```

---

## Como Usar

A interface apresenta dois painéis principais para cumprir os requisitos do desafio:

### Passo 1: Importar Estrutura (Categorias)
Selecione o arquivo `estrutura.csv`. O sistema irá criar a hierarquia **Categoria > Subcategoria > Item**.

**Formato do CSV (`estrutura.csv`):**
```csv
categoria,subcategoria,item,descricao_item,ativo
Hardware Desafio,Computadores,Solicitar Notebook,Notebook padrão empresa,True
Impressão Desafio,Impressoras,Troca de Toner,Substituição de consumível,True
...

### Passo 2: Importar Tickets (Requests)

Selecione o arquivo tickets.csv. O sistema criará os chamados vinculando-os à estrutura criada anteriormente.

**Formato do CSV (tickets.csv):**
assunto,descricao,email_solicitante,prioridade,impacto,modo,categoria,subcategoria,item
Preciso de um Notebook,Computador queimou,email@teste.com,High,Alto,Web Form,Hardware Desafio,Computadores,Solicitar Notebook
...

