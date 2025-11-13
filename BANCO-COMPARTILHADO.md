# 🎯 GUIA RÁPIDO: Banco Compartilhado

## ✅ Resumo da Solução

```
┌─────────────────┐    ┌──────────────────┐
│  lpe-1-backend  │    │ lpe-socketio     │
│  (API REST)     │    │ (WebSocket)      │
└─────────┬───────┘    └──────────┬───────┘
          │                       │
          └──── MESMO BANCO ──────┘
```

## 🔧 Setup Prático

### 1. Projeto Socket.io
```bash
# Criar repo separado
git clone https://github.com/SEU-USUARIO/lpe-socketio-server.git
cd lpe-socketio-server

# Copiar schema
cp ../lpe-1-backend/prisma/schema.prisma ./prisma/schema.prisma
```

### 2. Environment Variables (MESMAS)
```env
# lpe-1-backend (Vercel)
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# lpe-socketio-server (Render)  
DATABASE_URL=postgresql://user:pass@host:5432/dbname  # MESMA URL!
FRONTEND_URL=https://seu-frontend.vercel.app
```

### 3. Operações no Banco

#### API REST (Vercel):
- ✅ CRUD Tickets
- ✅ CRUD Funcionários/Admins  
- ✅ Auth/Login
- ✅ Migrations (`prisma migrate`)

#### Socket.io (Render):
- ✅ Salvar ChatMessage
- ✅ Buscar histórico de mensagens
- ✅ Real-time broadcasting
- ❌ Não executa migrations

## 🚀 Fluxo de Desenvolvimento

### Mudanças no Schema:
```bash
# 1. No projeto principal (lpe-1-backend) - EXECUTA MIGRATIONS
npx prisma migrate dev --name add_new_field

# 2. Copiar APENAS o schema.prisma (NÃO as migrations)
cp prisma/schema.prisma ../lpe-socketio-server/prisma/schema.prisma

# 3. No projeto socket (lpe-socketio-server) - APENAS GERAR CLIENT
cd ../lpe-socketio-server
npx prisma generate
npm run build
git push  # Render faz redeploy automaticamente
```

### ⚠️ IMPORTANTE: Migrations
```bash
# ✅ NO PROJETO PRINCIPAL (lpe-1-backend)
npx prisma migrate dev     # Criar migrations
npx prisma migrate deploy  # Deploy em produção

# ❌ NO PROJETO SOCKET (lpe-socketio-server)  
# NUNCA execute migrations!
# Apenas: npx prisma generate
```

## ⚡ Benefícios

- 🎯 **Zero duplicação** de dados
- 🔗 **Relações mantidas** (Ticket ↔ ChatMessage)
- 🚀 **Performance** (um banco, duas interfaces)
- 💰 **Custo zero** (banco único)
- 🛡️ **Segurança** (Prisma ORM em ambos)

## 🔍 Troubleshooting

### Problema: "Schema out of sync"
```bash
# No projeto socket
npm run prisma generate
```

### Problema: "Relation not found"
```bash
# Verificar se schema.prisma é idêntico em ambos projetos
diff ../lpe-1-backend/prisma/schema.prisma ./prisma/schema.prisma
```

### Problema: Migration errors
```bash
# Migrations APENAS no projeto principal (lpe-1-backend)
# ❌ NUNCA execute migrations no projeto socket

# ✅ Se der erro no socket:
cd lpe-socketio-server
npx prisma generate  # Apenas gerar client
```

### Problema: "Database schema is not in sync"
```bash
# Isso significa que o schema mudou no projeto principal
# Solução:
cd lpe-1-backend
npx prisma migrate deploy  # Aplicar migrations pendentes

# Depois copiar schema atualizado para socket
cp prisma/schema.prisma ../lpe-socketio-server/prisma/schema.prisma
```

---

**✅ TL;DR**: Dois repos, um banco, zero problemas! 🚀