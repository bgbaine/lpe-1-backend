import express from 'express'
import cors from 'cors'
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
const port = process.env.PORT || 3001
const prisma = new PrismaClient()

app.use(express.json())
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"]
}))

// Rotas da API REST
app.use("/times", routesTimes)
app.use("/servicos", routesServicos)
app.use("/funcionarios", routesFuncionarios)
app.use("/admins", routesAdmins)
app.use("/tickets", routesTickets)
app.use("/funcionarios/login", routesLogin)
app.use("/admins/login", routesAdminLogin)
app.use("/dashboard", routesDashboard)

app.get('/', (req, res) => {
  res.json({ 
    message: 'API: HelpDesk Avenue - REST API',
    status: 'online',
    version: '1.0.0',
    note: 'Lembre-se de rodar o servidor websocket para ativar o chat!'
  })
})

if (process.env.NODE_ENV !== 'production') {
  app.listen(port, () => {
    console.log(`API REST Server rodando na porta: ${port}`)
  })
}

export default app