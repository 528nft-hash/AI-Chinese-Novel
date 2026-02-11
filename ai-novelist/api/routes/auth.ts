import { Router, type Request, type Response } from 'express'

const router = Router()

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({ message: 'Use Supabase Auth on client side' })
})

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({ message: 'Use Supabase Auth on client side' })
})

router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({ message: 'Use Supabase Auth on client side' })
})

export default router
