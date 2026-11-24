const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'revolta_vacina',
    password: process.env.DB_PASSWORD || 'suasenha',
    port: process.env.DB_PORT || 5432,
});

// 1. Rota de Login
app.post('/api/login', async (req, res) => {
    const { email, senha } = req.body;
    try {
        const result = await pool.query(
            'SELECT id, nome, email, moedas, nivel FROM usuarios WHERE (email = $1 OR nome = $1) AND senha = $2 AND ativo = TRUE',
            [email, senha]
        );

        if (result.rows.length > 0) {
            const usuario = result.rows[0];
            
            // Registra histórico de login
            await pool.query(
                'INSERT INTO historico_login (usuario_id, ip_origem) VALUES ($1, $2)',
                [usuario.id, req.ip]
            );

            return res.json({ success: true, usuario });
        } else {
            return res.status(401).json({ success: false, message: 'Credenciais inválidas.' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erro interno no servidor.' });
    }
});

app.post('/api/cadastro', async (req, res) => {
    const { nome, email, senha } = req.body;
    try {
        const userExists = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'E-mail já cadastrado.' });
        }

        const newUser = await pool.query(
            'INSERT INTO usuarios (nome, email, senha) VALUES ($1, $2, $3) RETURNING id, nome, email, moedas, nivel',
            [nome, email, senha]
        );

        res.json({ success: true, usuario: newUser.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erro ao cadastrar usuário.' });
    }
});

app.put('/api/usuario/:id', async (req, res) => {
    const { id } = req.params;
    const { nome } = req.body;
    try {
        await pool.query('UPDATE usuarios SET nome = $1 WHERE id = $2', [nome, id]);
        res.json({ success: true, message: 'Perfil atualizado!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Erro ao atualizar perfil.' });
    }
});

app.post('/api/usuario/:id/recompensa', async (req, res) => {
    const { id } = req.params;
    const { valor } = req.body; 
    try {
        const result = await pool.query(
            'UPDATE usuarios SET moedas = moedas + $1 WHERE id = $2 RETURNING moedas',
            [valor, id]
        );
        res.json({ success: true, novasMoedas: result.rows[0].moedas });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Erro ao resgatar recompensa.' });
    }
});

app.listen(3000, () => {
    console.log('Servidor rodando na porta 3000');
});