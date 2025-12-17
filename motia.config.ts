/**
 * HireFlow AI - Motia Configuration
 */

import { config } from 'motia'

export default config({
  plugins: [],
  app: (app: any) => {
    // CORS middleware
    app.use((req: any, res: any, next: any) => {
      res.header('Access-Control-Allow-Origin', '*')
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      if (req.method === 'OPTIONS') {
        return res.sendStatus(200)
      }
      next()
    })
  },
})
