/**
 * BrasEdu Code Executor
 * Backend simples para executar Python, JavaScript e SQL
 */

const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Rate limiting simples (em memória)
const requestCounts = new Map();
const RATE_LIMIT = 30; // requests por minuto
const RATE_WINDOW = 60000; // 1 minuto

function checkRateLimit(ip) {
  const now = Date.now();
  const userRequests = requestCounts.get(ip) || [];
  
  // Remove requisições antigas
  const recentRequests = userRequests.filter(time => now - time < RATE_WINDOW);
  
  if (recentRequests.length >= RATE_LIMIT) {
    return false;
  }
  
  recentRequests.push(now);
  requestCounts.set(ip, recentRequests);
  return true;
}

// Rota de health check
app.get('/', (req, res) => {
  res.json({
    service: 'BrasEdu Code Executor',
    version: '1.0.0',
    status: 'running',
    languages: ['python', 'javascript', 'sql']
  });
});

// Rota de execução de código
app.post('/api/v2/execute', async (req, res) => {
  const startTime = Date.now();
  const clientIp = req.ip || req.connection.remoteAddress;
  
  // Rate limiting
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      run: {
        stdout: '',
        stderr: 'Rate limit excedido. Aguarde um momento.',
        code: 1
      }
    });
  }
  
  const { language, version, files, stdin = '' } = req.body;
  
  // Validação básica
  if (!language || !files || !Array.isArray(files) || files.length === 0) {
    return res.status(400).json({
      run: {
        stdout: '',
        stderr: 'Payload inválido. Esperado: { language, files: [{ content }] }',
        code: 1
      }
    });
  }
  
  const code = files[0].content;
  
  if (!code || typeof code !== 'string') {
    return res.status(400).json({
      run: {
        stdout: '',
        stderr: 'Código não fornecido ou inválido',
        code: 1
      }
    });
  }
  
  console.log(`[${new Date().toISOString()}] Executando ${language} (${code.length} chars)`);
  
  try {
    let result;
    
    switch (language) {
      case 'python':
        result = await executePython(code, stdin);
        break;
      case 'javascript':
      case 'node':
        result = await executeJavaScript(code, stdin);
        break;
      case 'sql':
      case 'sqlite3':
        result = await executeSQL(code);
        break;
      default:
        return res.status(400).json({
          run: {
            stdout: '',
            stderr: `Linguagem não suportada: ${language}`,
            code: 1
          }
        });
    }
    
    const executionTimeMs = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] Executado em ${executionTimeMs}ms (exit: ${result.code})`);
    
    res.json({
      language,
      version: result.version || 'unknown',
      run: {
        stdout: result.stdout,
        stderr: result.stderr,
        code: result.code,
        signal: null,
        output: result.stdout + result.stderr
      }
    });
    
  } catch (error) {
    console.error(`[${new Date().toISOString()}] Erro:`, error.message);
    res.status(500).json({
      run: {
        stdout: '',
        stderr: `Erro interno: ${error.message}`,
        code: 1
      }
    });
  }
});

/**
 * Executa código Python
 */
function executePython(code, stdin) {
  return new Promise((resolve) => {
    const tmpFile = path.join(os.tmpdir(), `brasedu-${Date.now()}.py`);
    fs.writeFileSync(tmpFile, code, 'utf8');
    
    const child = exec(
      `python3 "${tmpFile}"`,
      {
        timeout: 30000, // 30 segundos
        maxBuffer: 1024 * 1024, // 1MB
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
      },
      (error, stdout, stderr) => {
        // Cleanup
        try {
          fs.unlinkSync(tmpFile);
        } catch (e) {
          // Ignore cleanup errors
        }
        
        resolve({
          stdout: stdout || '',
          stderr: stderr || '',
          code: error ? (error.code || 1) : 0,
          version: '3.x'
        });
      }
    );
    
    // Se tiver stdin, escreve
    if (stdin) {
      child.stdin.write(stdin);
      child.stdin.end();
    }
  });
}

/**
 * Executa código JavaScript (Node.js)
 */
function executeJavaScript(code, stdin) {
  return new Promise((resolve) => {
    const tmpFile = path.join(os.tmpdir(), `brasedu-${Date.now()}.js`);
    fs.writeFileSync(tmpFile, code, 'utf8');
    
    const child = exec(
      `node "${tmpFile}"`,
      {
        timeout: 30000,
        maxBuffer: 1024 * 1024
      },
      (error, stdout, stderr) => {
        // Cleanup
        try {
          fs.unlinkSync(tmpFile);
        } catch (e) {
          // Ignore
        }
        
        resolve({
          stdout: stdout || '',
          stderr: stderr || '',
          code: error ? (error.code || 1) : 0,
          version: process.version
        });
      }
    );
    
    if (stdin) {
      child.stdin.write(stdin);
      child.stdin.end();
    }
  });
}

/**
 * Executa código SQL (SQLite)
 */
function executeSQL(code) {
  return new Promise((resolve) => {
    const tmpDb = path.join(os.tmpdir(), `brasedu-${Date.now()}.db`);
    const tmpFile = path.join(os.tmpdir(), `brasedu-${Date.now()}.sql`);
    
    fs.writeFileSync(tmpFile, code, 'utf8');
    
    exec(
      `sqlite3 "${tmpDb}" < "${tmpFile}"`,
      {
        timeout: 30000,
        maxBuffer: 1024 * 1024
      },
      (error, stdout, stderr) => {
        // Cleanup
        try {
          fs.unlinkSync(tmpFile);
          fs.unlinkSync(tmpDb);
        } catch (e) {
          // Ignore
        }
        
        resolve({
          stdout: stdout || '',
          stderr: stderr || '',
          code: error ? (error.code || 1) : 0,
          version: '3.x'
        });
      }
    );
  });
}

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 BrasEdu Code Executor rodando na porta ${PORT}`);
  console.log(`📚 Linguagens suportadas: Python, JavaScript, SQL`);
  console.log(`⏱️  Timeout: 30 segundos por execução`);
  console.log(`🛡️  Rate limit: ${RATE_LIMIT} requisições por minuto`);
});
