# BrasEdu Code Executor

Backend simples para executar código Python, JavaScript e SQL para a plataforma BrasEdu.

## 🚀 Features

- ✅ **Python 3.x** (via `python3`)
- ✅ **JavaScript** (via Node.js)
- ✅ **SQL** (via SQLite3)
- ✅ **Rate limiting** (30 req/min por IP)
- ✅ **Timeout** (30 segundos por execução)
- ✅ **Segurança** (execução em arquivos temporários isolados)

## 📦 Instalação

```bash
npm install
```

## 🏃 Executar

```bash
npm start
```

Servidor iniciará na porta `3000` (ou `PORT` definida no ambiente).

## 🌐 API

### `GET /`

Health check.

**Resposta:**
```json
{
  "service": "BrasEdu Code Executor",
  "version": "1.0.0",
  "status": "running",
  "languages": ["python", "javascript", "sql"]
}
```

### `POST /api/v2/execute`

Executa código.

**Body:**
```json
{
  "language": "python",
  "version": "3.10.0",
  "files": [
    {
      "content": "print('Hello World')"
    }
  ],
  "stdin": ""
}
```

**Resposta:**
```json
{
  "language": "python",
  "version": "3.x",
  "run": {
    "stdout": "Hello World\n",
    "stderr": "",
    "code": 0,
    "signal": null,
    "output": "Hello World\n"
  }
}
```

## 🔒 Segurança

- Timeout de 30 segundos por execução
- Rate limiting de 30 requisições por minuto
- Execução em arquivos temporários isolados
- Limpeza automática após execução

## 🐳 Deploy no Render

1. Criar novo **Web Service**
2. Conectar ao repositório GitHub
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Environment: **Node**

## 📝 Notas

- **Python:** Requer `python3` instalado no sistema
- **JavaScript:** Usa o Node.js do ambiente
- **SQL:** Requer `sqlite3` instalado no sistema

Render Free Tier já vem com Python 3 e SQLite3 pré-instalados! ✅
