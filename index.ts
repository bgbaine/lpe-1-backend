import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { PrismaClient } from '@prisma/client'

import routesTimes from './routes/times'
import routesServicos from './routes/servicos'
import routesFuncionarios from './routes/funcionarios'
import routesAdmins from './routes/admins'
import routesTickets from './routes/tickets'
import routesLogin from './routes/login'
import routesAdminLogin from './routes/adminLogin'
import routesDashboard from './routes/dashboard'

const app = express()
const server = createServer(app)
const port = 3001
const prisma = new PrismaClient()

// Configuração do Socket.IO
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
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

// Socket.IO events
io.on('connection', (socket) => {
  console.log('Usuário conectado:', socket.id)

  // Entrar na sala do ticket
  socket.on('join-ticket', (ticketId: string) => {
    socket.join(`ticket-${ticketId}`)
    console.log(`Socket ${socket.id} entrou na sala ticket-${ticketId}`)
  })

  // Carregar histórico de mensagens
  socket.on('load-messages', async (ticketId: string) => {
    try {
      const messages = await prisma.chatMessage.findMany({
        where: { ticketId: parseInt(ticketId) },
        orderBy: { createdAt: 'asc' }
      })
      
      socket.emit('messages-loaded', messages)
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
    }
  })

  // Enviar mensagem
  socket.on('send-message', async (data: ChatMessage) => {
    try {
      // Salvar mensagem no banco
      const savedMessage = await prisma.chatMessage.create({
        data: {
          ticketId: parseInt(data.ticketId),
          senderId: data.senderId,
          senderType: data.senderType,
          message: data.message
        }
      })

      // Emitir mensagem para todos na sala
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

  // Sair da sala
  socket.on('leave-ticket', (ticketId: string) => {
    socket.leave(`ticket-${ticketId}`)
    console.log(`Socket ${socket.id} saiu da sala ticket-${ticketId}`)
  })

  socket.on('disconnect', () => {
    console.log('Usuário desconectado:', socket.id)
  })
})

app.use(express.json())
app.use(cors())

app.use("/times", routesTimes)
app.use("/servicos", routesServicos)
app.use("/funcionarios", routesFuncionarios)
app.use("/admins", routesAdmins)
app.use("/tickets", routesTickets)
app.use("/funcionarios/login", routesLogin)
app.use("/admins/login", routesAdminLogin)
app.use("/dashboard", routesDashboard)

app.get('/', (req, res) => {
  res.send('API: HelpDesk Avenue')
})

server.listen(port, () => {
  console.log(`Servidor rodando na porta: ${port}`)
})