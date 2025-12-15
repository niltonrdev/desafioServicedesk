require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const querystring = require('querystring'); 

const upload = multer({ dest: 'uploads/' });
const app = express();

app.use(cors());
app.use(express.json());


async function getAccessToken() {
    try {
        const params = new URLSearchParams();
        params.append('refresh_token', process.env.REFRESH_TOKEN);
        params.append('client_id', process.env.CLIENT_ID);
        params.append('client_secret', process.env.CLIENT_SECRET);
        params.append('grant_type', 'refresh_token');

        const response = await axios.post('https://accounts.zoho.com/oauth/v2/token', params);
        return response.data.access_token;
    } catch (error) {
        console.error("Erro fatal token:", error.message);
        return null;
    }
}

//  CRIAR CATEGORIA 
async function criarCategoria(nome, token) {
    try {
        // URL Padrão: /api/v3/categories
        const url = 'https://sdpondemand.manageengine.com/api/v3/categories';
        
        const dadosJSON = JSON.stringify({
            "category": { "name": nome, "description": "Importado via API Node" }
        });
        const body = querystring.stringify({ input_data: dadosJSON });
        
        const config = {
            headers: {
                'Authorization': `Zoho-oauthtoken ${token}`,
                'Accept': 'application/vnd.manageengine.sdp.v3+json',
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        const response = await axios.post(url, body, config);
        // Em incidente, o objeto retornado chama-se 'category'
        console.log(`Categoria criada: ${nome} (ID: ${response.data.category.id})`);
        return response.data.category.id;
    } catch (erro) {
        console.log(`Erro categoria ${nome}:`, erro.response ? erro.response.data.response_status.messages[0].message : erro.message);
        return null;
    }
}

// CRIAR SUBCATEGORIA 
async function criarSubcategoria(idCategoriaPai, nomeSub, token) {
    if (!idCategoriaPai) return null;
    try {
        // AQUI É A CHAVE: A URL hierárquica funciona para 'categories', não para 'service_categories'
        const url = `https://sdpondemand.manageengine.com/api/v3/categories/${idCategoriaPai}/subcategories`;
        
        const dadosJSON = JSON.stringify({
            "subcategory": { "name": nomeSub }
        });
        const body = querystring.stringify({ input_data: dadosJSON });

        const config = {
            headers: {
                'Authorization': `Zoho-oauthtoken ${token}`,
                'Accept': 'application/vnd.manageengine.sdp.v3+json',
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        const response = await axios.post(url, body, config);
        console.log(`Subcategoria criada: ${nomeSub} (ID: ${response.data.subcategory.id})`);
        return response.data.subcategory.id;
    } catch (erro) {
        console.log(`ERRO SUBCATEGORIA (${nomeSub}):`, erro.response ? JSON.stringify(erro.response.data) : erro.message);
        return null;
    }
}

// CRIAR ITEM 
async function criarItem(idCategoriaPai, idSubcategoriaPai, nomeItem, descricao, token) {
    if (!idCategoriaPai || !idSubcategoriaPai) return null;
    try {
        const url = `https://sdpondemand.manageengine.com/api/v3/categories/${idCategoriaPai}/subcategories/${idSubcategoriaPai}/items`;
        
        const dadosJSON = JSON.stringify({
            "item": { 
                "name": nomeItem,
                "description": descricao 
            }
        });
        const body = querystring.stringify({ input_data: dadosJSON });

        const config = {
            headers: {
                'Authorization': `Zoho-oauthtoken ${token}`,
                'Accept': 'application/vnd.manageengine.sdp.v3+json',
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        const response = await axios.post(url, body, config);
        console.log(`Item criado: ${nomeItem} (ID: ${response.data.item.id})`);
        return response.data.item.id;
    } catch (erro) {
        console.log(`ERRO ITEM (${nomeItem}):`, erro.response ? JSON.stringify(erro.response.data) : erro.message);
        return null;
    }
}

// CRIAR TICKET 
async function criarTicket(linhaCSV, token) {
    try {
        const url = 'https://sdpondemand.manageengine.com/api/v3/requests';

        const dadosJSON = JSON.stringify({
            "request": {
                "subject": linhaCSV.assunto,
                "description": linhaCSV.descricao,
                "requester": { "email_id": linhaCSV.email_solicitante },
                "priority": { "name": linhaCSV.prioridade }, 
                "impact": { "name": linhaCSV.impacto }, 
                "mode": { "name": linhaCSV.modo }, 
                "category": { "name": linhaCSV.categoria },
                "subcategory": { "name": linhaCSV.subcategoria },
                "item": { "name": linhaCSV.item },
                "status": { "name": "Open" }
            }
        });

        const body = querystring.stringify({ input_data: dadosJSON });

        const config = {
            headers: {
                'Authorization': `Zoho-oauthtoken ${token}`,
                'Accept': 'application/vnd.manageengine.sdp.v3+json',
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        const response = await axios.post(url, body, config);
        const idTicket = response.data.request.id;
        console.log(`Ticket criado: "${linhaCSV.assunto}" (ID: ${idTicket})`);
        return { status: "Sucesso", id: idTicket, assunto: linhaCSV.assunto };

    } catch (erro) {
        const msgErro = erro.response ? JSON.stringify(erro.response.data) : erro.message;
        console.log(`ERRO TICKET "${linhaCSV.assunto}":`, msgErro);
        return { status: "Erro", msg: msgErro, assunto: linhaCSV.assunto };
    }
}

// ROTA UPLOAD CATEGORIAS/SUB E ITEM
app.post('/upload-csv', upload.single('file'), async (req, res) => {

    if (!req.file) {
        console.log("Erro: Nenhum arquivo recebido pelo Multer.");
        return res.status(400).json({ erro: "Nenhum arquivo enviado. Verifique se a chave no Postman é 'file' e se Content-Type não está forçado nos Headers." });
    }

    const token = await getAccessToken();
    const resultados = [];
    const logFinal = [];

    // Lendo CSV
    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (row) => resultados.push(row))
        .on('end', async () => {
            console.log("Iniciando importação em massa...");

            for (const linha of resultados) {
                const catName = linha.categoria;
                const subName = linha.subcategoria;
                const itemName = linha.item;

                console.log(`Processando: ${catName} > ${subName} > ${itemName}`);

                // 1. Cria Categoria
                const idCat = await criarCategoria(catName, token);
                
                let statusMsg = "Falha Categoria";
                if (idCat) {
                    // 2. Cria Subcategoria 
                    const idSub = await criarSubcategoria(idCat, subName, token);
                    
                    if (idSub) {
                        // 3. Cria Item 
                        const idItem = await criarItem(idCat, idSub, itemName, linha.descricao_item, token);
                        statusMsg = idItem ? "Sucesso Total" : "Falha no Item";
                    } else {
                        statusMsg = "Falha na Subcategoria";
                    }
                }
                
                logFinal.push({ linha: linha, status: statusMsg });
            }

            fs.unlinkSync(req.file.path);
            res.json(logFinal);
        });
});

// ROTA UPLOAD DE TICKETS 
app.post('/upload-tickets', upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ erro: "Nenhum arquivo enviado. Verifique se a chave no Postman é 'file'." });
    }

    const token = await getAccessToken();
    const resultados = [];
    const logFinal = [];

    fs.createReadStream(req.file.path)
        .pipe(csv())
        .on('data', (row) => resultados.push(row))
        .on('end', async () => {
            console.log("Iniciando importação de Tickets...");

            for (const linha of resultados) {
                const resultado = await criarTicket(linha, token);
                logFinal.push({ linha: linha, resultado: resultado });
            }

            fs.unlinkSync(req.file.path); 
            res.json(logFinal); 
        });
});


app.listen(3001, async () => {
    console.log('Servidor rodando na porta 3001');
    const token = await getAccessToken();
    console.log("TOKEN NOVO É:", token);
});