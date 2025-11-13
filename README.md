# HelpDesk Avenue - API REST

Este repositório contém **apenas a API REST** do sistema HelpDesk Avenue.

## 🏗️ Arquitetura

- **Este repo**: API REST (Vercel) ✅ 
- **Repo separado**: Socket.IO Server (Render) → [Ver guia abaixo](#deploy-socketio-no-render)

## 🚀 Deploy Atual

### API REST (Este Repositório)
- **Plataforma**: Vercel
- **URL**: `https://lpe-1-backend.vercel.app`
- **Deploy**: Automático via git push
- **Função**: Todas as rotas REST da aplicação

### Socket.IO Server (Repositório Separado)
- **Plataforma**: Render (750h gratuito/mês)
- **URL**: `https://lpe-socketio-server.onrender.com`
- **Deploy**: Manual no Render
- **Função**: Chat em tempo real via WebSocket

## ⚙️ Variáveis de Ambiente (Vercel)

```env
DATABASE_URL=sua-database-url
FRONTEND_URL=https://seu-frontend.vercel.app
JWT_SECRET=seu-jwt-secret
```

## 🛠️ Scripts

```bash
npm run dev    # Desenvolvimento
npm run build  # Build
```

---

## 🚀 Deploy Socket.io no Render

### Passo 1: Criar Repositório Socket.io

```bash
# 1. Criar repo no GitHub: lpe-socketio-server
# 2. Clonar localmente
git clone https://github.com/SEU-USUARIO/lpe-socketio-server.git
cd lpe-socketio-server

# 3. Inicializar projeto
npm init -y
```

### Passo 2: Instalar Dependências

```bash
npm install express socket.io @prisma/client cors
npm install -D @types/express @types/cors @types/node typescript ts-node-dev
```

### Passo 3: Copiar Schema do Banco de Dados

```bash
# Criar pasta prisma
mkdir prisma

# Copiar APENAS o schema.prisma (NÃO a pasta migrations)
# IMPORTANTE: Use EXATAMENTE o mesmo schema para manter as relações!
cp ../lpe-1-backend/prisma/schema.prisma ./prisma/schema.prisma
```

**📄 Copie APENAS o arquivo `schema.prisma` (não copie migrations):**

```prisma
generator client {
    provider = "prisma-client-js"
}

datasource db {
    provider = "postgresql"
    url      = env("DATABASE_URL")
}

// ... TODO o schema original (copiar tudo)
// Incluindo: Funcionario, Admin, Ticket, ChatMessage, etc.
```

⚠️ **CRÍTICO**: 
- ✅ Copie: `schema.prisma` 
- ❌ NÃO copie: pasta `migrations/`
- 🎯 Migrations executam APENAS no projeto principal

### Passo 4: Configurar Banco Compartilhado

### Passo 4: Configurar Banco Compartilhado

� **IMPORTANTE**: Ambos os repositórios usam o **mesmo banco de dados**.

**Por quê?**
- ✅ Mantém relações entre `Ticket` ↔ `ChatMessage`
- ✅ Acesso aos mesmos `Funcionario` e `Admin`
- ✅ Integridade dos dados preservada
- ✅ Sem duplicação de dados

**Como funciona:**
```
┌─────────────────┐    ┌──────────────────┐
│   API REST      │    │  Socket.io       │
│  (Vercel)       │    │  (Render)        │
│                 │    │                  │
│ • Tickets CRUD  │    │ • Chat Messages  │
│ • Users CRUD    │    │ • Real-time      │
│ • Auth          │    │ • WebSocket      │
└─────────┬───────┘    └──────────┬───────┘
          │                       │
          └───────┐       ┌───────┘
                  │       │
              ┌───▼───────▼───┐
              │  MESMO BANCO  │
              │  PostgreSQL   │
              └───────────────┘
```

### Passo 5: Criar Estrutura de Arquivos
```
lpe-socketio-server/
├── src/
│   └── index.ts
├── prisma/
│   └── schema.prisma    # Copiar do projeto principal
├── package.json
├── tsconfig.json
└── README.md
```

### Passo 4: Criar `package.json`

```json
{
  "name": "lpe-socketio-server",
  "version": "1.0.0",
  "main": "dist/index.js",
  "scripts": {
    "dev": "ts-node-dev --respawn src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "postinstall": "prisma generate"
  },
  "dependencies": {
    "@prisma/client": "^5.18.0",
    "express": "^4.19.2",
    "socket.io": "^4.8.1",
    "cors": "^2.8.5",
    "prisma": "^5.18.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/cors": "^2.8.17",
    "@types/node": "^22.5.0",
    "typescript": "^5.5.4",
    "ts-node-dev": "^2.0.0"
  }
}
```

### Passo 5: Criar `src/index.ts`

```typescript
import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { PrismaClient } from '@prisma/client'

const app = express()
const server = createServer(app)
const port = process.env.PORT || 3002
const prisma = new PrismaClient()

// Configuração Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ['websocket', 'polling']
})

interface ChatMessage {
  id: string
  ticketId: string
  senderId: string
  senderName: string
  senderType: 'funcionario' | 'admin'
  message: string
  timestamp: Date
}

// Socket.IO Events
io.on('connection', (socket) => {
  console.log('Usuário conectado:', socket.id)

  socket.on('join-ticket', (ticketId: string) => {
    socket.join(`ticket-${ticketId}`)
    console.log(`Socket ${socket.id} entrou na sala ticket-${ticketId}`)
    socket.emit('joined-ticket', ticketId)
  })

  socket.on('load-messages', async (ticketId: string) => {
    try {
      const messages = await prisma.chatMessage.findMany({
        where: { ticketId: parseInt(ticketId) },
        orderBy: { createdAt: 'asc' }
      })
      socket.emit('messages-loaded', messages)
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
      socket.emit('load-error', 'Erro ao carregar mensagens')
    }
  })

  socket.on('send-message', async (data: ChatMessage) => {
    try {
      const savedMessage = await prisma.chatMessage.create({
        data: {
          ticketId: parseInt(data.ticketId),
          senderId: data.senderId,
          senderType: data.senderType,
          message: data.message
        }
      })

      const messageWithMetadata = {
        ...savedMessage,
        senderName: data.senderName,
        timestamp: savedMessage.createdAt
      }

      io.to(`ticket-${data.ticketId}`).emit('new-message', messageWithMetadata)
    } catch (error) {
      console.error('Erro ao salvar mensagem:', error)
      socket.emit('message-error', 'Erro ao enviar mensagem')
    }
  })

  socket.on('leave-ticket', (ticketId: string) => {
    socket.leave(`ticket-${ticketId}`)
    console.log(`Socket ${socket.id} saiu da sala ticket-${ticketId}`)
  })

  socket.on('disconnect', () => {
    console.log('Usuário desconectado:', socket.id)
  })
})

// Middleware
app.use(express.json())
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}))

// Health Check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'Socket.IO Server Online',
    connections: io.engine.clientsCount,
    timestamp: new Date().toISOString()
  })
})

app.get('/', (req, res) => {
  res.json({
    message: 'HelpDesk Socket.IO Server',
    status: 'running',
    connections: io.engine.clientsCount
  })
})

// Start Server
server.listen(port, () => {
  console.log(`🚀 Socket.IO Server rodando na porta: ${port}`)
})
```

### Passo 6: Criar `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Passo 7: Deploy no Render

1. **Acesse**: [render.com](https://render.com)
2. **Login**: Com sua conta GitHub
3. **New Web Service**: Clique no botão azul
4. **Connect Repository**: Selecione `lpe-socketio-server`

**⚙️ Configurações no Render:**
```
Name: lpe-socketio-server
Environment: Node
Branch: main
Build Command: npm install && npm run build
Start Command: npm start
```

**🔧 Environment Variables no Render:**
```
DATABASE_URL=sua-database-url-completa-MESMA-DO-BACKEND
FRONTEND_URL=https://seu-frontend.vercel.app
NODE_ENV=production
```

⚠️ **CRÍTICO**: Use a **MESMA DATABASE_URL** do projeto principal!

5. **Deploy**: Clique "Create Web Service"

### Passo 8: Configurar Frontend

No seu projeto frontend:

```javascript
// Configuração das URLs
const API_URL = 'https://lpe-1-backend.vercel.app'
const SOCKET_URL = 'https://lpe-socketio-server.onrender.com'

// Conexão Socket.io
import io from 'socket.io-client'

const socket = io(SOCKET_URL, {
  transports: ['websocket', 'polling']
})
```

## 🎯 Próximos Passos

1. ✅ **Commit atual**: `git add . && git commit -m "clean: remove socket.io, keep only REST API"`
2. 🔄 **Seguir guia**: Criar repo socket separado
3. 🚀 **Deploy**: Render (gratuito)
4. 🔧 **Frontend**: Configurar duas URLs diferentes

## 💡 Dicas Importantes

### 🚨 Evitar "Cold Start" (Render dorme após 15min)
**Solução**: Usar [UptimeRobot](https://uptimerobot.com) (gratuito)
- Ping a cada 5 minutos no endpoint `/health`
- Mantém o servidor sempre acordado! 

### ⚡ Monitoramento
```bash
# Testar API REST
curl https://lpe-1-backend.vercel.app/

# Testar Socket Server
curl https://lpe-socketio-server.onrender.com/health
```

## ✅ Resultado Final

- 🎯 **API REST**: Vercel (super rápido)
- 💬 **Socket.io**: Render (gratuito + confiável)  
- 🔄 **Chat**: Funcionando 100%
- �️ **Banco**: PostgreSQL compartilhado
- �💰 **Custo**: $0.00

## 🗄️ Banco de Dados Compartilhado - FAQ

### ❓ Por que usar o mesmo banco?

**Resposta**: Para manter as **relações e integridade** dos dados:

```sql
-- Relação preservada entre Ticket e ChatMessage
Ticket (id: 123) ←→ ChatMessage (ticketId: 123)

-- Funcionário pode ver mensagens do ticket que criou
Funcionario → Ticket → ChatMessage

-- Admin pode responder mensagens de qualquer ticket  
Admin → ChatMessage (senderType: 'admin')
```

### ❓ É seguro dois serviços no mesmo banco?

**Resposta**: ✅ **Sim, é uma arquitetura comum**:
- Cada serviço tem responsabilidades específicas
- API REST: CRUD operations  
- Socket.io: Real-time messaging
- Prisma ORM garante queries seguras

### ❓ Como garantir consistência?

**Resposta**: 
```bash
# 1. Mesmo schema.prisma nos dois projetos
# 2. Mesma DATABASE_URL nos dois projetos  
# 3. Prisma Client sincronizado (mesmo schema)
# 4. Migrations executadas apenas no projeto principal
```

### ❓ Fluxo de uma mensagem:

```
1. 👤 Usuário envia mensagem (Frontend)
   ↓
2. 📡 Socket.io recebe (Render)
   ↓  
3. 💾 Salva no banco (PostgreSQL)
   ↓
4. 📢 Broadcast para sala (Socket.io)
   ↓
5. 👥 Todos na sala recebem (Real-time)
```

### ❓ Atualizar schema - como fazer?

```bash
# APENAS no projeto principal (lpe-1-backend)
npx prisma migrate dev --name nova_feature

# No projeto socket (lpe-socketio-server)  
# 1. Copiar APENAS o schema.prisma atualizado (NÃO migrations)
cp ../lpe-1-backend/prisma/schema.prisma ./prisma/schema.prisma

# 2. Gerar novo Prisma Client
npx prisma generate

# 3. Deploy no Render
git add . && git commit -m "update: schema" && git push
```

### ❓ Por que não copiar migrations?

**Resposta**: 
- 🎯 **Migrations alteram estrutura do banco** (CREATE TABLE, ALTER, etc.)
- 🚫 **Dois serviços executando a mesma migration = conflito**
- ✅ **Um responsável pelas mudanças** (projeto principal)
- 🔄 **Outros apenas consomem** (via schema.prisma atualizado)

---

## 📞 Suporte

Se tiver dúvidas, consulte:
- [Documentação Render](https://render.com/docs)
- [Socket.io Docs](https://socket.io/docs/)
- [Guia Prisma](https://www.prisma.io/docs/)